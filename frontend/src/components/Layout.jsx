import { useState, useEffect } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { FiHome, FiUsers, FiUser, FiLogOut, FiMoon, FiSun, FiLock, FiX, FiTrendingUp, FiSearch } from 'react-icons/fi';
import { toast } from 'react-toastify';
import useAuthStore from '../store/useAuthStore';
import { useTheme } from '../context/ThemeContext';
import { authAPI } from '../services/api';
import GlobalSearch from './GlobalSearch';
import './Layout.css';

const Layout = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { darkMode, toggleDarkMode } = useTheme();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  // Keyboard shortcut for search (Ctrl+K or Cmd+K)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setShowSearch(true);
      }
      if (e.key === 'Escape') {
        setShowSearch(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    try {
      await authAPI.changePassword({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      });
      toast.success('Password changed successfully');
      setShowPasswordModal(false);
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to change password');
    }
  };

  const handlePasswordInputChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="layout">
      <nav className="navbar">
        <div className="navbar-brand">
          <h2>🌌 Quanta Kanban</h2>
          <span className="company-badge">{localStorage.getItem('companyName') || 'No Company'}</span>
        </div>
        
        <div className="navbar-menu">
          <Link to="/" className="nav-link">
            <FiHome /> Dashboard
          </Link>
          <Link to="/staff" className="nav-link">
            <FiUsers /> Staff
          </Link>
          {user?.role === 'admin' && (
            <Link to="/analytics" className="nav-link">
              <FiTrendingUp /> Analytics
            </Link>
          )}
          <button onClick={() => setShowSearch(true)} className="nav-link search-btn" title="Search (Ctrl+K)">
            <FiSearch /> Search
          </button>
          <Link to="/profile" className="nav-link">
            <FiUser /> Profile
          </Link>
          <button onClick={toggleDarkMode} className="nav-link theme-toggle" title={darkMode ? 'Light Mode' : 'Dark Mode'}>
            {darkMode ? <FiSun /> : <FiMoon />}
          </button>
          <button onClick={handleLogout} className="nav-link logout-btn">
            <FiLogOut /> Logout
          </button>
        </div>

        <div className="navbar-user" onClick={() => setShowProfileMenu(!showProfileMenu)}>
          <div className="user-avatar">
            {user?.avatar ? (
              <img src={user.avatar} alt={user.fullName} />
            ) : (
              <span>{user?.firstName?.[0]}{user?.lastName?.[0]}</span>
            )}
          </div>
          <div className="user-info">
            <span className="user-name">{user?.fullName}</span>
            <span className="user-role">{user?.role}</span>
          </div>
          
          {showProfileMenu && (
            <div className="profile-dropdown" onClick={(e) => e.stopPropagation()}>
              <button 
                className="dropdown-item"
                onClick={() => {
                  setShowPasswordModal(true);
                  setShowProfileMenu(false);
                }}
              >
                <FiLock /> Change Password
              </button>
            </div>
          )}
        </div>
      </nav>

      <main className="main-content">
        <Outlet />
      </main>

      {/* Change Password Modal */}
      {showPasswordModal && (
        <div className="modal-overlay" onClick={() => setShowPasswordModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Change Password</h3>
              <button className="close-btn" onClick={() => setShowPasswordModal(false)}>
                <FiX />
              </button>
            </div>
            <form onSubmit={handlePasswordChange}>
              <div className="form-group">
                <label>Current Password *</label>
                <input
                  type="password"
                  name="currentPassword"
                  value={passwordData.currentPassword}
                  onChange={handlePasswordInputChange}
                  required
                />
              </div>
              <div className="form-group">
                <label>New Password *</label>
                <input
                  type="password"
                  name="newPassword"
                  value={passwordData.newPassword}
                  onChange={handlePasswordInputChange}
                  required
                  minLength={6}
                  placeholder="Min 6 characters"
                />
              </div>
              <div className="form-group">
                <label>Confirm New Password *</label>
                <input
                  type="password"
                  name="confirmPassword"
                  value={passwordData.confirmPassword}
                  onChange={handlePasswordInputChange}
                  required
                  minLength={6}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowPasswordModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Change Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Global Search */}
      <GlobalSearch isOpen={showSearch} onClose={() => setShowSearch(false)} />
    </div>
  );
};

export default Layout;
