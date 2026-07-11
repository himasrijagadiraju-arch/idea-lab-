import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSpinner from '../components/LoadingSpinner';
import Footer from '../components/Footer';
import {
  Users, UserPlus, Trash2, Mail, Phone, Building2, Shield,
  Search, X, Save, XCircle, Eye, EyeOff, RefreshCw, Crown, FlaskConical, FileDown
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import exportToExcel from '../utils/excelUtils';

const emptyForm = { name: '', email: '', password: '', role: 'lab_incharge', phone: '', department: '' };

const roleBadge = (role) => role === 'coordinator'
  ? <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-900/40 text-purple-300 border border-purple-700/40"><Crown className="w-3 h-3" />Coordinator</span>
  : <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-900/40 text-blue-300 border border-blue-700/40"><FlaskConical className="w-3 h-3" />Lab Incharge</span>;

const UserManagementPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [deleteModal, setDeleteModal] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/auth/users');
      setUsers(res.data);
    } catch {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const filtered = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Full name is required';
    if (!form.email.trim()) e.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email';
    if (!form.password.trim()) e.password = 'Password is required';
    else if (form.password.length < 6) e.password = 'Password must be at least 6 characters';
    if (!form.role) e.role = 'Role is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const openAdd = () => {
    setForm(emptyForm);
    setErrors({});
    setShowPass(false);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      await api.post('/auth/users', form);
      toast.success(`✅ ${form.role === 'coordinator' ? 'Coordinator' : 'Lab Incharge'} account created!`);
      setShowForm(false);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create user');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteModal) return;
    setDeleting(true);
    try {
      await api.delete(`/auth/users/${deleteModal.id}`);
      toast.success(`🗑️ ${deleteModal.name} removed`);
      setDeleteModal(null);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  const handleExport = () => {
    if (users.length === 0) return toast.error('No users to export');
    
    const exportData = users.map(u => ({
      'Name': u.name,
      'Email': u.email,
      'Role': u.role === 'coordinator' ? 'Coordinator' : 'Lab Incharge',
      'Phone': u.phone || '—',
      'Department': u.department || '—',
      'Joined Date': new Date(u.createdAt).toLocaleDateString('en-IN')
    }));

    exportToExcel(exportData, 'IdeaLab_Staff_List', 'Staff');
    toast.success('📊 Staff list exported to Excel');
  };

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-3">
              <Users className="w-7 h-7 text-blue-400" /> User Management
            </h1>
            <p className="text-gray-400 text-sm mt-0.5">Add coordinators and lab incharges — manage staff access</p>
          </div>
          <div className="flex flex-wrap gap-2 sm:gap-3">
            <button onClick={handleExport} className="btn-secondary">
              <FileDown className="w-4 h-4" /> Export
            </button>
            <button onClick={fetchUsers} className="btn-secondary">
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
            <button id="add-user-btn" onClick={openAdd} className="btn-primary">
              <UserPlus className="w-4 h-4" /> Add User
            </button>
          </div>
        </div>

        {/* Stats strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
          <div className="card flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-purple-900/40 border border-purple-700/40 flex items-center justify-center flex-shrink-0">
              <Crown className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{users.filter(u => u.role === 'coordinator').length}</p>
              <p className="text-xs text-gray-400">Coordinators</p>
            </div>
          </div>
          <div className="card flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-blue-900/40 border border-blue-700/40 flex items-center justify-center flex-shrink-0">
              <FlaskConical className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{users.filter(u => u.role === 'lab_incharge').length}</p>
              <p className="text-xs text-gray-400">Lab Incharges</p>
            </div>
          </div>
          <div className="card flex items-center gap-4 col-span-2 sm:col-span-1">
            <div className="w-10 h-10 rounded-xl bg-emerald-900/40 border border-emerald-700/40 flex items-center justify-center flex-shrink-0">
              <Users className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{users.length}</p>
              <p className="text-xs text-gray-400">Total Staff</p>
            </div>
          </div>
        </div>

        {/* Add User Form */}
        {showForm && (
          <div className="card mb-6 border-2 border-blue-700/50 bg-blue-900/10 fade-in">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-white flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-blue-400" /> Add New Staff Account
              </h3>
              <button onClick={() => setShowForm(false)} className="p-1.5 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-gray-700/60 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Full Name */}
              <div>
                <label className="label">Full Name *</label>
                <input id="user-name" type="text" value={form.name}
                  onChange={e => { setForm(p => ({ ...p, name: e.target.value })); setErrors(p => ({ ...p, name: '' })); }}
                  placeholder="e.g. Dr. Ramesh Kumar"
                  className={`input-field ${errors.name ? 'border-red-500' : ''}`} />
                {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name}</p>}
              </div>

              {/* Email */}
              <div>
                <label className="label">Email Address *</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input id="user-email" type="email" value={form.email}
                    onChange={e => { setForm(p => ({ ...p, email: e.target.value })); setErrors(p => ({ ...p, email: '' })); }}
                    placeholder="email@idealab.edu"
                    className={`input-field pl-10 ${errors.email ? 'border-red-500' : ''}`} />
                </div>
                {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email}</p>}
              </div>

              {/* Password */}
              <div>
                <label className="label">Password *</label>
                <div className="relative">
                  <input id="user-password" type={showPass ? 'text' : 'password'} value={form.password}
                    onChange={e => { setForm(p => ({ ...p, password: e.target.value })); setErrors(p => ({ ...p, password: '' })); }}
                    placeholder="Min. 6 characters"
                    className={`input-field pr-11 ${errors.password ? 'border-red-500' : ''}`} />
                  <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors">
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && <p className="text-red-400 text-xs mt-1">{errors.password}</p>}
              </div>

              {/* Role */}
              <div>
                <label className="label">Role *</label>
                <div className="relative">
                  <Shield className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <select id="user-role" value={form.role}
                    onChange={e => setForm(p => ({ ...p, role: e.target.value }))}
                    className="input-field pl-10">
                    <option value="lab_incharge">Lab Incharge</option>
                    <option value="coordinator">Coordinator</option>
                  </select>
                </div>
              </div>

              {/* Phone */}
              <div>
                <label className="label">Phone (optional)</label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input id="user-phone" type="tel" value={form.phone}
                    onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
                    placeholder="+91 9876543210"
                    className="input-field pl-10" />
                </div>
              </div>

              {/* Department */}
              <div>
                <label className="label">Department (optional)</label>
                <div className="relative">
                  <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input id="user-dept" type="text" value={form.department}
                    onChange={e => setForm(p => ({ ...p, department: e.target.value }))}
                    placeholder="e.g. Computer Science"
                    className="input-field pl-10" />
                </div>
              </div>

              {/* Actions */}
              <div className="sm:col-span-2 lg:col-span-3 flex gap-3 pt-2">
                <button id="save-user-btn" onClick={handleSave} disabled={saving} className="btn-primary">
                  {saving ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Creating...</> : <><Save className="w-4 h-4" /> Create Account</>}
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
            id="user-search"
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 text-sm text-gray-200 placeholder-gray-600 border-none outline-none bg-transparent"
          />
          {search && <button onClick={() => setSearch('')} className="text-xs text-gray-500 hover:text-gray-300 transition-colors">Clear</button>}
        </div>

        {/* Users Table */}
        {loading ? <LoadingSpinner /> : (
          filtered.length === 0 ? (
            <div className="card text-center py-16">
              <Users className="w-10 h-10 text-gray-600 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-gray-400 mb-1">No Users Found</h3>
              <p className="text-gray-600 text-sm">Add a new staff account to get started.</p>
            </div>
          ) : (
            <div className="bg-gray-800 rounded-2xl border border-gray-700/60 shadow-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-900/60 border-b border-gray-700/60">
                      <th className="text-left text-xs font-bold text-gray-500 uppercase tracking-wider px-6 py-4">Staff Member</th>
                      <th className="text-left text-xs font-bold text-gray-500 uppercase tracking-wider px-6 py-4">Contact</th>
                      <th className="text-left text-xs font-bold text-gray-500 uppercase tracking-wider px-6 py-4">Department</th>
                      <th className="text-left text-xs font-bold text-gray-500 uppercase tracking-wider px-6 py-4">Role</th>
                      <th className="text-left text-xs font-bold text-gray-500 uppercase tracking-wider px-6 py-4">Added On</th>
                      <th className="text-left text-xs font-bold text-gray-500 uppercase tracking-wider px-6 py-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700/40">
                    {filtered.map(u => (
                      <tr key={u._id} className="hover:bg-gray-700/30 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold border ${u.role === 'coordinator' ? 'bg-purple-900/40 border-purple-700/40 text-purple-300' : 'bg-blue-900/40 border-blue-700/40 text-blue-300'}`}>
                              {u.name.charAt(0)}
                            </div>
                            <div>
                              <p className="font-semibold text-gray-100 text-sm">{u.name}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm text-gray-300 flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-gray-500" />{u.email}
                          </p>
                          {u.phone && (
                            <p className="text-xs text-gray-500 flex items-center gap-1.5 mt-0.5">
                              <Phone className="w-3 h-3" />{u.phone}
                            </p>
                          )}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-400">
                          {u.department || <span className="text-gray-600 italic">—</span>}
                        </td>
                        <td className="px-6 py-4">
                          {roleBadge(u.role)}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-400">
                          {formatDate(u.createdAt)}
                        </td>
                        <td className="px-6 py-4">
                          <button
                            id={`delete-user-${u._id}`}
                            onClick={() => setDeleteModal({ id: u._id, name: u.name })}
                            className="p-2 text-red-500 hover:bg-red-900/30 hover:text-red-400 rounded-xl transition-all"
                            title="Delete user"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-6 py-3 bg-gray-900/40 border-t border-gray-700/60 flex items-center justify-between text-xs text-gray-500">
                <span>{filtered.length} staff member{filtered.length !== 1 ? 's' : ''}</span>
                <span className="flex items-center gap-4">
                  <span className="text-purple-400 font-medium">{users.filter(u => u.role === 'coordinator').length} coordinator{users.filter(u => u.role === 'coordinator').length !== 1 ? 's' : ''}</span>
                  <span className="text-blue-400 font-medium">{users.filter(u => u.role === 'lab_incharge').length} incharge{users.filter(u => u.role === 'lab_incharge').length !== 1 ? 's' : ''}</span>
                </span>
              </div>
            </div>
          )
        )}
      </main>

      <Footer />

      <ConfirmModal
        isOpen={!!deleteModal}
        title="Remove Staff Account?"
        message={`This will permanently delete "${deleteModal?.name}"'s account. They will no longer be able to log in.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteModal(null)}
        confirmLabel="Yes, Remove"
        confirmClass="btn-danger"
        loading={deleting}
      />
    </div>
  );
};

export default UserManagementPage;
