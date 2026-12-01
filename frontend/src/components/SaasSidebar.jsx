import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Building2, LayoutDashboard, DoorOpen, Users, ReceiptText, WalletCards,
  PieChart, Settings, LogOut, Menu, X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const navItems = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Rooms & Beds', path: '/rooms', icon: DoorOpen },
  { name: 'Tenants', path: '/rooms', icon: Users },
  { name: 'Payments & Rent', path: '/history', icon: WalletCards },
  { name: 'Receipts', path: '/history', icon: ReceiptText },
  { name: 'Reports & Analytics', path: '/analytics', icon: PieChart },
  { name: 'Settings', path: '/profile', icon: Settings },
];

const SaasSidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sidebarCollapsed') === 'true');

  useEffect(() => {
    localStorage.setItem('sidebarCollapsed', String(collapsed));
  }, [collapsed]);

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  return (
    <>
      <button className="icon-button lg:hidden" style={{ position: 'fixed', left: 12, top: 10, zIndex: 70 }} onClick={() => setOpen(true)} aria-label="Open navigation">
        <Menu size={20} />
      </button>
      {open && <button className="mobile-drawer-overlay" aria-label="Close navigation" onClick={() => setOpen(false)} />}
      <aside className={`modern-sidebar ${collapsed ? 'collapsed' : ''} ${open ? 'open' : ''}`}>
        <div style={{ height: 76, display: 'flex', alignItems: 'center', gap: 10, padding: '0 18px', borderBottom: '1px solid var(--border-color)' }}>
          <div className="icon-tile" style={{ flexShrink: 0 }}><Building2 size={21} /></div>
          {!collapsed && <div><strong className="brand-name">PG Manager</strong><div style={{ color: 'var(--text-secondary)', fontSize: 11 }}>Property workspace</div></div>}
          <button className="icon-button" style={{ marginLeft: 'auto', width: 36, height: 36 }} onClick={() => setCollapsed(!collapsed)} aria-label="Collapse sidebar">
            <Menu size={18} />
          </button>
          <button className="icon-button lg:hidden" style={{ width: 36, height: 36 }} onClick={() => setOpen(false)} aria-label="Close navigation"><X size={18} /></button>
        </div>

        <nav style={{ flex: 1, paddingTop: 14, overflowY: 'auto' }}>
          {navItems.map(({ name, path, icon: Icon }) => (
            <NavLink key={name} to={path} onClick={() => setOpen(false)} className={({ isActive }) => `sidebar-nav-link ${isActive ? 'active' : ''}`} title={collapsed ? name : undefined}>
              <Icon size={20} /><span style={{ display: collapsed ? 'none' : 'block' }}>{name}</span>
            </NavLink>
          ))}
        </nav>

        <div style={{ padding: 12, borderTop: '1px solid var(--border-color)' }}>
          {!collapsed && user && <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 8px 12px' }}>
            <div className="icon-tile" style={{ flexShrink: 0 }}>{String(user.name || 'U').charAt(0).toUpperCase()}</div>
            <div style={{ minWidth: 0 }}><div style={{ fontWeight: 700, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.name}</div><div style={{ color: 'var(--text-secondary)', fontSize: 11 }}>{user.role}</div></div>
          </div>}
          <button className="sidebar-nav-link" style={{ width: 'calc(100% - 24px)', border: 0, background: 'transparent', cursor: 'pointer' }} onClick={handleLogout}>
            <LogOut size={20} /><span style={{ display: collapsed ? 'none' : 'block' }}>Logout</span>
          </button>
        </div>
      </aside>
      <nav className="mobile-bottom-nav" aria-label="Primary mobile navigation">
        <NavLink to="/dashboard"><LayoutDashboard size={20} /><span>Dashboard</span></NavLink>
        <NavLink to="/rooms"><DoorOpen size={20} /><span>Rooms</span></NavLink>
        <NavLink to="/rooms"><Users size={20} /><span>Tenants</span></NavLink>
        <NavLink to="/history"><WalletCards size={20} /><span>Payments</span></NavLink>
      </nav>
    </>
  );
};

export default SaasSidebar;
