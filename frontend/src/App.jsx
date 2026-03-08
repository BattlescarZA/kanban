import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import { useEffect } from 'react';
import 'react-toastify/dist/ReactToastify.css';

import useAuthStore from './store/useAuthStore';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import BoardView from './pages/BoardView';
import StaffManagement from './pages/StaffManagement';
import Profile from './pages/Profile';
import Analytics from './pages/Analytics';
import Layout from './components/Layout';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const checkSessionValidity = useAuthStore((state) => state.checkSessionValidity);

  // Check session validity on route access
  useEffect(() => {
    if (isAuthenticated) {
      const isValid = checkSessionValidity();
      if (!isValid) {
        window.location.href = '/login';
      }
    }
  }, [isAuthenticated, checkSessionValidity]);

  return isAuthenticated ? children : <Navigate to="/login" />;
};

function App() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const startLogoutTimer = useAuthStore((state) => state.startLogoutTimer);
  const checkSessionValidity = useAuthStore((state) => state.checkSessionValidity);

  // Initialize auto-logout timer on app load if user is authenticated
  useEffect(() => {
    if (isAuthenticated) {
      const isValid = checkSessionValidity();
      if (isValid) {
        startLogoutTimer();
      }
    }
  }, [isAuthenticated, startLogoutTimer, checkSessionValidity]);

  return (
    <Router>
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
      />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="board/:id" element={<BoardView />} />
          <Route path="staff" element={<StaffManagement />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="profile" element={<Profile />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
