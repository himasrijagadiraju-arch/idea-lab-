import { Clock, CheckCircle, XCircle, CheckCheck, RotateCcw } from 'lucide-react';

const STATUS_CONFIG = {
  pending_coordinator: {
    label: 'Pending Coordinator',
    className: 'badge-pending',
    icon: Clock,
  },
  approved_by_coordinator: {
    label: 'Coordinator Approved',
    className: 'badge-coord-approved',
    icon: CheckCircle,
  },
  approved: {
    label: 'Fully Approved',
    className: 'badge-approved',
    icon: CheckCheck,
  },
  rejected_by_coordinator: {
    label: 'Rejected by Coordinator',
    className: 'badge-rejected',
    icon: XCircle,
  },
  rejected: {
    label: 'Rejected',
    className: 'badge-rejected',
    icon: XCircle,
  },
  returned: {
    label: 'Returned',
    className: 'badge-returned',
    icon: RotateCcw,
  },
};

const StatusBadge = ({ status }) => {
  const config = STATUS_CONFIG[status] || { label: status, className: 'badge-returned', icon: Clock };
  const Icon = config.icon;
  return (
    <span className={config.className}>
      <Icon className="w-3 h-3" />
      {config.label}
    </span>
  );
};

export default StatusBadge;
