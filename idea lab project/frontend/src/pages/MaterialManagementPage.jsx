import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSpinner from '../components/LoadingSpinner';
import Footer from '../components/Footer';
import { Package, Plus, Pencil, Trash2, AlertTriangle, Search, X, Save, XCircle, FileDown } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import exportToExcel from '../utils/excelUtils';

const emptyForm = { name: '', unit: 'pcs', totalQuantity: '', availableQuantity: '', threshold: 5, description: '' };

const MaterialManagementPage = () => {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteModal, setDeleteModal] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchMaterials = async () => {
    setLoading(true);
    try {
      const res = await api.get('/materials');
      setMaterials(res.data);
    } catch {
      toast.error('Failed to load materials');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchMaterials(); }, []);

  const filtered = materials.filter(m =>
    m.name.toLowerCase().includes(search.toLowerCase())
  );

  const openAdd = () => {
    setEditId(null);
    setForm(emptyForm);
    setErrors({});
    setShowForm(true);
  };

  const openEdit = (mat) => {
    setEditId(mat._id);
    setForm({
      name: mat.name,
      unit: mat.unit,
      totalQuantity: mat.totalQuantity,
      availableQuantity: mat.availableQuantity,
      threshold: mat.threshold,
      description: mat.description || ''
    });
    setErrors({});
    setShowForm(true);
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Material name is required';
    if (!form.totalQuantity || form.totalQuantity < 1) e.totalQuantity = 'Total quantity must be at least 1';
    if (editId && (form.availableQuantity < 0 || form.availableQuantity > form.totalQuantity)) {
      e.availableQuantity = `Current stock must be between 0 and ${form.totalQuantity}`;
    }
    if (form.threshold < 0) e.threshold = 'Threshold cannot be negative';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      if (editId) {
        await api.put(`/materials/${editId}`, {
          name: form.name.trim(),
          unit: form.unit,
          totalQuantity: parseInt(form.totalQuantity),
          availableQuantity: parseInt(form.availableQuantity),
          threshold: parseInt(form.threshold) || 5,
          description: form.description
        });
        toast.success('✅ Material updated');
      } else {
        await api.post('/materials', {
          name: form.name.trim(),
          unit: form.unit,
          totalQuantity: parseInt(form.totalQuantity),
          threshold: parseInt(form.threshold) || 5,
          description: form.description
        });
        toast.success('✅ Material added');
      }
      setShowForm(false);
      fetchMaterials();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/materials/${deleteModal}`);
      toast.success('🗑️ Material deleted');
      setDeleteModal(null);
      fetchMaterials();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  const handleExport = () => {
    if (materials.length === 0) return toast.error('No materials to export');
    
    const exportData = materials.map(m => ({
      'Material Name': m.name,
      'Description': m.description || '—',
      'Unit': m.unit,
      'Total Quantity': m.totalQuantity,
      'Available': m.availableQuantity,
      'Threshold': m.threshold,
      'Status': m.availableQuantity === 0 ? 'Out of Stock' : (m.isLowStock ? 'Low Stock' : 'In Stock'),
      'Last Updated': new Date(m.updatedAt).toLocaleDateString('en-IN')
    }));

    exportToExcel(exportData, 'IdeaLab_Inventory', 'Inventory');
    toast.success('📊 Inventory exported to Excel');
  };

  const stockBar = (available, total) => {
    const pct = total > 0 ? (available / total) * 100 : 0;
    const color = pct > 50 ? 'bg-emerald-500' : pct > 20 ? 'bg-amber-500' : 'bg-red-500';
    return { pct, color };
  };

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">Material Management</h1>
            <p className="text-gray-400 text-sm mt-0.5">Add, edit, and manage lab inventory</p>
          </div>
          <div className="flex flex-wrap gap-3 self-start sm:self-auto">
            <button onClick={handleExport} className="btn-secondary">
              <FileDown className="w-4 h-4" /> Export Excel
            </button>
            <button id="add-material-btn" onClick={openAdd} className="btn-primary">
              <Plus className="w-4 h-4" /> Add Material
            </button>
          </div>
        </div>

        {/* Add / Edit Form */}
        {showForm && (
          <div className="card mb-6 border-2 border-blue-700/50 bg-blue-900/10 fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-white flex items-center gap-2">
                {editId ? <><Pencil className="w-4 h-4 text-blue-400" /> Edit Material</> : <><Plus className="w-4 h-4 text-blue-400" /> Add New Material</>}
              </h3>
              <button onClick={() => setShowForm(false)} className="p-1.5 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-gray-700/60 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="label">Material Name *</label>
                <input id="mat-name" type="text" value={form.name}
                  onChange={e => { setForm(p => ({ ...p, name: e.target.value })); setErrors(p => ({ ...p, name: '' })); }}
                  placeholder="e.g., Arduino Uno"
                  className={`input-field ${errors.name ? 'border-red-500' : ''}`} />
                {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name}</p>}
              </div>
              <div>
                <label className="label">Unit</label>
                <select id="mat-unit" value={form.unit} onChange={e => setForm(p => ({ ...p, unit: e.target.value }))} className="input-field">
                  {['pcs', 'sets', 'kits', 'meters', 'units', 'boards'].map(u => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Total Quantity *</label>
                <input id="mat-qty" type="number" min="1" value={form.totalQuantity}
                  onChange={e => { setForm(p => ({ ...p, totalQuantity: e.target.value })); setErrors(p => ({ ...p, totalQuantity: '' })); }}
                  placeholder="e.g., 20"
                  className={`input-field ${errors.totalQuantity ? 'border-red-500' : ''}`} />
                {errors.totalQuantity && <p className="text-red-400 text-xs mt-1">{errors.totalQuantity}</p>}
              </div>

              {editId && (
                <div>
                  <label className="label">Current Available Stock *</label>
                  <input id="mat-avail" type="number" min="0" max={form.totalQuantity} value={form.availableQuantity}
                    onChange={e => { setForm(p => ({ ...p, availableQuantity: e.target.value })); setErrors(p => ({ ...p, availableQuantity: '' })); }}
                    placeholder="e.g., 15"
                    className={`input-field ${errors.availableQuantity ? 'border-red-500' : ''}`} />
                  {errors.availableQuantity ? (
                    <p className="text-red-400 text-xs mt-1">{errors.availableQuantity}</p>
                  ) : (
                    <p className="text-xs text-blue-400 mt-1">Directly adjust physical stock count</p>
                  )}
                </div>
              )}

              <div>
                <label className="label">Low Stock Threshold</label>
                <input id="mat-threshold" type="number" min="0" value={form.threshold}
                  onChange={e => setForm(p => ({ ...p, threshold: e.target.value }))}
                  placeholder="e.g., 5"
                  className="input-field" />
              </div>

              <div>
                <label className="label">Description (optional)</label>
                <input id="mat-desc" type="text" value={form.description}
                  onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="Short description"
                  className="input-field" />
              </div>
              <div className="sm:col-span-2 lg:col-span-3 flex gap-3 pt-2">
                <button id="save-material-btn" onClick={handleSave} disabled={saving} className="btn-primary">
                  {saving ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving...</> : <><Save className="w-4 h-4" /> {editId ? 'Update' : 'Save Material'}</>}
                </button>
                <button onClick={() => setShowForm(false)} className="btn-secondary">
                  <XCircle className="w-4 h-4" /> Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="bg-gray-800 border border-gray-700/60 rounded-2xl shadow-lg p-4 mb-6 flex items-center gap-3">
          <Search className="w-5 h-5 text-gray-500 flex-shrink-0" />
          <input
            id="material-search"
            type="text"
            placeholder="Search materials..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 text-sm text-gray-200 placeholder-gray-600 border-none outline-none bg-transparent"
          />
          {search && <button onClick={() => setSearch('')} className="text-xs text-gray-500 hover:text-gray-300 transition-colors">Clear</button>}
        </div>

        {/* Table */}
        {loading ? <LoadingSpinner /> : (
          filtered.length === 0 ? (
            <div className="card text-center py-16">
              <Package className="w-10 h-10 text-gray-600 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-gray-400 mb-1">No Materials Found</h3>
              <p className="text-gray-600 text-sm">Add a new material to get started.</p>
            </div>
          ) : (
            <div className="bg-gray-800 rounded-2xl border border-gray-700/60 shadow-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-900/60 border-b border-gray-700/60">
                      <th className="text-left text-xs font-bold text-gray-500 uppercase tracking-wider px-6 py-4">Material</th>
                      <th className="text-left text-xs font-bold text-gray-500 uppercase tracking-wider px-6 py-4">Total</th>
                      <th className="text-left text-xs font-bold text-gray-500 uppercase tracking-wider px-6 py-4">Available</th>
                      <th className="text-left text-xs font-bold text-gray-500 uppercase tracking-wider px-6 py-4 w-40">Stock Level</th>
                      <th className="text-left text-xs font-bold text-gray-500 uppercase tracking-wider px-6 py-4">Status</th>
                      <th className="text-left text-xs font-bold text-gray-500 uppercase tracking-wider px-6 py-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700/40">
                    {filtered.map(mat => {
                      const { pct, color } = stockBar(mat.availableQuantity, mat.totalQuantity);
                      const isLow = mat.isLowStock;
                      const outStock = mat.availableQuantity === 0;
                      return (
                        <tr key={mat._id} className="hover:bg-gray-700/30 transition-colors">
                          <td className="px-6 py-4">
                            <div>
                              <p className="font-semibold text-gray-100 text-sm">{mat.name}</p>
                              {mat.description && <p className="text-xs text-gray-600 mt-0.5">{mat.description}</p>}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm font-medium text-gray-300">{mat.totalQuantity} <span className="text-gray-600 text-xs">{mat.unit}</span></td>
                          <td className="px-6 py-4">
                            <span className={`text-sm font-bold ${outStock ? 'text-red-400' : isLow ? 'text-amber-400' : 'text-emerald-400'}`}>
                              {mat.availableQuantity} <span className="text-gray-600 text-xs font-normal">{mat.unit}</span>
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="w-full bg-gray-700 rounded-full h-2">
                              <div className={`h-2 rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
                            </div>
                            <p className="text-xs text-gray-600 mt-1">{pct.toFixed(0)}% available</p>
                          </td>
                          <td className="px-6 py-4">
                            {outStock ? (
                              <span className="badge-rejected">Out of Stock</span>
                            ) : isLow ? (
                              <span className="badge-pending flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> Low Stock</span>
                            ) : (
                              <span className="badge-approved">In Stock</span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <button id={`edit-mat-${mat._id}`} onClick={() => openEdit(mat)}
                                className="p-2 text-blue-400 hover:bg-blue-900/30 rounded-xl transition-all" title="Edit">
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button id={`delete-mat-${mat._id}`} onClick={() => setDeleteModal(mat._id)}
                                className="p-2 text-red-500 hover:bg-red-900/30 rounded-xl transition-all" title="Delete">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="px-6 py-3 bg-gray-900/40 border-t border-gray-700/60 flex items-center justify-between text-xs text-gray-500">
                <span>{filtered.length} material{filtered.length !== 1 ? 's' : ''}</span>
                <span className="flex items-center gap-3">
                  {materials.filter(m => m.isLowStock).length > 0 && (
                    <span className="flex items-center gap-1 text-amber-400 font-semibold">
                      <AlertTriangle className="w-3 h-3" />
                      {materials.filter(m => m.isLowStock).length} low stock
                    </span>
                  )}
                </span>
              </div>
            </div>
          )
        )}
      </main>

      <Footer />

      <ConfirmModal
        isOpen={!!deleteModal}
        title="Delete Material?"
        message="This will permanently delete this material from the inventory. This action cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setDeleteModal(null)}
        confirmLabel="Yes, Delete"
        confirmClass="btn-danger"
        loading={deleting}
      />
    </div>
  );
};

export default MaterialManagementPage;
