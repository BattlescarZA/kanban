import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import useAuthStore from '../store/useAuthStore';
import axios from 'axios';
import './Auth.css';

const Login = () => {
  const navigate = useNavigate();
  const { login, loading } = useAuthStore();
  const [backendStatus, setBackendStatus] = useState(false);
  
  const [formData, setFormData] = useState({
    companyName: '',
    email: '',
    password: ''
  });

  // Check backend connectivity
  useEffect(() => {
    const checkBackend = async () => {
      try {
        await axios.get('http://localhost:14888/health', { timeout: 3000 });
        setBackendStatus(true);
      } catch (error) {
        setBackendStatus(false);
      }
    };

    checkBackend();
    const interval = setInterval(checkBackend, 10000); // Check every 10 seconds
    return () => clearInterval(interval);
  }, []);

  // Generate asteroids
  useEffect(() => {
    const container = document.querySelector('.space-background');
    if (!container) return;

    // Create asteroids
    for (let i = 0; i < 20; i++) {
      const asteroid = document.createElement('div');
      asteroid.className = 'asteroid';
      asteroid.style.width = `${Math.random() * 4 + 2}px`;
      asteroid.style.height = asteroid.style.width;
      asteroid.style.left = `${Math.random() * 100}%`;
      asteroid.style.top = `${Math.random() * 100}%`;
      asteroid.style.animationDuration = `${Math.random() * 20 + 15}s`;
      asteroid.style.animationDelay = `${Math.random() * 5}s`;
      container.appendChild(asteroid);
    }

    return () => {
      const asteroids = container.querySelectorAll('.asteroid');
      asteroids.forEach(a => a.remove());
    };
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const result = await login(formData);
    
    if (result.success) {
      toast.success('Login successful!');
      navigate('/');
    } else {
      toast.error(result.error || 'Login failed');
    }
  };

  return (
    <div className="auth-container">
      <div className="space-background">
        <div className={`moon ${backendStatus ? 'moon-green' : 'moon-red'}`}></div>
      </div>
      <div className="auth-card">
        <div className="auth-header">
          <h1>🌌 Quanta Kanban</h1>
          <p>Sign in to your account</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="input-group">
            <label htmlFor="companyName">Company Name</label>
            <input
              type="text"
              id="companyName"
              name="companyName"
              value={formData.companyName}
              onChange={handleChange}
              required
              placeholder="Enter your company name"
            />
          </div>

          <div className="input-group">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              placeholder="Enter your email"
            />
          </div>

          <div className="input-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              placeholder="Enter your password"
            />
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
