import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lightbulb, ArrowLeft, User, Hash, Building2, FileText, Package, Calendar, Send, AlertCircle, CheckCircle, Search } from 'lucide-react';
import Footer from '../components/Footer';
import toast from 'react-hot-toast';
import api from '../utils/api';
import logo from '../logo.png';

const StudentRequestPage = () => {
  const navigate = useNavigate();
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [search, setSearch] = useState('');

  const [form, setForm] = useState({
    studentName: '',
    rollNumber: '',
    branch: '',
    projectTitle: '',
    projectDescription: '',
    expectedReturnDate: '',
  });
  const [errors, setErrors] = useState({});
  const [selected, setSelected] = useState({}); // { materialId: { qty, name, available } }
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customQty, setCustomQty] = useState('');
  const [customUnit, setCustomUnit] = useState('pcs');
  const [customError, setCustomError] = useState('');

  useEffect(() => {
    api.get('/materials').then(r => setMaterials(r.data)).catch(() => toast.error('Failed to load materials'));
  }, []);

  const validate = () => {
    const e = {};
    if (!form.studentName.trim()) e.studentName = 'Student name is required';
    if (!form.rollNumber.trim()) {
      e.rollNumber = 'Roll number is required';
    } else if (!/^\d{2}[Rr]\d{2}[Aa][A-Za-z0-9]{4}$/.test(form.rollNumber.trim())) {
      e.rollNumber = 'Must match pattern (e.g. 24R11A6728)';
    }
    if (!form.branch.trim()) e.branch = 'Branch / Department is required';
    if (!form.projectTitle.trim()) e.projectTitle = 'Project title is required';
    if (!form.projectDescription.trim()) e.projectDescription = 'Project description is required';
    if (!form.expectedReturnDate) e.expectedReturnDate = 'Expected return date is required';
    if (new Date(form.expectedReturnDate) <= new Date()) e.expectedReturnDate = 'Return date must be in the future';
    if (Object.keys(selected).length === 0) e.materials = 'Select at least one material';

    for (const [id, item] of Object.entries(selected)) {
      if (!item.qty || item.qty < 1) e[`qty_${id}`] = 'Quantity must be at least 1';
      if (item.qty > item.available) e[`qty_${id}`] = `Max available: ${item.available}`;
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const toggleMaterial = (mat) => {
    setSelected(prev => {
      const next = { ...prev };
      if (next[mat._id]) {
        delete next[mat._id];
      } else {
        next[mat._id] = { qty: 1, name: mat.name, available: mat.availableQuantity };
      }
      return next;
    });
    setErrors(prev => { const e = { ...prev }; delete e.materials; return e; });
  };

  const setQty = (matId, qty) => {
    setSelected(prev => ({
      ...prev,
      [matId]: { ...prev[matId], qty: parseInt(qty) || 1 }
    }));
    setErrors(prev => { const e = { ...prev }; delete e[`qty_${matId}`]; return e; });
  };

  const handleAddCustom = () => {
    if (!customName.trim()) {
      setCustomError('Material name is required');
      return;
    }
    const qty = parseInt(customQty);
    if (!qty || qty < 1) {
      setCustomError('Quantity must be at least 1');
      return;
    }

    const tempId = `custom_${Date.now()}`;
    const nameWithUnit = customUnit.trim() ? `${customName.trim()} (${customUnit.trim()})` : customName.trim();
    
    setSelected(prev => ({
      ...prev,
      [tempId]: { qty, name: nameWithUnit, available: 99999, isCustom: true }
    }));

    setShowCustomForm(false);
    setCustomName('');
    setCustomQty('');
    setCustomUnit('pcs');
    setCustomError('');
    setErrors(prev => { const e = { ...prev }; delete e.materials; return e; });
    toast.success('Custom material added to request list!');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      toast.error('Please fix the errors below');
      return;
    }
    setLoading(true);
    try {
      await api.post('/requests', {
        ...form,
        materials: Object.entries(selected).map(([materialId, item]) => ({
          materialId: item.isCustom ? null : materialId,
          materialName: item.name,
          quantity: item.qty,
          isCustom: !!item.isCustom
        }))
      });
      setSubmitted(true);
      toast.success('Request submitted successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const filteredMaterials = materials.filter(mat =>
    mat.name.toLowerCase().includes(search.toLowerCase())
  );

  // Success screen
  if (submitted) return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-blue-950/30 to-gray-950 flex flex-col">
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="bg-gray-800 border border-gray-700/60 rounded-3xl shadow-2xl p-10 max-w-md w-full text-center fade-in">
          <div className="w-20 h-20 bg-emerald-900/40 border border-emerald-700/50 rounded-full flex items-center justify-center mx-auto mb-5">
            <CheckCircle className="w-10 h-10 text-emerald-400" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Request Submitted!</h2>
          <p className="text-gray-400 mb-2">Your material request has been sent for coordinator review.</p>
          <p className="text-gray-500 text-sm mb-6">You will be notified once approved. Please collect materials after final approval from Lab Incharge.</p>
          <div className="bg-gray-700/40 border border-gray-600/50 rounded-xl p-4 mb-6 text-left">
            <p className="text-sm text-gray-300"><span className="font-semibold text-gray-100">Name:</span> {form.studentName}</p>
            <p className="text-sm text-gray-300"><span className="font-semibold text-gray-100">Roll No:</span> {form.rollNumber}</p>
            <p className="text-sm text-gray-300"><span className="font-semibold text-gray-100">Materials:</span> {Object.values(selected).map(i => `${i.name} x${i.qty}`).join(', ')}</p>
          </div>
          <div className="flex gap-3">
            <button onClick={() => { setSubmitted(false); setForm({ studentName:'',rollNumber:'',branch:'',projectTitle:'',projectDescription:'',expectedReturnDate:'' }); setSelected({}); }} className="btn-primary flex-1">
              Submit Another
            </button>
            <button onClick={() => navigate('/login')} className="btn-secondary flex-1">
              Back to Home
            </button>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );

  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      {/* Header */}
      <header className="bg-gray-900 border-b border-gray-700/60 shadow-xl sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-4">
          <button onClick={() => navigate('/login')} className="p-2 rounded-xl text-gray-400 hover:bg-gray-700/60 hover:text-gray-100 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 flex items-center justify-center rounded-xl overflow-hidden bg-white/10 p-0.5 border border-white/20 shadow-md">
              <img src={logo} alt="Idea Lab Logo" className="w-full h-full object-contain" />
            </div>
            <div>
              <h1 className="font-bold text-white text-sm">Idea Lab Portal</h1>
              <p className="text-xs text-gray-400">Material Request Form</p>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-1.5 text-emerald-400 text-xs font-semibold bg-emerald-900/30 px-3 py-1.5 rounded-full border border-emerald-700/40">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
            No Login Required
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 flex-1">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white">Material Request Form</h2>
          <p className="text-gray-400 mt-1">Fill in the details below to submit a material request. Your request will be reviewed by the Coordinator and Lab Incharge.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Student Details */}
          <div className="card">
            <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <User className="w-5 h-5 text-blue-400" /> Student Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label">Student Name *</label>
                <input id="student-name" type="text" value={form.studentName}
                  onChange={e => { setForm(p => ({ ...p, studentName: e.target.value })); setErrors(p => ({ ...p, studentName: '' })); }}
                  placeholder="Enter your full name" className={`input-field ${errors.studentName ? 'border-red-500 ring-1 ring-red-500/30' : ''}`} />
                {errors.studentName && <p className="text-red-400 text-xs mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{errors.studentName}</p>}
              </div>
              <div>
                <label className="label">Roll Number *</label>
                <div className="relative">
                  <Hash className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input id="roll-number" type="text" value={form.rollNumber}
                    onChange={e => { setForm(p => ({ ...p, rollNumber: e.target.value })); setErrors(p => ({ ...p, rollNumber: '' })); }}
                    placeholder="e.g. 24R11A6728" className={`input-field pl-10 ${errors.rollNumber ? 'border-red-500 ring-1 ring-red-500/30' : ''}`} />
                </div>
                {errors.rollNumber && <p className="text-red-400 text-xs mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{errors.rollNumber}</p>}
              </div>
              <div>
                <label className="label">Branch / Department *</label>
                <div className="relative">
                  <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <select id="branch" value={form.branch}
                    onChange={e => { setForm(p => ({ ...p, branch: e.target.value })); setErrors(p => ({ ...p, branch: '' })); }}
                    className={`input-field pl-10 ${errors.branch ? 'border-red-500 ring-1 ring-red-500/30' : ''}`}>
                    <option value="">Select Branch</option>
                    {['CSE', 'CSE(Data Science)', 'CSE (Cyber Security)', 'CSE (AIML)', 'CSE (IOT)', 'ECE', 'MECH', 'EEE', 'Civil'].map(b => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
                {errors.branch && <p className="text-red-400 text-xs mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{errors.branch}</p>}
              </div>
              <div>
                <label className="label">Expected Return Date *</label>
                <div className="relative">
                  <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input id="return-date" type="date" value={form.expectedReturnDate} min={today}
                    onChange={e => { setForm(p => ({ ...p, expectedReturnDate: e.target.value })); setErrors(p => ({ ...p, expectedReturnDate: '' })); }}
                    className={`input-field pl-10 ${errors.expectedReturnDate ? 'border-red-500 ring-1 ring-red-500/30' : ''}`} />
                </div>
                {errors.expectedReturnDate && <p className="text-red-400 text-xs mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{errors.expectedReturnDate}</p>}
              </div>
              <div className="md:col-span-2">
                <label className="label">Project Title *</label>
                <input id="project-title" type="text" value={form.projectTitle}
                  onChange={e => { setForm(p => ({ ...p, projectTitle: e.target.value })); setErrors(p => ({ ...p, projectTitle: '' })); }}
                  placeholder="e.g. Smart Irrigation System using IoT" className={`input-field ${errors.projectTitle ? 'border-red-500 ring-1 ring-red-500/30' : ''}`} />
                {errors.projectTitle && <p className="text-red-400 text-xs mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{errors.projectTitle}</p>}
              </div>
              <div className="md:col-span-2">
                <label className="label">Project Description *</label>
                <div className="relative">
                  <FileText className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-500" />
                  <textarea id="project-description" value={form.projectDescription} rows={3}
                    onChange={e => { setForm(p => ({ ...p, projectDescription: e.target.value })); setErrors(p => ({ ...p, projectDescription: '' })); }}
                    placeholder="Provide a brief description of the project and why you need these materials..."
                    className={`input-field pl-10 resize-none ${errors.projectDescription ? 'border-red-500 ring-1 ring-red-500/30' : ''}`} />
                </div>
                {errors.projectDescription && <p className="text-red-400 text-xs mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{errors.projectDescription}</p>}
              </div>
            </div>
          </div>

          {/* Material Selection */}
          <div className="card">
            <h3 className="text-base font-bold text-white mb-1 flex items-center gap-2">
              <Package className="w-5 h-5 text-blue-400" /> Select Materials *
            </h3>
            <p className="text-gray-400 text-sm mb-4">Check the materials you need and specify the quantity required.</p>
            {errors.materials && (
              <div className="bg-red-900/30 border border-red-700/50 rounded-xl p-3 mb-4 flex items-center gap-2 text-red-400 text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" /> {errors.materials}
              </div>
            )}

            {/* Search Bar */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="text"
                placeholder="Search materials..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-900/60 border border-gray-700/60 rounded-xl text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-600/50 transition-all shadow-inner"
              />
            </div>

            <div className="space-y-2">
              {materials.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Package className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>Loading materials...</p>
                </div>
              ) : filteredMaterials.length === 0 ? (
                <div className="text-center py-8 text-gray-500 bg-gray-900/20 rounded-xl border border-dashed border-gray-700/40">
                  <Search className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p>No materials found matching "{search}"</p>
                  <button type="button" onClick={() => setSearch('')} className="text-xs text-blue-400 mt-2 hover:underline">Clear search</button>
                </div>
              ) : filteredMaterials.map(mat => {
                const isSelected = !!selected[mat._id];
                const isLow = mat.availableQuantity <= mat.threshold;
                const outStock = mat.availableQuantity === 0;
                return (
                  <div key={mat._id}
                    className={`flex items-center gap-4 p-4 rounded-xl border transition-all duration-200 ${
                      outStock ? 'bg-gray-800/40 border-gray-700/40 opacity-50' :
                      isSelected ? 'bg-blue-900/30 border-blue-600/40 shadow-sm' : 'bg-gray-700/30 border-gray-600/40 hover:border-gray-500/60'
                    }`}>
                    <input
                      type="checkbox" id={`mat-${mat._id}`}
                      checked={isSelected}
                      disabled={outStock}
                      onChange={() => toggleMaterial(mat)}
                      className="w-5 h-5 rounded text-blue-600 accent-blue-600 cursor-pointer flex-shrink-0"
                    />
                    <label htmlFor={`mat-${mat._id}`} className={`flex-1 cursor-pointer ${outStock ? 'cursor-not-allowed' : ''}`}>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-gray-100 text-sm">{mat.name}</span>
                        {isLow && !outStock && <span className="text-xs bg-amber-900/40 text-amber-400 px-2 py-0.5 rounded-full border border-amber-700/40">⚠ Low Stock</span>}
                        {outStock && <span className="text-xs bg-red-900/40 text-red-400 px-2 py-0.5 rounded-full border border-red-700/40">Out of Stock</span>}
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">Available: <span className={`font-semibold ${isLow ? 'text-amber-400' : 'text-emerald-400'}`}>{mat.availableQuantity} {mat.unit}</span></p>
                    </label>
                    {isSelected && (
                      <div className="flex items-center gap-2">
                        <label className="text-xs text-gray-400 font-medium">Qty:</label>
                        <input type="number" min="1" max={mat.availableQuantity}
                          value={selected[mat._id]?.qty || 1}
                          onChange={e => setQty(mat._id, e.target.value)}
                          className={`w-20 px-3 py-1.5 border rounded-lg text-sm text-center bg-gray-700 text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors[`qty_${mat._id}`] ? 'border-red-500' : 'border-gray-600'}`}
                        />
                        {errors[`qty_${mat._id}`] && <p className="text-red-400 text-xs">{errors[`qty_${mat._id}`]}</p>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Custom Material Action */}
            <div className="mt-4 pt-4 border-t border-gray-700/60 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500 font-medium">Material not in the list?</span>
                <button
                  type="button"
                  onClick={() => setShowCustomForm(true)}
                  className="inline-flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 font-semibold transition-colors"
                >
                  ➕ Request a Custom Material
                </button>
              </div>

              {showCustomForm && (
                <div className="bg-gray-800/80 border border-gray-700/60 rounded-xl p-4 space-y-3 fade-in">
                  <p className="text-sm font-bold text-white mb-1">Add Custom Material Request</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-gray-400 font-medium mb-1 block">Material Name *</label>
                      <input
                        type="text"
                        placeholder="e.g. Copper Wire (1.5mm)"
                        value={customName}
                        onChange={e => { setCustomName(e.target.value); setCustomError(''); }}
                        className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-xl text-sm text-gray-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 font-medium mb-1 block">Quantity & Unit *</label>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          min="1"
                          placeholder="Qty"
                          value={customQty}
                          onChange={e => { setCustomQty(e.target.value); setCustomError(''); }}
                          className="w-20 px-3 py-2 bg-gray-900 border border-gray-700 rounded-xl text-sm text-gray-200 text-center focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                        <input
                          type="text"
                          placeholder="Unit (e.g. pcs, meters, kg)"
                          value={customUnit}
                          onChange={e => setCustomUnit(e.target.value)}
                          className="flex-1 px-3 py-2 bg-gray-900 border border-gray-700 rounded-xl text-sm text-gray-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                  {customError && <p className="text-red-400 text-xs mt-1">{customError}</p>}
                  <div className="flex justify-end gap-2 pt-2 border-t border-gray-700/60">
                    <button
                      type="button"
                      onClick={() => { setShowCustomForm(false); setCustomName(''); setCustomQty(''); setCustomUnit('pcs'); setCustomError(''); }}
                      className="px-3 py-1.5 text-xs text-gray-400 hover:text-gray-200 rounded-lg hover:bg-gray-700 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleAddCustom}
                      className="px-3 py-1.5 text-xs bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors font-semibold shadow-md"
                    >
                      Add to Selection
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Summary */}
            {Object.keys(selected).length > 0 && (
              <div className="mt-4 bg-blue-900/20 border border-blue-700/40 rounded-xl p-4">
                <p className="text-sm font-semibold text-blue-300 mb-2">Selected Materials ({Object.keys(selected).length}):</p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(selected).map(([id, item]) => (
                    <span key={id} className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full border transition-all ${
                      item.isCustom 
                        ? 'bg-amber-900/30 text-amber-300 border-amber-700/40 shadow-sm'
                        : 'bg-blue-900/40 text-blue-300 border-blue-700/40'
                    }`}>
                      {item.name} × {item.qty}
                      {item.isCustom && (
                        <span className="text-[10px] bg-amber-800/60 px-1.5 py-0.5 rounded-md font-bold uppercase tracking-wide">Custom</span>
                      )}
                      <button 
                        type="button" 
                        onClick={() => setSelected(prev => { const next = { ...prev }; delete next[id]; return next; })}
                        className="ml-1 hover:text-red-400 font-bold transition-colors"
                        title="Remove"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Submit */}
          <div className="flex gap-4">
            <button type="button" onClick={() => navigate('/login')} className="btn-secondary px-6">
              <ArrowLeft className="w-4 h-4" /> Cancel
            </button>
            <button id="submit-request-btn" type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? (
                <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Submitting...</>
              ) : (
                <><Send className="w-4 h-4" /> Submit Request</>
              )}
            </button>
          </div>
        </form>

      </main>
      <Footer />
    </div>
  );
};

export default StudentRequestPage;
