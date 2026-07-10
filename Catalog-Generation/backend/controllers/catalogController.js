const fs = require('fs');
const path = require('path');
const dbService = require('../services/dbService');
const { generateCatalogPDF } = require('../utils/pdfGenerator');

// Paths
const presetsDir = path.join(__dirname, '../../presets');
const productDataPath = path.join(__dirname, '../../productData.json');
const publicDir = path.join(__dirname, '../public');
const generatedDir = path.join(publicDir, 'generated');

// Ensure directories exist
if (!fs.existsSync(generatedDir)) {
  fs.mkdirSync(generatedDir, { recursive: true });
}

// 1. Get Products (with Search & Category Filters)
exports.getProducts = async (req, res) => {
  try {
    if (!fs.existsSync(productDataPath)) {
      return res.status(404).json({ msg: 'Product data file not found' });
    }

    const fileContent = fs.readFileSync(productDataPath, 'utf8');
    const products = JSON.parse(fileContent);

    // Search and filter
    const search = req.query.search ? req.query.search.toLowerCase() : '';
    const category = req.query.category ? req.query.category.toLowerCase() : '';

    let filtered = products;

    if (search) {
      filtered = filtered.filter(p => p.name.toLowerCase().includes(search) || p.sku.toLowerCase().includes(search));
    }

    if (category) {
      filtered = filtered.filter(p => 
        p.category && p.category.some(c => c.name.toLowerCase().includes(category))
      );
    }

    // Extract all unique categories to populate filter dropdown on the frontend
    const categoriesSet = new Set();
    products.forEach(p => {
      if (p.category) {
        p.category.forEach(c => {
          if (c.name) categoriesSet.add(c.name);
        });
      }
    });

    res.json({
      products: filtered,
      categories: Array.from(categoriesSet)
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ msg: 'Error loading products data' });
  }
};

// 2. Get Presets dynamically from presets subdirectories
exports.getPresets = async (req, res) => {
  try {
    const categories = {
      startingBrochure: 'public_brochure',
      endingBrochure: 'public_dynamic',
      indexPage: 'public_index',
      collectionSeparator: 'public_divider'
    };

    const result = {
      startingBrochure: [],
      endingBrochure: [],
      indexPage: [],
      collectionSeparator: []
    };

    for (const [key, folderName] of Object.entries(categories)) {
      const folderPath = path.join(presetsDir, folderName);
      if (fs.existsSync(folderPath)) {
        const files = await fs.promises.readdir(folderPath);
        
        // Filter out system files like .DS_Store or desktop.ini
        const cleanFiles = files.filter(file => {
          const ext = path.extname(file).toLowerCase();
          return ['.png', '.jpg', '.jpeg', '.webp', '.pdf'].includes(ext);
        });

        result[key] = cleanFiles.map(file => `${folderName}/${file}`);
      }
    }

    res.json(result);
  } catch (error) {
    console.error('Error scanning presets:', error);
    res.status(500).json({ msg: 'Error loading presets' });
  }
};

// 3. Generate Catalog
exports.generateCatalog = async (req, res) => {
  const { name, products, presets } = req.body;
  const userId = req.user.id;

  if (!name || !products || products.length === 0) {
    return res.status(400).json({ msg: 'Please provide a catalog name and select at least one product.' });
  }

  try {
    const timestamp = Date.now();
    const pdfFilename = `catalog_${userId}_${timestamp}.pdf`;
    const pdfPath = path.join(generatedDir, pdfFilename);
    const pdfUrl = `/public/generated/${pdfFilename}`;

    // Perform PDF creation
    await generateCatalogPDF(name, products, presets, pdfPath);

    // Save to Database
    const catalog = await dbService.createCatalog({
      name,
      user: userId,
      products,
      presets,
      pdfUrl,
      pdfPath
    });

    res.status(201).json(catalog);
  } catch (error) {
    console.error('PDF Generation pipeline error:', error);
    res.status(500).json({ msg: 'PDF generation failed: ' + error.message });
  }
};

// 4. Get History (with pagination)
exports.getHistory = async (req, res) => {
  const userId = req.user.id;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 5;

  try {
    const allCatalogs = await dbService.findCatalogsByUser(userId);
    
    // Manual pagination
    const total = allCatalogs.length;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    
    const paginatedCatalogs = allCatalogs.slice(startIndex, endIndex);

    res.json({
      catalogs: paginatedCatalogs,
      total,
      page,
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('Error fetching catalog history:', error);
    res.status(500).json({ msg: 'Error fetching catalog history' });
  }
};

// 5. Update Catalog (Edit & Regenerate)
exports.updateCatalog = async (req, res) => {
  const { id } = req.params;
  const { name, products, presets } = req.body;
  const userId = req.user.id;

  if (!name || !products || products.length === 0) {
    return res.status(400).json({ msg: 'Please provide a catalog name and select at least one product.' });
  }

  try {
    // Check if catalog exists
    const catalog = await dbService.findCatalogById(id);
    if (!catalog) {
      return res.status(404).json({ msg: 'Catalog not found' });
    }

    // Check ownership
    // MongoDB id is an object or string, fallback has string 'user'. Normalize both:
    const catalogUserId = catalog.user.toString();
    if (catalogUserId !== userId.toString()) {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    // Delete old PDF file if it exists
    if (catalog.pdfPath && fs.existsSync(catalog.pdfPath)) {
      try {
        fs.unlinkSync(catalog.pdfPath);
      } catch (err) {
        console.error(`Failed to delete old PDF at ${catalog.pdfPath}`, err.message);
      }
    }

    // Generate new PDF filename
    const timestamp = Date.now();
    const pdfFilename = `catalog_${userId}_${timestamp}.pdf`;
    const pdfPath = path.join(generatedDir, pdfFilename);
    const pdfUrl = `/public/generated/${pdfFilename}`;

    // Perform new PDF creation
    await generateCatalogPDF(name, products, presets, pdfPath);

    // Update catalog database entry
    const updatedCatalog = await dbService.updateCatalog(id, userId, {
      name,
      products,
      presets,
      pdfUrl,
      pdfPath
    });

    res.json(updatedCatalog);
  } catch (error) {
    console.error('Error updating catalog:', error);
    res.status(500).json({ msg: 'Catalog update failed: ' + error.message });
  }
};

// 6. Delete Catalog
exports.deleteCatalog = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  try {
    const catalog = await dbService.findCatalogById(id);
    if (!catalog) {
      return res.status(404).json({ msg: 'Catalog not found' });
    }

    const catalogUserId = catalog.user.toString();
    if (catalogUserId !== userId.toString()) {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    // Delete PDF file from disk
    if (catalog.pdfPath && fs.existsSync(catalog.pdfPath)) {
      try {
        fs.unlinkSync(catalog.pdfPath);
      } catch (err) {
        console.error(`Failed to delete PDF file at ${catalog.pdfPath}:`, err.message);
      }
    }

    // Delete database record
    await dbService.deleteCatalog(id, userId);

    res.json({ msg: 'Catalog and PDF deleted successfully' });
  } catch (error) {
    console.error('Error deleting catalog:', error);
    res.status(500).json({ msg: 'Catalog deletion failed' });
  }
};
