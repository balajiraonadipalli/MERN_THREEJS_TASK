import React from 'react';
import { Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import ProductListing from './pages/ProductListing';
import CatalogGenerator from './pages/CatalogGenerator';
import CatalogHistory from './pages/CatalogHistory';
import { Sparkles, History, LogOut, Grid, Loader2 } from 'lucide-react';

// Protected Route wrapper component
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', flexDirection: 'column', gap: '1rem', backgroundColor: 'var(--bg-primary)' }}>
        <Loader2 className="spinner" size={48} style={{ animation: 'spin 1s infinite linear' }} />
        <span style={{ color: 'var(--text-secondary)' }}>Verifying credentials session...</span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
};

function App() {
  const { user, logout, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', flexDirection: 'column', gap: '1rem', backgroundColor: 'var(--bg-primary)' }}>
        <Loader2 className="spinner" size={48} style={{ animation: 'spin 1s infinite linear' }} />
        <span style={{ color: 'var(--text-secondary)' }}>Loading Workspace...</span>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Show header navigation bar only if logged in */}
      {user && (
        <nav className="navbar">
          <div className="nav-brand">
            <Sparkles className="nav-logo-icon" size={24} />
            <span>Tilesview AI Studio</span>
          </div>

          <div className="nav-links">
            <Link 
              to="/" 
              className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}
            >
              <Grid size={18} />
              <span>Products</span>
            </Link>
            <Link 
              to="/history" 
              className={`nav-link ${location.pathname === '/history' ? 'active' : ''}`}
            >
              <History size={18} />
              <span>History</span>
            </Link>
          </div>

          <div className="nav-user">
            <span className="user-tag">{user.username}</span>
            <button className="logout-btn" onClick={logout}>
              <LogOut size={16} />
              <span>Logout</span>
            </button>
          </div>
        </nav>
      )}

      <main className="main-content">
        <Routes>
          {/* Auth Route */}
          <Route 
            path="/login" 
            element={!user ? <Login /> : <Navigate to="/" replace />} 
          />

          {/* Protected Main Routes */}
          <Route 
            path="/" 
            element={
              <ProtectedRoute>
                <ProductListing />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/generator" 
            element={
              <ProtectedRoute>
                <CatalogGenerator />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/history" 
            element={
              <ProtectedRoute>
                <CatalogHistory />
              </ProtectedRoute>
            } 
          />

          {/* Fallback routing */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
