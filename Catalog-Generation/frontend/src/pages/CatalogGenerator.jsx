import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  FolderOpen, FileText, ArrowLeft, Save, 
  Sparkles, GripVertical, Trash2, HelpCircle, Check, Loader2, Download 
} from 'lucide-react';

const CatalogGenerator = () => {
  const { authFetch } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Selected products passed from ProductListing or CatalogHistory (Edit)
  const initialProducts = location.state?.selectedProducts || [];
  const editingCatalog = location.state?.editingCatalog || null;

  const [selectedProducts, setSelectedProducts] = useState(initialProducts);
  const [catalogName, setCatalogName] = useState(editingCatalog ? editingCatalog.name : '');
  const [presets, setPresets] = useState({
    startingBrochure: [],
    endingBrochure: [],
    indexPage: [],
    collectionSeparator: []
  });

  const [selectedPresets, setSelectedPresets] = useState({
    startingBrochure: editingCatalog?.presets?.startingBrochure || '',
    endingBrochure: editingCatalog?.presets?.endingBrochure || '',
    indexPage: editingCatalog?.presets?.indexPage || '',
    collectionSeparator: editingCatalog?.presets?.collectionSeparator || ''
  });

  const [loadingPresets, setLoadingPresets] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState('');
  const [pdfUrl, setPdfUrl] = useState(editingCatalog ? editingCatalog.pdfUrl : '');
  const [error, setError] = useState('');
  const [draggedIndex, setDraggedIndex] = useState(null);

  // Load presets directories on start
  useEffect(() => {
    const fetchPresets = async () => {
      try {
        const res = await authFetch('/api/presets');
        if (!res.ok) throw new Error('Failed to load templates presets');
        const data = await res.json();
        setPresets(data);
        
        // Auto-select first available brochure/index if not editing
        if (!editingCatalog) {
          setSelectedPresets({
            startingBrochure: data.startingBrochure[0] || '',
            endingBrochure: data.endingBrochure[0] || '',
            indexPage: data.indexPage[0] || '',
            collectionSeparator: data.collectionSeparator[0] || ''
          });
        }
      } catch (err) {
        console.error('Error fetching presets:', err);
        setError('Error loading presets templates');
      } finally {
        setLoadingPresets(false);
      }
    };

    if (initialProducts.length === 0 && !editingCatalog) {
      // Redirect back if no products selected
      navigate('/');
      return;
    }

    fetchPresets();
  }, []);

  // Loading animation text rotations
  useEffect(() => {
    if (!generating) return;

    const steps = [
      'Establishing connection to server...',
      'Downloading product textures from CDN...',
      'Converting WebP assets to PNG high-resolution buffers...',
      'Compiling starting cover brochure...',
      'Rendering dynamic Product Index page...',
      'Assembling individual Product sheets...',
      'Inserting Collection Separators...',
      'Injecting metadata values (SKU, Finish, Size)...',
      'Merging ending brochure and finalizing PDF stream...',
      'Saving PDF file and saving details to database...'
    ];

    let current = 0;
    setGenerationStep(steps[0]);

    const interval = setInterval(() => {
      current = (current + 1) % steps.length;
      setGenerationStep(steps[current]);
    }, 2500);

    return () => clearInterval(interval);
  }, [generating]);

  // Drag and Drop handlers
  const handleDragStart = (e, index) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const reordered = [...selectedProducts];
    const draggedItem = reordered[draggedIndex];
    reordered.splice(draggedIndex, 1);
    reordered.splice(index, 0, draggedItem);

    setDraggedIndex(index);
    setSelectedProducts(reordered);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const handleRemoveProduct = (productId) => {
    setSelectedProducts(prev => prev.filter(p => p.id !== productId));
  };

  const handlePresetSelect = (category, presetPath) => {
    setSelectedPresets(prev => ({
      ...prev,
      [category]: prev[category] === presetPath ? '' : presetPath // Toggle selection
    }));
  };

  const handleGeneratePDF = async () => {
    if (!catalogName.trim()) {
      setError('Please enter a catalog name');
      return;
    }
    if (selectedProducts.length === 0) {
      setError('Select at least one product to generate catalog');
      return;
    }

    setError('');
    setGenerating(true);

    try {
      const payload = {
        name: catalogName,
        products: selectedProducts,
        presets: selectedPresets
      };

      let res;
      if (editingCatalog) {
        // Update operation
        res = await authFetch(`/api/catalog/${editingCatalog._id || editingCatalog.id}`, {
          method: 'PUT',
          body: payload
        });
      } else {
        // Create operation
        res = await authFetch('/api/catalog/generate', {
          method: 'POST',
          body: payload
        });
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.msg || 'Generation pipeline failed');
      }

      setPdfUrl(data.pdfUrl);
    } catch (err) {
      console.error('PDF creation error:', err);
      setError(err.message || 'PDF Generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const getPresetFilename = (pathStr) => {
    if (!pathStr) return '';
    const parts = pathStr.split('/');
    return parts[parts.length - 1];
  };

  return (
    <div style={{ position: 'relative' }}>
      {generating && (
        <div className="loader-overlay">
          <Loader2 className="spinner" size={60} style={{ animation: 'spin 1s infinite linear' }} />
          <div>
            <div className="loader-text">Compiling Catalog PDF</div>
            <div className="loader-subtext">{generationStep}</div>
          </div>
        </div>
      )}

      <div className="screen-header" style={{ marginBottom: '1.5rem' }}>
        <div className="screen-title">
          <button 
            onClick={() => navigate(editingCatalog ? '/history' : '/')}
            className="row-action-btn"
            style={{ marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
          >
            <ArrowLeft size={14} /> Back
          </button>
          <h1>{editingCatalog ? 'Edit Catalog' : 'Catalog Generator'}</h1>
          <p>{editingCatalog ? 'Modify products selection and presets' : 'Configure presets, adjust ordering, and compile catalog'}</p>
        </div>
      </div>

      {error && (
        <div className="error-message">
          <span>⚠️ {error}</span>
        </div>
      )}

      <div className="generator-controls">
        <div className="name-input-group">
          <label className="form-label" style={{ margin: 0, whiteSpace: 'nowrap' }}>Catalog Name:</label>
          <input
            type="text"
            className="name-input"
            placeholder="e.g. Autumn Tile Collection 2026"
            value={catalogName}
            onChange={(e) => setCatalogName(e.target.value)}
          />
        </div>

        <div className="action-buttons">
          <button 
            className="action-btn-primary" 
            onClick={handleGeneratePDF}
            disabled={!catalogName.trim() || selectedProducts.length === 0}
          >
            <Sparkles size={18} />
            <span>{editingCatalog ? 'Save & Regenerate' : 'Generate PDF'}</span>
          </button>
        </div>
      </div>

      <div className="generator-layout" style={{ marginTop: '1.5rem' }}>
        {/* Left Panel: Presets */}
        <div className="presets-panel">
          <h3 className="panel-title">
            <FolderOpen size={18} />
            Templates & Presets
          </h3>

          {loadingPresets ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
              <Loader2 size={24} className="spinner" style={{ animation: 'spin 1s infinite linear' }} />
            </div>
          ) : (
            <>
              {/* Category: Starting Brochure */}
              <div>
                <h4 className="preset-category-title">Starting Cover</h4>
                <div className="preset-grid">
                  {presets.startingBrochure.map((pathStr, i) => {
                    const isSelected = selectedPresets.startingBrochure === pathStr;
                    return (
                      <div
                        key={i}
                        className={`preset-card ${isSelected ? 'selected' : ''}`}
                        onClick={() => handlePresetSelect('startingBrochure', pathStr)}
                      >
                        <div className="preset-thumbnail-container">
                          {pathStr.endsWith('.pdf') ? (
                            <div className="preset-pdf-placeholder">
                              <FileText size={32} />
                              <span>PDF FILE</span>
                            </div>
                          ) : (
                            <img src={`/presets/${pathStr}`} alt="preset thumbnail" className="preset-img" />
                          )}
                        </div>
                        <div className="preset-name" title={getPresetFilename(pathStr)}>
                          {getPresetFilename(pathStr)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Category: Index Pages */}
              <div>
                <h4 className="preset-category-title">Index Designs</h4>
                <div className="preset-grid">
                  {presets.indexPage.map((pathStr, i) => {
                    const isSelected = selectedPresets.indexPage === pathStr;
                    return (
                      <div
                        key={i}
                        className={`preset-card ${isSelected ? 'selected' : ''}`}
                        onClick={() => handlePresetSelect('indexPage', pathStr)}
                      >
                        <div className="preset-thumbnail-container">
                          <img src={`/presets/${pathStr}`} alt="preset thumbnail" className="preset-img" />
                        </div>
                        <div className="preset-name" title={getPresetFilename(pathStr)}>
                          {getPresetFilename(pathStr)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Category: Collection Separators */}
              <div>
                <h4 className="preset-category-title">Dividers</h4>
                <div className="preset-grid">
                  {presets.collectionSeparator.map((pathStr, i) => {
                    const isSelected = selectedPresets.collectionSeparator === pathStr;
                    return (
                      <div
                        key={i}
                        className={`preset-card ${isSelected ? 'selected' : ''}`}
                        onClick={() => handlePresetSelect('collectionSeparator', pathStr)}
                      >
                        <div className="preset-thumbnail-container">
                          <img src={`/presets/${pathStr}`} alt="preset thumbnail" className="preset-img" />
                        </div>
                        <div className="preset-name" title={getPresetFilename(pathStr)}>
                          {getPresetFilename(pathStr)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Category: Ending Brochure */}
              <div>
                <h4 className="preset-category-title">Ending Back cover</h4>
                <div className="preset-grid">
                  {presets.endingBrochure.map((pathStr, i) => {
                    const isSelected = selectedPresets.endingBrochure === pathStr;
                    return (
                      <div
                        key={i}
                        className={`preset-card ${isSelected ? 'selected' : ''}`}
                        onClick={() => handlePresetSelect('endingBrochure', pathStr)}
                      >
                        <div className="preset-thumbnail-container">
                          <img src={`/presets/${pathStr}`} alt="preset thumbnail" className="preset-img" />
                        </div>
                        <div className="preset-name" title={getPresetFilename(pathStr)}>
                          {getPresetFilename(pathStr)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Right Area: Products ordering and PDF Live Preview */}
        <div className="workspace-panel">
          <div className="workspace-grid">
            {/* Products Reorder List */}
            <div className="products-list-container">
              <h3 className="panel-title">
                <GripVertical size={18} />
                Selected Products ({selectedProducts.length})
                <span style={{ fontSize: '0.75rem', fontWeight: 'normal', color: 'var(--text-secondary)', marginLeft: 'auto' }}>
                  Drag items to reorder
                </span>
              </h3>

              {selectedProducts.length === 0 ? (
                <div className="empty-state" style={{ padding: '2rem 1rem', borderStyle: 'dashed' }}>
                  <HelpCircle size={24} />
                  <span>No products selected</span>
                </div>
              ) : (
                <div className="draggable-list">
                  {selectedProducts.map((product, index) => {
                    const imageUrl = `https://cdn.tilesview.ai/assets/${product.images[0] || product.full_path}`;
                    const isDragging = index === draggedIndex;
                    
                    return (
                      <div
                        key={product.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, index)}
                        onDragOver={(e) => handleDragOver(e, index)}
                        onDragEnd={handleDragEnd}
                        className={`draggable-item ${isDragging ? 'dragging' : ''}`}
                      >
                        <span className="drag-handle">
                          <GripVertical size={16} />
                        </span>
                        <div className="item-thumb-container">
                          <img src={imageUrl} alt={product.name} className="item-thumb" />
                        </div>
                        <div className="item-info">
                          <div className="item-title">{product.name}</div>
                          <div className="item-desc">
                            SKU: {product.sku || 'N/A'} | {product.category?.[0]?.name || ''}
                          </div>
                        </div>
                        <button 
                          className="remove-item-btn"
                          onClick={() => handleRemoveProduct(product.id)}
                          title="Remove Product"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Live PDF Viewer Container */}
            <div className="preview-container">
              <h3 className="panel-title">
                <FileText size={18} />
                PDF Live Preview
                {pdfUrl && (
                  <a 
                    href={pdfUrl} 
                    download={`${catalogName.replace(/\s+/g, '_')}.pdf`}
                    className="row-action-btn"
                    style={{ marginLeft: 'auto', padding: '0.25rem 0.5rem', display: 'flex', gap: '0.25rem', alignItems: 'center' }}
                  >
                    <Download size={14} /> Download
                  </a>
                )}
              </h3>

              <div className="preview-content">
                {pdfUrl ? (
                  <iframe 
                    src={pdfUrl} 
                    className="pdf-viewer-frame"
                    title="Catalog PDF Preview"
                  />
                ) : (
                  <div className="preview-placeholder">
                    <FileText className="preview-placeholder-icon" size={48} />
                    <div>
                      <h4 style={{ color: 'var(--text-primary)', marginBottom: '0.25rem' }}>No PDF Generated Yet</h4>
                      <p style={{ fontSize: '0.85rem' }}>Fill in the catalog name, adjust your layout, and press "Generate PDF" above.</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CatalogGenerator;
