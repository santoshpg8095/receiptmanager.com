import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, Building2, Search, Sun, Moon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const SaasHeader = () => {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const submitSearch = (event) => {
    event.preventDefault();
    const value = query.trim();
    if (value) navigate(`/history?search=${encodeURIComponent(value)}`);
  };

  return (
    <header className="modern-header">
      <Link to="/dashboard" className="header-brand" aria-label="PG Manager dashboard">
        <span className="icon-tile"><Building2 size={20} /></span>
        <span>PG Manager</span>
      </Link>
      <form className="header-search" onSubmit={submitSearch}>
        <Search size={18} />
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tenants, rooms, receipts..." aria-label="Search" />
      </form>
      <button className="icon-button notification-button" onClick={() => navigate('/history')} aria-label="Open recent activity"><Bell size={19} /></button>
      <button className="icon-button" onClick={toggleTheme} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}>
        {theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}
      </button>
      <Link to="/profile" className="profile-copy" style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-primary)', textDecoration: 'none', minWidth: 0 }}>
        <div className="icon-tile" style={{ flexShrink: 0 }}>{String(user?.name || 'U').charAt(0).toUpperCase()}</div>
        <div style={{ minWidth: 0 }}><div style={{ fontWeight: 700, fontSize: 13 }}>{user?.name || 'User'}</div><div style={{ color: 'var(--text-secondary)', fontSize: 11 }}>Property owner</div></div>
      </Link>
    </header>
  );
};

export default SaasHeader;
