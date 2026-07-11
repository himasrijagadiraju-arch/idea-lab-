const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

function readCollection(collectionName) {
  const file = path.join(dataDir, `${collectionName}.json`);
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, JSON.stringify([], null, 2));
    return [];
  }
  try {
    const content = fs.readFileSync(file, 'utf8');
    return JSON.parse(content || '[]');
  } catch (err) {
    return [];
  }
}

function writeCollection(collectionName, data) {
  const file = path.join(dataDir, `${collectionName}.json`);
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

function generateId() {
  return Array.from({ length: 24 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
}

function matchesQuery(doc, query) {
  if (!query || Object.keys(query).length === 0) return true;

  for (const [key, val] of Object.entries(query)) {
    if (key === '$or') {
      if (!Array.isArray(val)) return false;
      const anyMatch = val.some(q => matchesQuery(doc, q));
      if (!anyMatch) return false;
      continue;
    }

    const docVal = doc[key];

    if (val && typeof val === 'object' && !Array.isArray(val)) {
      if (val.$regex !== undefined) {
        const flags = val.$options || '';
        const regex = new RegExp(val.$regex, flags);
        if (!regex.test(String(docVal || ''))) return false;
      } else if (val.$in !== undefined) {
        if (!Array.isArray(val.$in)) return false;
        if (Array.isArray(docVal)) {
          const hasCommon = docVal.some(item => val.$in.includes(item));
          if (!hasCommon) return false;
        } else {
          if (!val.$in.includes(docVal)) return false;
        }
      } else {
        if (JSON.stringify(docVal) !== JSON.stringify(val)) return false;
      }
    } else {
      // Comparison of value or ID string
      const strDocVal = docVal ? docVal.toString() : '';
      const strVal = val ? val.toString() : '';
      if (docVal !== val && strDocVal !== strVal && strDocVal.toLowerCase() !== strVal.toLowerCase()) return false;
    }
  }

  return true;
}

class Query {
  constructor(modelClass, collectionName, filter = {}, single = false) {
    this.modelClass = modelClass;
    this.collectionName = collectionName;
    this.filter = filter;
    this._single = single;
    this._sortObj = null;
    this._limitVal = null;
    this._selectFields = null;
  }

  sort(sortObj) {
    this._sortObj = sortObj;
    return this;
  }

  limit(limitVal) {
    this._limitVal = limitVal;
    return this;
  }

  select(selectFields) {
    this._selectFields = selectFields;
    return this;
  }

  async execute() {
    let docs = readCollection(this.collectionName);

    // Apply filtering
    docs = docs.filter(doc => matchesQuery(doc, this.filter));

    // Map to instances
    let instances = docs.map(doc => {
      const inst = new this.modelClass(doc);
      inst._original = JSON.parse(JSON.stringify(doc));
      return inst;
    });

    // Apply sorting
    if (this._sortObj) {
      instances.sort((a, b) => {
        for (const [key, order] of Object.entries(this._sortObj)) {
          let valA = a[key];
          let valB = b[key];
          if (valA === undefined) valA = '';
          if (valB === undefined) valB = '';
          if (valA === valB) continue;
          if (order === -1 || order === 'desc') {
            return valA > valB ? -1 : 1;
          } else {
            return valA > valB ? 1 : -1;
          }
        }
        return 0;
      });
    }

    // Apply limit
    if (this._limitVal !== null) {
      instances = instances.slice(0, this._limitVal);
    }

    // Apply select
    if (this._selectFields) {
      const excludes = [];
      const includes = [];
      if (typeof this._selectFields === 'string') {
        const parts = this._selectFields.split(' ');
        for (const part of parts) {
          if (part.startsWith('-')) {
            excludes.push(part.slice(1));
          } else if (part) {
            includes.push(part);
          }
        }
      }
      instances = instances.map(inst => {
        if (excludes.length > 0) {
          for (const key of excludes) {
            delete inst[key];
          }
        } else if (includes.length > 0) {
          const newInst = {};
          Object.setPrototypeOf(newInst, Object.getPrototypeOf(inst));
          for (const key of includes) {
            newInst[key] = inst[key];
          }
          newInst._id = inst._id;
          return newInst;
        }
        return inst;
      });
    }

    if (this._single) {
      return instances[0] || null;
    }
    return instances;
  }

  then(onFulfilled, onRejected) {
    return this.execute().then(onFulfilled, onRejected);
  }
}

class Schema {
  constructor(definition, options) {
    this.definition = definition;
    this.options = options;
    this.methods = {};
    this.preHooks = {};
    this.virtuals = {};
  }

  pre(hookName, fn) {
    if (!this.preHooks[hookName]) this.preHooks[hookName] = [];
    this.preHooks[hookName].push(fn);
  }

  virtual(name) {
    this.virtuals[name] = { getter: null };
    return {
      get: (fn) => {
        this.virtuals[name].getter = fn;
      }
    };
  }

  set(key, val) {
    // Mongoose schema configuration setter mock
  }
}

Schema.Types = {
  ObjectId: 'ObjectId'
};

const models = {};

function model(modelName, schema, collectionName) {
  const colName = collectionName || `${modelName.toLowerCase()}s`;
  if (models[modelName]) return models[modelName];

  class DynamicModel {
    constructor(data = {}) {
      Object.assign(this, data);
      
      // Initialize methods
      for (const [key, fn] of Object.entries(schema.methods)) {
        this[key] = fn.bind(this);
      }

      // Define virtual getters
      for (const [key, virtualObj] of Object.entries(schema.virtuals)) {
        if (virtualObj.getter) {
          Object.defineProperty(this, key, {
            get: virtualObj.getter.bind(this),
            enumerable: true,
            configurable: true
          });
        }
      }
    }

    isModified(field) {
      if (!this._original) return true;
      return this[field] !== this._original[field];
    }

    async save() {
      let docs = readCollection(colName);

      // Run pre-save hooks
      if (schema.preHooks['save']) {
        for (const hookFn of schema.preHooks['save']) {
          await new Promise((resolve, reject) => {
            hookFn.call(this, (err) => {
              if (err) reject(err);
              else resolve();
            });
          });
        }
      }

      const now = new Date().toISOString();
      if (schema.options && schema.options.timestamps) {
        if (!this.createdAt) this.createdAt = now;
        this.updatedAt = now;
      }

      if (!this._id) {
        this._id = generateId();
      }

      const plainDoc = {};
      for (const [key, val] of Object.entries(this)) {
        if (typeof val !== 'function' && (!key.startsWith('_') || key === '_id')) {
          plainDoc[key] = val;
        }
      }

      const index = docs.findIndex(d => d._id === this._id);
      if (index !== -1) {
        docs[index] = plainDoc;
      } else {
        docs.push(plainDoc);
      }

      writeCollection(colName, docs);
      this._original = JSON.parse(JSON.stringify(plainDoc));
      return this;
    }

    toJSON() {
      const obj = {};
      for (const [key, val] of Object.entries(this)) {
        if (typeof val !== 'function' && !key.startsWith('_')) {
          obj[key] = val;
        }
      }
      obj.id = this._id;
      obj._id = this._id;

      for (const [key, virtualObj] of Object.entries(schema.virtuals)) {
        if (virtualObj.getter) {
          obj[key] = virtualObj.getter.call(this);
        }
      }
      return obj;
    }

    toObject() {
      return this.toJSON();
    }
  }

  DynamicModel.modelName = modelName;
  DynamicModel.collectionName = colName;

  DynamicModel.find = function(query) {
    return new Query(DynamicModel, colName, query);
  };

  DynamicModel.findOne = function(query) {
    return new Query(DynamicModel, colName, query, true);
  };

  DynamicModel.findById = function(id) {
    if (!id) {
      return new Query(DynamicModel, colName, { _id: '__non_existent_id__' }, true);
    }
    const strId = id.toString();
    return new Query(DynamicModel, colName, { _id: strId }, true);
  };

  DynamicModel.create = async function(docOrDocs) {
    if (Array.isArray(docOrDocs)) {
      const results = [];
      for (const d of docOrDocs) {
        const inst = new DynamicModel(d);
        await inst.save();
        results.push(inst);
      }
      return results;
    } else {
      const inst = new DynamicModel(docOrDocs);
      await inst.save();
      return inst;
    }
  };

  DynamicModel.insertMany = async function(docs) {
    return this.create(docs);
  };

  DynamicModel.findByIdAndDelete = async function(id) {
    if (!id) return null;
    const strId = id.toString();
    const docs = readCollection(colName);
    const index = docs.findIndex(d => d._id === strId);
    if (index === -1) return null;
    const deleted = docs.splice(index, 1)[0];
    writeCollection(colName, docs);
    return new DynamicModel(deleted);
  };

  DynamicModel.deleteMany = async function(query = {}) {
    let docs = readCollection(colName);
    const remaining = docs.filter(doc => !matchesQuery(doc, query));
    writeCollection(colName, remaining);
    return { deletedCount: docs.length - remaining.length };
  };

  DynamicModel.findByIdAndUpdate = async function(id, update, options = {}) {
    if (!id) return null;
    const strId = id.toString();
    const docs = readCollection(colName);
    const index = docs.findIndex(d => d._id === strId);
    if (index === -1) return null;

    const current = docs[index];
    const updated = { ...current };

    if (update.$inc) {
      for (const [key, incVal] of Object.entries(update.$inc)) {
        updated[key] = (Number(updated[key]) || 0) + Number(incVal);
      }
    }

    const setUpdates = update.$set || update;
    for (const [key, val] of Object.entries(setUpdates)) {
      if (!key.startsWith('$')) {
        updated[key] = val;
      }
    }

    const inst = new DynamicModel(updated);
    inst._original = JSON.parse(JSON.stringify(current));
    await inst.save();
    return inst;
  };

  DynamicModel.countDocuments = async function(query) {
    const results = await new Query(DynamicModel, colName, query).execute();
    return results.length;
  };

  models[modelName] = DynamicModel;
  return DynamicModel;
}

function connect() {
  return Promise.resolve({
    connection: {
      on: () => {},
      once: () => {}
    }
  });
}

function disconnect() {
  return Promise.resolve();
}

module.exports = {
  connect,
  disconnect,
  Schema,
  model
};
