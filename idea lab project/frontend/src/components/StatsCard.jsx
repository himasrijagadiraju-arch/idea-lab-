const StatsCard = ({ title, value, icon: Icon, color = 'blue', description }) => {
  const colorMap = {
    blue:   { iconBg: 'bg-blue-900/40 border-blue-700/40',   icon: 'text-blue-400',   value: 'text-blue-300' },
    green:  { iconBg: 'bg-emerald-900/40 border-emerald-700/40', icon: 'text-emerald-400', value: 'text-emerald-300' },
    yellow: { iconBg: 'bg-amber-900/40 border-amber-700/40',  icon: 'text-amber-400',  value: 'text-amber-300' },
    red:    { iconBg: 'bg-red-900/40 border-red-700/40',      icon: 'text-red-400',    value: 'text-red-300' },
    gray:   { iconBg: 'bg-gray-700/40 border-gray-600/40',    icon: 'text-gray-400',   value: 'text-gray-300' },
    purple: { iconBg: 'bg-purple-900/40 border-purple-700/40', icon: 'text-purple-400', value: 'text-purple-300' },
  };
  const c = colorMap[color] || colorMap.blue;

  return (
    <div className="stat-card">
      <div className={`w-14 h-14 ${c.iconBg} border rounded-2xl flex items-center justify-center flex-shrink-0`}>
        <Icon className={`w-7 h-7 ${c.icon}`} />
      </div>
      <div>
        <p className="text-3xl font-bold text-white">{value ?? '—'}</p>
        <p className="text-sm font-semibold text-gray-300">{title}</p>
        {description && <p className="text-xs text-gray-500 mt-0.5">{description}</p>}
      </div>
    </div>
  );
};

export default StatsCard;
