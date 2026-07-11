import { useState, useEffect, useCallback } from 'react';
import Navbar from '../components/Navbar';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSpinner from '../components/LoadingSpinner';
import Footer from '../components/Footer';
import { RotateCcw, Search, Package, User, FileDown } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import exportToExcel from '../utils/excelUtils';

const FILTERS = [
  { label: 'All Issued', value: '' },
  { label: 'Currently Out', value: 'approved' },
  { label: 'Returned', value: 'returned' },
];

const IssuedMaterialsPage = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('approved');
  const [modal, setModal] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const params = { search };
      if (filter) params.status = filter;
      else params.status = 'approved,returned';
      const res = await api.get('/requests', { params: filter ? params : { search } });
      if (!filter) {
        setRequests(res.data.filter(r => ['approved', 'returned'].includes(r.status)));
      } else {
        setRequests(res.data);
      }
    } catch {
      toast.error('Failed to load issued materials');
    } finally {
      setLoading(false);
    }
  }, [search, filter]);

  useEffect(() => { fetchRequests(); }, [fetchRequests]);

  const handleReturn = async () => {
    if (!modal) return;
    setActionLoading(true);
    try {
      await api.put(`/requests/${modal.id}/return`);
      toast.success('✅ Material marked as returned! Stock updated.');
      setModal(null);
      fetchRequests();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Return action failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleExport = () => {
    if (requests.length === 0) return toast.error('No records to export');
    
    const exportData = requests.map(r => ({
      'Student Name': r.studentName,
      'Roll Number': r.rollNumber,
      'Branch': r.branch,
      'Materials': r.materials.map(m => `${m.materialName} x${m.quantity}`).join(', '),
      'Project Title': r.projectTitle,
      'Project Description': r.projectDescription,
      'Issue Date': new Date(r.issueDate).toLocaleDateString('en-IN'),
      'Expected Return': new Date(r.expectedReturnDate).toLocaleDateString('en-IN'),
      'Return Date': r.returnDate ? new Date(r.returnDate).toLocaleDateString('en-IN') : '—',
      'Status': r.status.toUpperCase()
    }));

    exportToExcel(exportData, 'IdeaLab_Issued_Materials', 'IssuedData');
    toast.success('📊 Issued records exported to Excel');
  };

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
  const isOverdue = (req) => req.status === 'approved' && new Date(req.expectedReturnDate) < new Date();

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">Issued Materials</h1>
            <p className="text-gray-400 text-sm mt-0.5">Track all issued materials and manage returns</p>
          </div>
          <button onClick={handleExport} className="btn-secondary self-start sm:self-auto">
            <FileDown className="w-4 h-4" /> Export Excel
          </button>
        </div>

        {/* Filters & Search */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="bg-gray-800 border border-gray-700/60 rounded-2xl shadow-lg p-4 flex items-center gap-3 flex-1">
            <Search className="w-5 h-5 text-gray-500 flex-shrink-0" />
            <input
              id="issued-search"
              type="text"
              placeholder="Search by student name or roll number..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="flex-1 text-sm text-gray-200 placeholder-gray-600 border-none outline-none bg-transparent"
            />
          </div>
          <div className="flex gap-2">
            {FILTERS.map(f => (
              <button key={f.value} onClick={() => setFilter(f.value)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${
                  filter === f.value
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-500/30'
                    : 'bg-gray-800 text-gray-400 border-gray-700/60 hover:border-gray-600 hover:text-gray-200'
                }`}>
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        {loading ? <LoadingSpinner /> : (
          requests.length === 0 ? (
            <div className="card text-center py-16">
              <Package className="w-10 h-10 text-gray-600 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-gray-400 mb-1">No Records Found</h3>
              <p className="text-gray-600 text-sm">No issued materials match your filters.</p>
            </div>
          ) : (
            <div className="bg-gray-800 rounded-2xl border border-gray-700/60 shadow-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-900/60 border-b border-gray-700/60">
                      <th className="text-left text-xs font-bold text-gray-500 uppercase tracking-wider px-6 py-4">Student</th>
                      <th className="text-left text-xs font-bold text-gray-500 uppercase tracking-wider px-6 py-4">Materials</th>
                      <th className="text-left text-xs font-bold text-gray-500 uppercase tracking-wider px-6 py-4">Issue Date</th>
                      <th className="text-left text-xs font-bold text-gray-500 uppercase tracking-wider px-6 py-4">Return By</th>
                      <th className="text-left text-xs font-bold text-gray-500 uppercase tracking-wider px-6 py-4">Status</th>
                      <th className="text-left text-xs font-bold text-gray-500 uppercase tracking-wider px-6 py-4">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700/40">
                    {requests.map(req => (
                      <tr key={req._id} className={`hover:bg-gray-700/30 transition-colors ${isOverdue(req) ? 'bg-red-950/20' : ''}`}>
                        <td className="px-6 py-4">
                          <div>
                            <p className="font-semibold text-gray-100 text-sm">{req.studentName}</p>
                            <p className="text-xs text-gray-500">{req.rollNumber} • {req.branch}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap gap-1.5">
                            {req.materials.map((m, i) => (
                              <span key={i} className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-lg border transition-all ${
                                m.isCustom
                                  ? 'bg-amber-950/40 text-amber-300 border-amber-800/40'
                                  : 'bg-gray-700/60 text-gray-300 border-gray-600/40'
                              }`}>
                                {m.materialName} ×{m.quantity}
                                {m.isCustom && (
                                  <span className="text-[9px] bg-amber-800/60 px-1 py-0.5 rounded font-bold uppercase tracking-wider text-amber-300">Custom</span>
                                )}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-400">{formatDate(req.issueDate)}</td>
                        <td className="px-6 py-4">
                          <div>
                            <p className={`text-sm font-medium ${isOverdue(req) ? 'text-red-400' : 'text-gray-400'}`}>
                              {formatDate(req.expectedReturnDate)}
                            </p>
                            {isOverdue(req) && (
                              <p className="text-xs text-red-500 font-semibold mt-0.5">⚠ Overdue</p>
                            )}
                            {req.returnDate && (
                              <p className="text-xs text-emerald-500 mt-0.5">Returned: {formatDate(req.returnDate)}</p>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge status={req.status} />
                        </td>
                        <td className="px-6 py-4">
                          {req.status === 'approved' && (
                            <button
                              id={`return-${req._id}`}
                              onClick={() => setModal({ id: req._id })}
                              className="inline-flex items-center gap-1.5 px-3 py-2 bg-gray-700/60 hover:bg-emerald-900/40 text-gray-300 hover:text-emerald-400 border border-gray-600/40 hover:border-emerald-700/50 text-xs font-semibold rounded-xl transition-all duration-200"
                            >
                              <RotateCcw className="w-3.5 h-3.5" /> Mark Returned
                            </button>
                          )}
                          {req.status === 'returned' && (
                            <span className="text-xs text-gray-600 font-medium">— Completed —</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-6 py-3 bg-gray-900/40 border-t border-gray-700/60 text-xs text-gray-500">
                Showing {requests.length} record{requests.length !== 1 ? 's' : ''}
              </div>
            </div>
          )
        )}
      </main>

      <Footer />

      <ConfirmModal
        isOpen={!!modal}
        title="Mark as Returned?"
        message="This will mark the materials as returned and restore them to available stock."
        onConfirm={handleReturn}
        onCancel={() => setModal(null)}
        confirmLabel="Yes, Mark Returned"
        confirmClass="btn-success"
        loading={actionLoading}
      />
    </div>
  );
};

export default IssuedMaterialsPage;
