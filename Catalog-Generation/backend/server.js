const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');
const { connectDB } = require('./config/db');
const auth = require('./middleware/auth');
const authController = require('./controllers/authController');
const catalogController = require('./controllers/catalogController');
const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS
app.use(cors());

// Body parser middleware
app.use(express.json());

// Serve static presets
app.use('/presets', express.static(path.join(__dirname, '../presets')));

// Serve generated files
app.use('/public', express.static(path.join(__dirname, './public')));

// --- Routes Configuration ---

// Authentication routes
app.post('/api/auth/register', authController.register);
app.post('/api/auth/login', authController.login);
app.get('/api/auth/me', auth, authController.getMe);

// Catalog / Product routes
app.get('/api/products', auth, catalogController.getProducts);
app.get('/api/presets', auth, catalogController.getPresets);
app.post('/api/catalog/generate', auth, catalogController.generateCatalog);
app.get('/api/catalog/history', auth, catalogController.getHistory);
app.put('/api/catalog/:id', auth, catalogController.updateCatalog);
app.delete('/api/catalog/:id', auth, catalogController.deleteCatalog);

// Bootstrap a default Starting Brochure if the folder is empty
const bootstrapPresets = async () => {
  const brochureDir = path.join(__dirname, '../presets/public_brochure');
  try {
    if (!fs.existsSync(brochureDir)) {
      fs.mkdirSync(brochureDir, { recursive: true });
    }
    const files = await fs.promises.readdir(brochureDir);
    const cleanFiles = files.filter(f => !f.startsWith('.'));
    
    if (cleanFiles.length === 0) {
      console.log('Bootstrapping default Starting Brochure...');
      const pdfDoc = await PDFDocument.create();
      const page = pdfDoc.addPage([595, 842]);
      const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      
      // Draw Cover Page
      page.drawRectangle({
        x: 0,
        y: 0,
        width: 595,
        height: 842,
        color: rgb(0.12, 0.16, 0.22) // Premium Dark Blue
      });
      
      page.drawText('PREMIUM SURFACE CATALOG', {
        x: 60,
        y: 480,
        size: 32,
        font: font,
        color: rgb(1, 1, 1)
      });
      page.drawText('Tilesview AI - Virtual Showroom Collection', {
        x: 60,
        y: 430,
        size: 14,
        font: font,
        color: rgb(0.3, 0.6, 1)
      });
      page.drawRectangle({
        x: 60,
        y: 410,
        width: 250,
        height: 3,
        color: rgb(0.3, 0.6, 1)
      });
      
      const pdfBytes = await pdfDoc.save();
      await fs.promises.writeFile(path.join(brochureDir, 'default_brochure.pdf'), pdfBytes);
      console.log('Successfully bootstrapped default starting brochure PDF.');
    }
  } catch (error) {
    console.error('Error bootstrapping default Starting Brochure:', error);
  }
};

// Start Server
const startServer = async () => {
  // Connect to Database (falls back to local JSON if MongoDB is not running)
  await connectDB();
  
  // Bootstrap Starting Brochure files
  await bootstrapPresets();
  
  app.listen(PORT, () => {
    console.log(`Backend server is running on port ${PORT}`);
  });
};

startServer();
