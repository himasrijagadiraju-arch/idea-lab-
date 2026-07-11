import { useState, useEffect, useCallback } from 'react';
import Navbar from '../components/Navbar';
import StatusBadge from '../components/StatusBadge';
import StatsCard from '../components/StatsCard';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSpinner from '../components/LoadingSpinner';
import Footer from '../components/Footer';
import { Package, RotateCcw, CheckCheck, XCircle, Search, User, Hash, Building2, Calendar, AlertTriangle, MessageSquare, ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';

const LabInchargeDashboard = () => {
  const [requests, setRequests] = useState([]);
  const [stats, setStats] = useState({});
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState({});
  const [messages, setMessages] = useState({});
  const [modal, setModal] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, statRes, matRes] = await Promise.all([
        api.get('/requests', { params: { status: 'approved_by_coordinator', search } }),
        api.get('/requests/stats'),
        api.get('/materials')
      ]);
      setRequests(reqRes.data);
      setStats(statRes.data);
      setMaterials(matRes.data);
    } catch {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAction = async () => {
    if (!modal) return;
    setActionLoading(true);
    try {
      await api.put(`/requests/${modal.id}/incharge-action`, {
        action: modal.action,
        message: messages[modal.id] || ''
      });
      toast.success(modal.action === 'approve' ? '✅ Fully approved! Materials issued.' : '❌ Request rejected');
      setModal(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    } finally {
      setActionLoading(false);
    }
  };

  const toggleExpand = (id) => setExpanded(p => ({ ...p, [id]: !p[id] }));
  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
  const lowStockCount = materials.filter(m => m.availableQuantity <= m.threshold).length;

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">Lab Incharge Dashboard</h1>
            <p className="text-gray-400 text-sm mt-0.5">Final approval for coordinator-approved requests</p>
          </div>
          <button onClick={fetchData} className="btn-secondary self-start sm:self-auto">
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        </div>

        {/* Low stock alert */}
        {lowStockCount > 0 && (
          <div className="bg-amber-900/20 border border-amber-700/40 rounded-2xl p-4 mb-6 flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0" />
            <div>
              <p className="text-sm font-bold text-amber-300">Low Stock Alert</p>
              <p className="text-xs text-amber-500">{lowStockCount} material{lowStockCount !== 1 ? 's are' : ' is'} running low. <a href="/materials" className="underline font-semibold text-amber-400">Manage inventory →</a></p>
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatsCard title="Awaiting Approval" value={stats.approved_coord ?? '—'} icon={Package} color="blue" description="From coordinator" />
          <StatsCard title="Materials Issued" value={stats.approved ?? '—'} icon={CheckCheck} color="green" description="Currently out" />
          <StatsCard title="Returned" value={stats.returned ?? '—'} icon={RotateCcw} color="gray" description="Back in stock" />
          <StatsCard title="Low Stock Items" value={lowStockCount} icon={AlertTriangle} color="yellow" description="Need restocking" />
        </div>

        {/* Search */}
        <div className="bg-gray-800 border border-gray-700/60 rounded-2xl shadow-lg p-4 mb-6 flex items-center gap-3">
          <Search className="w-5 h-5 text-gray-500 flex-shrink-0" />
          <input
            id="incharge-search"
            type="text"
            placeholder="Search by student name or roll number..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 text-sm text-gray-200 placeholder-gray-600 border-none outline-none bg-transparent"
          />
          {search && <button onClick={() => setSearch('')} className="text-xs text-gray-500 hover:text-gray-300">Clear</button>}
        </div>

        {/* Requests */}
        {loading ? <LoadingSpinner /> : (
          <>
            {requests.length === 0 ? (
              <div className="card text-center py-16">
                <div className="w-16 h-16 bg-gray-700/60 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Package className="w-8 h-8 text-gray-500" />
                </div>
                <h3 className="text-lg font-semibold text-gray-300 mb-1">No Requests Awaiting Approval</h3>
                <p className="text-gray-500 text-sm">{search ? 'No requests match your search.' : 'All coordinator-approved requests have been processed.'}</p>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-gray-500 font-medium">{requests.length} request{requests.length !== 1 ? 's' : ''} awaiting final approval</p>
                {requests.map(req => (
                  <div key={req._id} className="card hover:shadow-xl hover:border-gray-600/60 transition-all duration-200 fade-in">
                    {/* Top row */}
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
                      <div className="flex items-start gap-3">
                        <div className="w-11 h-11 bg-blue-900/30 rounded-2xl flex items-center justify-center flex-shrink-0 border border-blue-700/40">
                          <User className="w-5 h-5 text-blue-400" />
                        </div>
                        <div>
                          <h3 className="font-bold text-white">{req.studentName}</h3>
                          <div className="flex flex-wrap items-center gap-3 mt-1 text-sm text-gray-400">
                            <span className="flex items-center gap-1"><Hash className="w-3 h-3" />{req.rollNumber}</span>
                            <span className="flex items-center gap-1"><Building2 className="w-3 h-3" />{req.branch}</span>
                          </div>
                        </div>
                      </div>
                      <StatusBadge status={req.status} />
                    </div>

                    {/* Coordinator message if any */}
                    {req.coordinatorMessage && (
                      <div className="bg-blue-900/20 border border-blue-700/40 rounded-xl p-3 mb-3 text-sm text-blue-300">
                        <span className="font-semibold">Coordinator note: </span>{req.coordinatorMessage}
                      </div>
                    )}

                    {/* Project Info */}
                    <div className="bg-gray-700/40 rounded-xl p-4 mb-4 space-y-3">
                      <div>
                        <p className="text-xs font-bold text-blue-400 mb-0.5 uppercase tracking-wider">PROJECT TITLE</p>
                        <p className="text-sm font-semibold text-white">{req.projectTitle}</p>
                      </div>
                      <div className="border-t border-gray-700/60 pt-2">
                        <p className="text-xs font-bold text-gray-500 mb-0.5 uppercase tracking-wider">PROJECT DESCRIPTION</p>
                        <p className="text-sm text-gray-300">{req.projectDescription}</p>
                      </div>
                    </div>

                    {/* Materials */}
                    <div className="mb-4">
                      <p className="text-xs font-semibold text-gray-500 mb-2">REQUESTED MATERIALS</p>
                      <div className="flex flex-wrap gap-2">
                        {req.materials.map((m, i) => (
                          <span key={i} className={`inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all ${
                            m.isCustom
                              ? 'bg-amber-900/30 text-amber-300 border-amber-700/40 shadow-sm'
                              : 'bg-emerald-900/30 text-emerald-300 border-emerald-700/40'
                          }`}>
                            {m.materialName}
                            <span className={`ml-1.5 px-1.5 py-0.5 rounded-lg text-[10px] font-bold ${
                              m.isCustom ? 'bg-amber-800/50 text-amber-300' : 'bg-emerald-800/50 text-emerald-300'
                            }`}>
                              ×{m.quantity}
                            </span>
                            {m.isCustom && (
                              <span className="ml-1.5 text-[8px] bg-amber-800/80 px-1 py-0.5 rounded font-bold uppercase tracking-wider text-amber-300">Custom</span>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 mb-4 text-sm text-gray-400">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        Return by: <strong className="text-gray-200 ml-1">{formatDate(req.expectedReturnDate)}</strong>
                      </span>
                    </div>

                    {/* Message */}
                    <button onClick={() => toggleExpand(req._id)} className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-300 mb-3 transition-colors">
                      <MessageSquare className="w-3.5 h-3.5" />
                      Add optional message
                      {expanded[req._id] ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                    {expanded[req._id] && (
                      <textarea
                        rows={2}
                        placeholder="Optional message..."
                        value={messages[req._id] || ''}
                        onChange={e => setMessages(p => ({ ...p, [req._id]: e.target.value }))}
                        className="input-field mb-4 text-sm resize-none"
                      />
                    )}

                    {/* Actions */}
                    <div className="flex gap-3 pt-4 border-t border-gray-700/60">
                      <button
                        id={`final-approve-${req._id}`}
                        onClick={() => setModal({ id: req._id, action: 'approve' })}
                        className="btn-success flex-1"
                      >
                        <CheckCheck className="w-4 h-4" /> Final Approve
                      </button>
                      <button
                        id={`final-reject-${req._id}`}
                        onClick={() => setModal({ id: req._id, action: 'reject' })}
                        className="btn-danger flex-1"
                      >
                        <XCircle className="w-4 h-4" /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      <Footer />

      <ConfirmModal
        isOpen={!!modal}
        title={modal?.action === 'approve' ? 'Final Approve?' : 'Reject Request?'}
        message={modal?.action === 'approve'
          ? 'This will issue the materials to the student and reduce available stock accordingly.'
          : 'This will reject the request. Stock will NOT be affected.'}
        onConfirm={handleAction}
        onCancel={() => setModal(null)}
        confirmLabel={modal?.action === 'approve' ? 'Yes, Issue Materials' : 'Yes, Reject'}
        confirmClass={modal?.action === 'approve' ? 'btn-success' : 'btn-danger'}
        loading={actionLoading}
      />
    </div>
  );
};

export default LabInchargeDashboard;
