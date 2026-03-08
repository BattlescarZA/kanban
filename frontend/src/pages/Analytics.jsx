import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { FiTrendingUp, FiUsers, FiLayers, FiCheckSquare, FiAlertCircle, FiClock } from 'react-icons/fi';
import { toast } from 'react-toastify';
import { analyticsAPI } from '../services/api';
import useAuthStore from '../store/useAuthStore';
import './Analytics.css';

const Analytics = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is admin
    if (user?.role !== 'admin') {
      toast.error('Access denied. Admin only.');
      navigate('/dashboard');
      return;
    }

    fetchAnalytics();
  }, [user, navigate]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const response = await analyticsAPI.getDashboardAnalytics();
      if (response.data.success) {
        setAnalytics(response.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
      toast.error('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="analytics-page">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="analytics-page">
        <div className="error-container">
          <p>Failed to load analytics data</p>
          <button className="btn btn-primary" onClick={fetchAnalytics}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const { overview, cardsByPriority, cardsByBoard, userActivity, cardsOverTime, mostActiveUsers, activityTrend } = analytics;

  // Colors for charts
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];
  const PRIORITY_COLORS = {
    low: '#00C49F',
    medium: '#FFBB28',
    high: '#FF8042',
    urgent: '#FF0000'
  };

  return (
    <div className="analytics-page">
      <div className="analytics-header">
        <h1><FiTrendingUp /> Analytics Dashboard</h1>
        <p>Comprehensive insights into your workspace performance</p>
      </div>

      {/* Overview Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#e3f2fd' }}>
            <FiLayers style={{ color: '#1976d2' }} />
          </div>
          <div className="stat-content">
            <h3>{overview.totalBoards}</h3>
            <p>Total Boards</p>
            <span className="stat-meta">{overview.activeBoards} active</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#f3e5f5' }}>
            <FiCheckSquare style={{ color: '#7b1fa2' }} />
          </div>
          <div className="stat-content">
            <h3>{overview.totalCards}</h3>
            <p>Total Cards</p>
            <span className="stat-meta">{overview.avgCardsPerBoard} avg per board</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#e8f5e9' }}>
            <FiUsers style={{ color: '#388e3c' }} />
          </div>
          <div className="stat-content">
            <h3>{overview.totalUsers}</h3>
            <p>Active Users</p>
            <span className="stat-meta">Team members</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#fff3e0' }}>
            <FiClock style={{ color: '#f57c00' }} />
          </div>
          <div className="stat-content">
            <h3>{overview.cardsDueThisWeek}</h3>
            <p>Due This Week</p>
            <span className="stat-meta">{overview.overdueCards} overdue</span>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="charts-grid">
        {/* Cards by Priority */}
        <div className="chart-card">
          <h3>Cards by Priority</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={cardsByPriority}
                dataKey="count"
                nameKey="priority"
                cx="50%"
                cy="50%"
                outerRadius={100}
                label={(entry) => `${entry.priority}: ${entry.count}`}
              >
                {cardsByPriority.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={PRIORITY_COLORS[entry.priority] || COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Cards Over Time */}
        <div className="chart-card">
          <h3>Cards Created (Last 30 Days)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={cardsOverTime}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="count" stroke="#8884d8" strokeWidth={2} name="Cards Created" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Top Boards by Card Count */}
        <div className="chart-card">
          <h3>Top Boards by Card Count</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={cardsByBoard.slice(0, 5)}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="boardName" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="count" fill="#82ca9d" name="Cards" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Activity Trend */}
        <div className="chart-card">
          <h3>Activity Trend (Last 7 Days)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={activityTrend}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="count" stroke="#ff7300" strokeWidth={2} name="Activities" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Tables */}
      <div className="tables-grid">
        {/* Most Active Users */}
        <div className="table-card">
          <h3><FiUsers /> Most Active Users</h3>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Email</th>
                  <th>Activities</th>
                </tr>
              </thead>
              <tbody>
                {mostActiveUsers.slice(0, 10).map((user, index) => (
                  <tr key={index}>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td>
                      <span className="badge badge-primary">{user.activityCount}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* User Workload */}
        <div className="table-card">
          <h3><FiCheckSquare /> User Workload</h3>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Assigned Cards</th>
                </tr>
              </thead>
              <tbody>
                {userActivity.slice(0, 10).map((user, index) => (
                  <tr key={index}>
                    <td>{user.name}</td>
                    <td>
                      <span className={`badge badge-${user.role === 'admin' ? 'danger' : user.role === 'manager' ? 'warning' : 'info'}`}>
                        {user.role}
                      </span>
                    </td>
                    <td>
                      <span className="badge badge-success">{user.assignedCards}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
