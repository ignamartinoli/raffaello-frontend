import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  LayoutDashboard,
  FileText,
  FileSignature,
  Building2,
  Users,
  User,
  Menu,
  X
} from 'lucide-react';

export const Sidebar = () => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const isAdmin = user?.role?.name === 'admin';
  const isTenant = user?.role?.name === 'tenant';

  const toggleSidebar = () => setIsOpen(!isOpen);

  const menuItems = [
    { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', showFor: 'all' },
    { path: '/charges', icon: FileText, label: 'Charges', showFor: 'all' },
    { path: '/contracts', icon: FileSignature, label: 'Contracts', showFor: ['admin', 'tenant'] },
    { path: '/apartments', icon: Building2, label: 'Apartments', showFor: 'all' },
    { path: '/users', icon: Users, label: 'Users', showFor: ['admin'] },
  ];

  const shouldShowItem = (item) => {
    if (item.showFor === 'all') return true;
    if (Array.isArray(item.showFor)) {
      return item.showFor.includes(user?.role?.name);
    }
    return false;
  };

  const filteredMenuItems = menuItems.filter(shouldShowItem);

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={toggleSidebar}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-white rounded-lg shadow-lg text-gray-700 hover:bg-gray-100"
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Overlay for mobile with blur effect */}
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 backdrop-blur-sm z-30"
          onClick={toggleSidebar}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-40
          w-64 bg-white shadow-xl
          transform transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        <div className="flex flex-col h-full">
          {/* Logo/Brand */}
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-2xl font-bold text-gray-800">Raffaello</h2>
            <p className="text-sm text-gray-500 mt-1">{user?.name}</p>
            <p className="text-xs text-gray-400 capitalize">{user?.role?.name}</p>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto p-4">
            <ul className="space-y-2">
              {filteredMenuItems.map((item) => (
                <li key={item.path}>
                  <NavLink
                    to={item.path}
                    onClick={() => setIsOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center px-4 py-3 rounded-lg transition-colors ${isActive
                        ? 'bg-blue-50 text-blue-600 font-medium'
                        : 'text-gray-700 hover:bg-gray-100'
                      }`
                    }
                  >
                    <item.icon size={20} className="mr-3" />
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          {/* Profile at bottom */}
          <div className="p-4 border-t border-gray-200">
            <NavLink
              to="/profile"
              onClick={() => setIsOpen(false)}
              className={({ isActive }) =>
                `flex items-center px-4 py-3 rounded-lg transition-colors ${isActive
                  ? 'bg-blue-50 text-blue-600 font-medium'
                  : 'text-gray-700 hover:bg-gray-100'
                }`
              }
            >
              <User size={20} className="mr-3" />
              Profile
            </NavLink>
          </div>
        </div>
      </aside>
    </>
  );
};
