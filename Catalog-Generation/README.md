# Tilesview AI Catalog Studio (React + Node.js Module)

Tilesview AI Catalog Studio is a complete web application built using **React** (Frontend) and **Node.js + Express** (Backend) with **MongoDB / JSON-Fallback** (Database). It allows users to dynamically generate, preview, and manage customized product catalogs in PDF format, similar to Canva.

---

## Technical Features

1. **Authentication**: JWT token-based login and registration flow with session state.
2. **Product Catalog Pipeline**:
   - **Cover Sheets**: Selected starting brochure preset templates.
   - **TOC Index page**: Table of Contents dynamically listing products, their category metadata, and calculated final page numbers.
   - **Product Sheets**: Standardized templates displaying high-resolution images fetched from the Tilesview CDN, automatically handling WebP format conversions to PNG using `sharp`, with layout metadata.
   - **Separators**: Dynamic separator sheets inserted on category shifts.
   - **Back cover**: Selected ending brochure preset templates.
3. **Product Selection & Reordering**: Multi-category selection with SKU/name search and live category filters, plus dynamic product page reordering utilizing HTML5 drag-and-drop.
4. **History & Management**: Interactive catalog listing table featuring pagination, catalog edits (preserving record ID while removing old disk-space PDFs), and deletes.
5. **No-Setup Database Fallback**: If MongoDB connection fails or is not available, the backend automatically transitions to a localized file-based database (`db_fallback.json`), enabling out-of-the-box performance without manual database installs.
6. **Brochure Bootstrapping**: If the brochure presets directory (`presets/public_brochure`) is empty, the backend automatically generates a beautiful cover-page PDF template (`default_brochure.pdf`) using `pdf-lib` on startup.

---

## Directory Structure

```
Catalog-Generation/
├── backend/
│   ├── config/
│   │   └── db.js                 # DB connection and fallback management
│   ├── controllers/
│   │   ├── authController.js     # Signup, login, session verify
│   │   └── catalogController.js  # Inventory fetch, history, CRUD triggers
│   ├── middleware/
│   │   └── auth.js               # JWT security wrapper
│   ├── models/
│   │   ├── User.js               # Mongoose schema for User
│   │   └── Catalog.js            # Mongoose schema for Catalog
│   ├── public/
│   │   └── generated/            # Folder storing generated catalogs PDFs
│   ├── services/
│   │   └── dbService.js          # Adapter forwarding queries to Mongo/JSON-file
│   ├── utils/
│   │   └── pdfGenerator.js       # Core PDF-builder leveraging pdf-lib and sharp
│   ├── package.json
│   └── server.js                 # API routes, middlewares, cover-sheet bootstrapping
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   │   └── AuthContext.jsx   # Auth state context and authFetch client helper
│   │   ├── pages/
│   │   │   ├── Login.jsx         # Access portal
│   │   │   ├── ProductListing.jsx# Screen 1: Inventory grid & select bar
│   │   │   ├── CatalogGenerator.jsx# Screen 2: Template config & drag reorder list
│   │   │   └── CatalogHistory.jsx# Screen 3: Archive table & download/delete
│   │   ├── App.jsx               # Router & secure layout wrapper
│   │   ├── main.jsx              # DOM mounting
│   │   └── index.css             # Premium custom Vanilla CSS dashboard styles
│   ├── index.html
│   ├── vite.config.js            # Proxies port 3000 to port 5000 API
│   └── package.json
├── presets/                      # Source folder for PDF/WebP brochure presets
└── productData.json              # Source tile inventory database
```

---

## Setup & Running Instructions

### 1. Start the Backend Server

1. Open a terminal and navigate to the backend folder:
   ```bash
   cd Catalog-Generation/backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up the environment variables:
   Create a `.env` file in `Catalog-Generation/backend/` and insert:
   ```env
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/catalog-db
   JWT_SECRET=tilesview_secret_key_987654321
   ```
   *(Note: If you do not have MongoDB running, the app will gracefully log a warning and fall back to local JSON file operations automatically. No `.env` config is strictly required).*
4. Start the server:
   - Development mode (runs nodemon):
     ```bash
     npm run dev
     ```
   - Standard mode:
     ```bash
     npm start
     ```
   *Verify console prints: `MongoDB connected successfully.` (or `MongoDB connection failed. Switching to Local JSON File Fallback DB.`) and `Backend server is running on port 5000`.*

### 2. Start the Frontend Dev Server

1. Open another terminal and navigate to the frontend folder:
   ```bash
   cd Catalog-Generation/frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Launch the Vite dev server:
   ```bash
   npm run dev
   ```
4. Access the web interface in your browser:
   [http://localhost:3000](http://localhost:3000)

---

## Evaluation Checklist Workflow

1. **Sign Up / Log In**: Open the browser, select the "Register" option, fill in a username and password, and submit.
2. **Product Grid (Screen 1)**: Filter by categories in the top-right dropdown, or search by name. Click on tile cards to select them. A floating panel will count selections. Click "Generate Catalog".
3. **Presets & Reordering (Screen 2)**:
   - **Left Panel**: Click cover, index, back-cover, and divider template options to check categories.
   - **Right Panel**: Drag product rows vertically by their grip handle to reorder the compile sequences.
   - **Control Panel**: Supply a name for the collection, and click "Generate PDF". The loading screen will display progressive steps. Once finished, check the right pane inline PDF reader showing the dynamic pages.
4. **History (Screen 3)**: Click the "History" tab in the navbar. Click any row item to edit selection, download the file, or delete it from the system.
