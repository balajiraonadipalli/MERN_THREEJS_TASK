import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Search, Grid, Check, ArrowRight, Loader2, Sparkles } from 'lucide-react';

const ProductListing = () => {
  const { authFetch } = useAuth();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Fetch products and category list
  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      setError('');
      try {
        const queryParams = new URLSearchParams();
        if (search) queryParams.append('search', search);
        if (category) queryParams.append('category', category);

        const res = await authFetch(`/api/products?${queryParams.toString()}`);
        if (!res.ok) {
          throw new Error('Failed to load products');
        }
        const data = await res.json();
        setProducts(data.products || []);
        // Only set categories once at start so filters don't shrink
        if (categories.length === 0 && data.categories) {
          setCategories(data.categories);
        }
      } catch (err) {
        console.error('Fetch products error:', err);
        setError('Failed to load products. Make sure the backend server is running.');
      } finally {
        setLoading(false);
      }
    };

    // Debounce search slightly
    const timer = setTimeout(() => {
      fetchProducts();
    }, 300);

    return () => clearTimeout(timer);
  }, [search, category]);

  const handleToggleSelect = (product) => {
    setSelectedProducts((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      if (exists) {
        return prev.filter((p) => p.id !== product.id);
      } else {
        return [...prev, product];
      }
    });
  };

  const handleGenerateClick = () => {
    if (selectedProducts.length === 0) return;
    navigate('/generator', { state: { selectedProducts } });
  };

  return (
    <div style={{ position: 'relative' }}>
      <div className="screen-header">
        <div className="screen-title">
          <h1>Product Listing</h1>
          <p>Search and select products to compile into your PDF catalog</p>
        </div>

        <div className="search-filter-bar">
          <div className="search-input-wrapper">
            <span className="search-icon-inside">
              <Search size={18} />
            </span>
            <input
              type="text"
              className="search-input"
              placeholder="Search products by name or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="category-select"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((cat, idx) => (
              <option key={idx} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '300px', flexDirection: 'column', gap: '1rem' }}>
          <Loader2 className="spinner" size={40} style={{ animation: 'spin 1s infinite linear' }} />
          <span style={{ color: 'var(--text-secondary)' }}>Loading catalog inventory...</span>
        </div>
      ) : error ? (
        <div className="empty-state">
          <div className="empty-state-icon">⚠️</div>
          <h3>Could Not Connect</h3>
          <p>{error}</p>
          <button className="row-action-btn" onClick={() => window.location.reload()} style={{ marginTop: '1rem' }}>
            Retry Loading
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="empty-state">
          <Grid className="empty-state-icon" />
          <h3>No Products Found</h3>
          <p>Try refining your search queries or selected category filter.</p>
        </div>
      ) : (
        <div className="product-grid">
          {products.map((product) => {
            const isSelected = selectedProducts.some((p) => p.id === product.id);
            const imageUrl = `https://cdn.tilesview.ai/assets/${product.images[0] || product.full_path}`;
            const sizeStr = product.category && product.category[0] ? product.category[0].name : '';
            
            return (
              <div
                key={product.id}
                className={`product-card ${isSelected ? 'selected' : ''}`}
                onClick={() => handleToggleSelect(product)}
              >
                <div className="card-img-container">
                  <div className="select-indicator">
                    {isSelected && <Check size={14} strokeWidth={3} />}
                  </div>
                  <img
                    src={imageUrl}
                    alt={product.name}
                    className="product-thumb"
                    loading="lazy"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = 'https://via.placeholder.com/300x300?text=Product+Image';
                    }}
                  />
                </div>
                <div className="product-info">
                  <div className="product-name" title={product.name}>
                    {product.name}
                  </div>
                  <div className="product-meta" style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>SKU: {product.sku || 'N/A'}</span>
                    <span style={{ color: 'var(--accent-color)', fontWeight: '600' }}>{sizeStr}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedProducts.length > 0 && (
        <div className="selection-bar">
          <div className="selection-text">
            <span>Selected Items:</span>
            <span className="selection-count">{selectedProducts.length}</span>
          </div>
          <button className="generate-btn" onClick={handleGenerateClick}>
            <Sparkles size={16} />
            <span>Generate Catalog</span>
            <ArrowRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
};

export default ProductListing;
