import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, DoorOpen, ReceiptText, QrCode,
  PieChart, Settings, Menu, X
} from 'lucide-react';

const navItems = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Rooms & Beds', path: '/rooms', icon: DoorOpen },
  { name: 'Receipts', path: '/history', icon: ReceiptText },
  { name: 'Verify Receipt', path: '/verify', icon: QrCode },
  { name: 'Reports & Analytics', path: '/analytics', icon: PieChart },
  { name: 'Settings', path: '/profile', icon: Settings },
];

const SaasSidebar = ({ isOpen, onOpen, onClose }) => {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sidebarCollapsed') === 'true');

  useEffect(() => {
    localStorage.setItem('sidebarCollapsed', String(collapsed));
  }, [collapsed]);

  return (
    <>
      <button
        className="icon-button mobile-menu-button"
        onClick={isOpen ? onClose : onOpen}
        aria-label={isOpen ? 'Close navigation' : 'Open navigation'}
        aria-expanded={isOpen}
      >
        {isOpen ? <X size={18} /> : <Menu size={18} />}
      </button>

      {/* Mobile Overlay */}
      {isOpen && (
        <button 
          className="mobile-drawer-overlay lg:hidden" 
          aria-label="Close navigation" 
          onClick={onClose} 
        />
      )}

      {/* Sidebar Container */}
      <aside 
        className={`modern-sidebar ${collapsed ? 'collapsed' : ''} ${isOpen ? 'open' : ''}`}
      >
        
        {/* Navigation Links */}
        <nav style={{ flex: 1, paddingTop: 14, overflowY: 'auto' }}>
          {navItems.map(({ name, path, icon: Icon }) => {
            const isSelected = location.pathname === path;
            return (
            <Link 
              key={name} 
              to={path} 
              onClick={onClose} 
              className={`sidebar-nav-link ${isSelected ? 'active' : ''}`} 
              title={collapsed ? name : undefined}
            >
              <Icon size={16} />
              <span style={{ display: collapsed && !isOpen ? 'none' : 'block' }}>{name}</span>
            </Link>
            );
          })}
        </nav>

      </aside>
    </>
  );
};

export default SaasSidebar;