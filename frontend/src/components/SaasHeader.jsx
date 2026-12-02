import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Building2, UserCircle, User, LogOut, Sun, Moon
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import toast from 'react-hot-toast';

const SaasHeader = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/login');
    setIsProfileOpen(false);
  };

  return (
    <header className="modern-header" style={{ width: '100%', zIndex: 60, position: 'relative' }}>
      
      {/* Brand */}
      <Link to="/dashboard" className="header-brand-link">
        <div className="icon-tile header-brand-icon">
          <Building2 size={18} />
        </div>
        <div className="header-brand-copy">
          <strong className="brand-name">
            PG Manager
          </strong>
          <div className="header-brand-subtitle">
            Property workspace
          </div>
        </div>
      </Link>

      <div style={{ flex: 1 }}></div>

      {/* Account Icon & Dropdown */}
      <div style={{ display: 'flex', alignItems: 'center' }} ref={dropdownRef}>
        <button
          className="profile-trigger"
          onClick={() => setIsProfileOpen(!isProfileOpen)}
          aria-label="Open user menu"
        >
          <UserCircle className="profile-trigger-icon" size={32} />
        </button>

        {isProfileOpen && (
          <div 
            style={{ 
              position: 'absolute', top: '70px', right: '24px', width: '240px',
              background: 'var(--surface)', border: '1px solid var(--border-color)',
              borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
              display: 'flex', flexDirection: 'column', overflow: 'hidden', zIndex: 100
            }}
          >
            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-color)', background: 'var(--surface-hover)' }}>
              <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>{user?.name || 'User'}</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Property owner</div>
            </div>
            
            <Link to="/profile" onClick={() => setIsProfileOpen(false)} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', color: 'var(--text-primary)', textDecoration: 'none', fontSize: '14px', borderBottom: '1px solid var(--border-color)' }}>
              <User size={16} /> Profile Details
            </Link>
            <button onClick={toggleTheme} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', color: 'var(--text-primary)', background: 'transparent', border: 'none', borderBottom: '1px solid var(--border-color)', width: '100%', textAlign: 'left', cursor: 'pointer', fontSize: '14px' }}>
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
              {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
            </button>
            
            <button onClick={handleLogout} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', color: '#ef4444', background: 'transparent', border: 'none', width: '100%', textAlign: 'left', cursor: 'pointer', fontSize: '14px' }}>
              <LogOut size={16} /> Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

export default SaasHeader;