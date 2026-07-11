import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lightbulb, LayoutDashboard, Package, FileText, LogOut, Menu, X, Users } from 'lucide-react';
import { useState } from 'react';
import logo from '../logo.png';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const coordinatorLinks = [
    { path: '/coordinator', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/users', label: 'User Management', icon: Users },
  ];

  const inchargeLinks = [
    { path: '/incharge', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/issued', label: 'Issued Materials', icon: FileText },
    { path: '/materials', label: 'Manage Materials', icon: Package },
  ];

  const links = user?.role === 'coordinator' ? coordinatorLinks : inchargeLinks;

  return (
    <nav className="bg-gray-900 border-b border-gray-700/60 shadow-xl sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 flex items-center justify-center rounded-xl overflow-hidden bg-white/10 p-0.5 border border-white/20 shadow-md">
              <img src={logo} alt="Idea Lab Logo" className="w-full h-full object-contain" />
            </div>
            <div>
              <p className="font-bold text-white text-sm leading-tight">Idea Lab Portal</p>
              <p className="text-xs text-gray-400 leading-tight capitalize">
                {user?.role === 'lab_incharge' ? 'Lab Incharge' : 'Coordinator'}
              </p>
            </div>
          </div>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-1">
            {links.map(({ path, label, icon: Icon }) => (
              <Link
                key={path}
                to={path}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                  location.pathname === path
                    ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                    : 'text-gray-400 hover:bg-gray-700/60 hover:text-gray-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            ))}
          </div>

          {/* User + Logout */}
          <div className="hidden md:flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-semibold text-gray-100">{user?.name}</p>
              <p className="text-xs text-gray-500">{user?.email}</p>
            </div>
            <div className="w-9 h-9 bg-blue-600/20 border border-blue-500/40 rounded-full flex items-center justify-center text-blue-400 font-bold text-sm">
              {user?.name?.charAt(0)}
            </div>
            <button onClick={handleLogout} className="flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:bg-red-900/30 hover:text-red-300 rounded-xl transition-all duration-200">
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>

          {/* Mobile toggle */}
          <button className="md:hidden p-2 rounded-lg text-gray-400 hover:bg-gray-700/60" onClick={() => setMobileOpen(!mobileOpen)}>
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="md:hidden pb-4 pt-2 border-t border-gray-700/60 mt-2 space-y-1">
            {links.map(({ path, label, icon: Icon }) => (
              <Link key={path} to={path} onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  location.pathname === path ? 'bg-blue-600/20 text-blue-400' : 'text-gray-400 hover:bg-gray-700/60 hover:text-gray-100'
                }`}
              >
                <Icon className="w-4 h-4" /> {label}
              </Link>
            ))}
            <button onClick={handleLogout} className="flex items-center gap-2 px-4 py-2.5 text-sm text-red-400 hover:bg-red-900/30 rounded-xl transition-all w-full">
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
