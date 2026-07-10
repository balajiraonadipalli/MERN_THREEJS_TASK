import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Search, FileText, Download, Edit2, Trash2, 
  ChevronLeft, ChevronRight, Loader2, Sparkles 
} from 'lucide-react';

const CatalogHistory = () => {
  const { authFetch } = useAuth();
  const navigate = useNavigate();

  const [catalogs, setCatalogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  const limit = 5; // Show 5 items per page

  const fetchHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await authFetch(`/api/catalog/history?page=${page}&limit=${limit}`);
      if (!res.ok) throw new Error('Failed to load history list');
      const data = await res.json();
      setCatalogs(data.catalogs || []);
      setTotal(data.total || 0);
      setPages(data.pages || 1);
    } catch (err) {
      console.error('Error fetching catalog history:', err);
      setError('Could not fetch history from database');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [page]);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this catalog? This will delete the database record and the stored PDF file.')) {
      return;
    }

    setDeletingId(id);
    try {
      const res = await authFetch(`/api/catalog/${id}`, {
        method: 'DELETE'
      });
      
      if (!res.ok) throw new Error('Deletion failed');
      
      // Refresh list, adjusting page if necessary
      if (catalogs.length === 1 && page > 1) {
        setPage(prev => prev - 1);
      } else {
        fetchHistory();
      }
    } catch (err) {
      alert(err.message || 'Failed to delete catalog');
    } finally {
      setDeletingId(null);
    }
  };

  const handleEdit = (catalog) => {
    navigate('/generator', { 
      state: { 
        selectedProducts: catalog.products,
        editingCatalog: catalog
      } 
    });
  };

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString(undefined, { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Local filtering for search bar
  const filteredCatalogs = catalogs.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="screen-header">
        <div className="screen-title">
          <h1>Catalog History</h1>
          <p>Review, download, modify, or delete previously generated PDF catalogs</p>
        </div>

        <div className="search-filter-bar" style={{ justifyContent: 'flex-end' }}>
          <div className="search-input-wrapper" style={{ maxWidth: '350px' }}>
            <span className="search-icon-inside">
              <Search size={18} />
            </span>
            <input
              type="text"
              className="search-input"
              placeholder="Search catalog history..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '250px', flexDirection: 'column', gap: '1rem' }}>
          <Loader2 className="spinner" size={40} style={{ animation: 'spin 1s infinite linear' }} />
          <span style={{ color: 'var(--text-secondary)' }}>Loading catalog archives...</span>
        </div>
      ) : error ? (
        <div className="empty-state">
          <div className="empty-state-icon">⚠️</div>
          <h3>Failed to Load History</h3>
          <p>{error}</p>
          <button className="row-action-btn" onClick={fetchHistory} style={{ marginTop: '1rem' }}>
            Retry fetch
          </button>
        </div>
      ) : catalogs.length === 0 ? (
        <div className="empty-state">
          <FileText className="empty-state-icon" />
          <h3>No Catalog History</h3>
          <p>You haven't compiled any catalogs yet. Go to Product Listing and make your first one!</p>
          <button className="generate-btn empty-state-btn" onClick={() => navigate('/')}>
            <Sparkles size={16} />
            <span>Select Products</span>
          </button>
        </div>
      ) : (
        <>
          <div className="history-table-container">
            <table className="history-table">
              <thead>
                <tr>
                  <th>Catalog Name</th>
                  <th>Created Date</th>
                  <th>Presets Used</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCatalogs.map((catalog) => {
                  const id = catalog._id || catalog.id;
                  const isDeleting = deletingId === id;
                  const presetsCount = Object.values(catalog.presets || {}).filter(Boolean).length;
                  
                  return (
                    <tr key={id}>
                      <td>
                        <div className="catalog-info-cell">
                          <a 
                            href={catalog.pdfUrl} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="pdf-icon-placeholder"
                            title="Click to preview PDF in new tab"
                          >
                            <FileText size={24} />
                          </a>
                          <div className="catalog-meta-info">
                            <span className="catalog-name-text">{catalog.name}</span>
                            <span className="catalog-products-count">
                              {catalog.products?.length || 0} Products Selected
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="date-text">{formatDate(catalog.createdAt)}</span>
                      </td>
                      <td>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                          {presetsCount} / 4 templates active
                        </span>
                      </td>
                      <td>
                        <div className="action-cell">
                          <a 
                            href={catalog.pdfUrl}
                            download={`${catalog.name.replace(/\s+/g, '_')}.pdf`}
                            className="row-action-btn"
                            title="Download PDF"
                          >
                            <Download size={14} /> Download
                          </a>
                          <button
                            className="row-action-btn"
                            onClick={() => handleEdit(catalog)}
                            disabled={isDeleting}
                            title="Edit & Regenerate Layout"
                          >
                            <Edit2 size={14} /> Edit
                          </button>
                          <button
                            className="row-action-btn delete"
                            onClick={() => handleDelete(id)}
                            disabled={isDeleting}
                            title="Delete Catalog"
                          >
                            <Trash2 size={14} /> {isDeleting ? 'Deleting...' : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pages > 1 && (
            <div className="pagination">
              <button 
                className="page-btn" 
                onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                disabled={page === 1}
              >
                <ChevronLeft size={16} />
              </button>
              <span className="page-info">
                Page {page} of {pages}
              </span>
              <button 
                className="page-btn" 
                onClick={() => setPage(prev => Math.min(prev + 1, pages))}
                disabled={page === pages}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default CatalogHistory;
