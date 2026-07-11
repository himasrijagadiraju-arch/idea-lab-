import { useState, useEffect, useCallback } from 'react';
import Navbar from '../components/Navbar';
import StatusBadge from '../components/StatusBadge';
import StatsCard from '../components/StatsCard';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSpinner from '../components/LoadingSpinner';
import Footer from '../components/Footer';
import { Clock, CheckCircle2, XCircle, Search, User, Hash, Building2, Calendar, Package, MessageSquare, ChevronDown, ChevronUp, RefreshCw, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';

const CoordinatorDashboard = () => {
  const [requests, setRequests] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState({});
  const [messages, setMessages] = useState({});
  const [modal, setModal] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Lab inventory states
  const [showMaterialsModal, setShowMaterialsModal] = useState(false);
  const [materials, setMaterials] = useState([]);
  const [materialsLoading, setMaterialsLoading] = useState(false);
  const [materialsSearch, setMaterialsSearch] = useState('');

  const handleOpenMaterials = async () => {
    setShowMaterialsModal(true);
    setMaterialsLoading(true);
    try {
      const res = await api.get('/materials');
      setMaterials(res.data);
    } catch {
      toast.error('Failed to load inventory data');
    } finally {
      setMaterialsLoading(false);
    }
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, statRes] = await Promise.all([
        api.get('/requests', { params: { status: 'pending_coordinator', search } }),
        api.get('/requests/stats')
      ]);
      setRequests(reqRes.data);
      setStats(statRes.data);
    } catch {
      toast.error('Failed to load requests');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAction = async () => {
    if (!modal) return;
    setActionLoading(true);
    try {
      await api.put(`/requests/${modal.id}/coordinator-action`, {
        action: modal.action,
        message: messages[modal.id] || ''
      });
      toast.success(modal.action === 'approve' ? '✅ Request approved!' : '❌ Request rejected');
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

  const filteredMaterials = materials.filter(item =>
    item.name.toLowerCase().includes(materialsSearch.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">Coordinator Dashboard</h1>
            <p className="text-gray-400 text-sm mt-0.5">Review and approve pending material requests</p>
          </div>
          <div className="flex gap-2 self-start sm:self-auto">
            <button onClick={handleOpenMaterials} className="btn-secondary">
              <Package className="w-4 h-4 text-blue-400" /> View Lab Materials
            </button>
            <button onClick={fetchData} className="btn-secondary">
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          <StatsCard title="Pending Review" value={stats.pending ?? '—'} icon={Clock} color="yellow" description="Awaiting your approval" />
          <StatsCard title="Approved by You" value={stats.approved_coord ?? '—'} icon={CheckCircle2} color="blue" description="Sent to Lab Incharge" />
          <StatsCard title="Rejected by You" value={stats.rejected_coord ?? '—'} icon={XCircle} color="red" description="Declined requests" />
        </div>

        {/* Search */}
        <div className="bg-gray-800 border border-gray-700/60 rounded-2xl shadow-lg p-4 mb-6 flex items-center gap-3">
          <Search className="w-5 h-5 text-gray-500 flex-shrink-0" />
          <input
            id="coordinator-search"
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
                  <Clock className="w-8 h-8 text-gray-500" />
                </div>
                <h3 className="text-lg font-semibold text-gray-300 mb-1">No Pending Requests</h3>
                <p className="text-gray-500 text-sm">{search ? 'No requests match your search.' : 'All requests have been reviewed.'}</p>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-gray-500 font-medium">{requests.length} pending request{requests.length !== 1 ? 's' : ''}</p>
                {requests.map(req => (
                  <div key={req._id} className="card hover:shadow-xl hover:border-gray-600/60 transition-all duration-200 fade-in">
                    {/* Top Row */}
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
                      <div className="flex items-start gap-3">
                        <div className="w-11 h-11 bg-amber-900/30 rounded-2xl flex items-center justify-center flex-shrink-0 border border-amber-700/40">
                          <User className="w-5 h-5 text-amber-400" />
                        </div>
                        <div>
                          <h3 className="font-bold text-white">{req.studentName}</h3>
                          <div className="flex flex-wrap items-center gap-3 mt-1 text-sm text-gray-400">
                            <span className="flex items-center gap-1"><Hash className="w-3 h-3" />{req.rollNumber}</span>
                            <span className="flex items-center gap-1"><Building2 className="w-3 h-3" />{req.branch}</span>
                            <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDate(req.createdAt)}</span>
                          </div>
                        </div>
                      </div>
                      <StatusBadge status={req.status} />
                    </div>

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
                      <div className="flex items-center gap-2 mb-2">
                        <Package className="w-4 h-4 text-gray-500" />
                        <span className="text-xs font-semibold text-gray-500">REQUESTED MATERIALS</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {req.materials.map((m, i) => (
                          <span key={i} className={`inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all ${
                            m.isCustom
                              ? 'bg-amber-900/30 text-amber-300 border-amber-700/40 shadow-sm'
                              : 'bg-blue-900/30 text-blue-300 border-blue-700/40'
                          }`}>
                            {m.materialName}
                            <span className={`ml-1.5 px-1.5 py-0.5 rounded-lg text-[10px] font-bold ${
                              m.isCustom ? 'bg-amber-800/50 text-amber-300' : 'bg-blue-800/50 text-blue-300'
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

                    <div className="flex items-center gap-2 mb-4 text-sm text-gray-400">
                      <Calendar className="w-4 h-4" />
                      <span>Expected Return: <strong className="text-gray-200">{formatDate(req.expectedReturnDate)}</strong></span>
                    </div>

                    {/* Message (expand) */}
                    <button onClick={() => toggleExpand(req._id)} className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-300 mb-3 transition-colors">
                      <MessageSquare className="w-3.5 h-3.5" />
                      Add optional message
                      {expanded[req._id] ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                    {expanded[req._id] && (
                      <textarea
                        rows={2}
                        placeholder="Optional message for the student or lab incharge..."
                        value={messages[req._id] || ''}
                        onChange={e => setMessages(p => ({ ...p, [req._id]: e.target.value }))}
                        className="input-field mb-4 text-sm resize-none"
                      />
                    )}

                    {/* Actions */}
                    <div className="flex gap-3 pt-4 border-t border-gray-700/60">
                      <button
                        id={`approve-${req._id}`}
                        onClick={() => setModal({ id: req._id, action: 'approve' })}
                        className="btn-success flex-1"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Approve
                      </button>
                      <button
                        id={`reject-${req._id}`}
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

      {/* Materials Inventory Modal */}
      {showMaterialsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm fade-in">
          <div className="bg-gray-900 border border-gray-800 rounded-3xl w-full max-w-2xl max-h-[80vh] flex flex-col shadow-2xl overflow-hidden slide-in">
            {/* Modal Header */}
            <div className="p-6 border-b border-gray-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-900/30 rounded-xl flex items-center justify-center border border-blue-700/40">
                  <Package className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Lab Inventory</h2>
                  <p className="text-gray-400 text-xs mt-0.5">Available materials and current stock levels</p>
                </div>
              </div>
              <button 
                onClick={() => setShowMaterialsModal(false)}
                className="w-8 h-8 rounded-full bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search Bar */}
            <div className="p-4 border-b border-gray-800/60 bg-gray-950/40">
              <div className="bg-gray-800 border border-gray-700/60 rounded-xl px-3 py-2 flex items-center gap-2">
                <Search className="w-4 h-4 text-gray-500" />
                <input
                  type="text"
                  placeholder="Search materials..."
                  value={materialsSearch}
                  onChange={e => setMaterialsSearch(e.target.value)}
                  className="flex-1 text-sm text-gray-200 placeholder-gray-600 border-none outline-none bg-transparent"
                />
                {materialsSearch && (
                  <button onClick={() => setMaterialsSearch('')} className="text-xs text-gray-500 hover:text-gray-300">
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {materialsLoading ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-3" />
                  <p className="text-sm text-gray-400">Loading inventory data...</p>
                </div>
              ) : (
                <>
                  {filteredMaterials.length === 0 ? (
                    <div className="text-center py-12 text-gray-500 text-sm">
                      No materials found matching "{materialsSearch}"
                    </div>
                  ) : (
                    <div className="grid sm:grid-cols-2 gap-3">
                      {filteredMaterials.map(item => {
                        const isLow = item.availableQuantity <= item.threshold;
                        const isOut = item.availableQuantity === 0;
                        let badgeColor = 'bg-emerald-950/55 text-emerald-400 border-emerald-800/40';
                        let badgeText = 'In Stock';
                        if (isOut) {
                          badgeColor = 'bg-rose-950/55 text-rose-400 border-rose-800/40';
                          badgeText = 'Out of Stock';
                        } else if (isLow) {
                          badgeColor = 'bg-amber-950/55 text-amber-400 border-amber-800/40';
                          badgeText = 'Low Stock';
                        }

                        return (
                          <div 
                            key={item._id} 
                            className="bg-gray-800/40 border border-gray-800 rounded-2xl p-4 hover:border-gray-700/60 transition-all duration-200"
                          >
                            <div className="flex justify-between items-start gap-2 mb-2">
                              <h4 className="font-semibold text-white text-sm sm:text-base line-clamp-1">{item.name}</h4>
                              <span className={`inline-flex px-2 py-0.5 text-[10px] font-semibold border rounded-full ${badgeColor}`}>
                                {badgeText}
                              </span>
                            </div>
                            
                            <div className="flex justify-between items-center text-xs mt-3">
                              <span className="text-gray-400">Available Qty:</span>
                              <span className="font-bold text-white bg-gray-800 px-2 py-1 rounded-lg">
                                {item.availableQuantity} / {item.totalQuantity} <span className="text-gray-400 font-medium text-[10px] ml-0.5">{item.unit}</span>
                              </span>
                            </div>
                            
                            {item.description && (
                              <p className="text-[11px] text-gray-500 mt-2 line-clamp-1 border-t border-gray-800/60 pt-1.5 italic">
                                {item.description}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-gray-950/50 border-t border-gray-800 flex justify-end">
              <button 
                onClick={() => setShowMaterialsModal(false)}
                className="btn-secondary text-sm px-5 py-2.5"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!modal}
        title={modal?.action === 'approve' ? 'Approve Request?' : 'Reject Request?'}
        message={modal?.action === 'approve'
          ? 'This will forward the request to the Lab Incharge for final approval.'
          : 'This will reject the request. The student will be notified.'}
        onConfirm={handleAction}
        onCancel={() => setModal(null)}
        confirmLabel={modal?.action === 'approve' ? 'Yes, Approve' : 'Yes, Reject'}
        confirmClass={modal?.action === 'approve' ? 'btn-success' : 'btn-danger'}
        loading={actionLoading}
      />
    </div>
  );
};

export default CoordinatorDashboard;
