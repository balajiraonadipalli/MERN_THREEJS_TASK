# Practical Task: React + Node.js Catalog PDF Generation Module

## Objective

Build a web application using **React.js** (Frontend) and **Node.js** (Backend) that allows users to generate product catalogs in PDF format using predefined templates, similar to the workflow of Canva.

The application should allow users to select products, choose PDF presets, generate a server-side PDF, preview it, and maintain a history of generated catalogs.

---

# Tech Stack

### Frontend

- React.js
- Any preferred state management library
- Responsive UI

### Backend

- Node.js
- Express.js

### Database

- Any database (MongoDB preferred)

---

# Functional Requirements

## Screen 1: Product Listing

### Features

- Display product listing.
- Each product should contain:
  - Product Name
  - Thumbnail Image

- Allow selecting one or multiple products.
- A **Generate Catalog** button should be enabled after selecting at least one product.
- Clicking the button redirects to the Catalog Generator screen.

---

## Screen 2: Catalog Generator

This screen consists of two sections.

### Left Panel – Preset Selection

Display preset categories (topics):

- Starting Brochure
- Ending Brochure
- Index Page Designs
- Collection Separator

Each topic contains multiple preset templates.

Example:

Starting Brochure

- Template 1
- Template 2
- Template 3

Ending Brochure

- Template 1
- Template 2

Index Page

- Template 1
- Template 2

Collection Separator

- Template 1
- Template 2

---

### Preset Source

Presets will be provided as folders.

Example:

```
presets/
    starting-brochure/
        template1.pdf
        template2.jpg

    ending-brochure/
        template1.pdf
        template2.png

    index-page/
        template1.pdf

    collection-separator/
        template1.jpg
```

Supported preset formats:

- PDF
- PNG
- JPG/JPEG

The application should automatically load all presets from their respective folders and display preview thumbnails.

Clicking a preset should select it.

Only one preset can be selected per category.

---

### Right Panel – Selected Products

Display all selected products.

Each product should show:

- Product Image
- Product Name

Product data is provided in JSON format (see `productData.json`).

Each product contains:

| Field | Description |
|-------|-------------|
| `id` | Unique product ID |
| `name` | Product name |
| `full_path` | Full-size product image path (prepend `https://cdn.tilesview.ai/assets/` to get full URL) |
| `sku` | Stock keeping unit |
| `surface_type` | Array of surface finish IDs (`0` = Glossy, `1` = Matt) |
| `category` | Array of category objects (each has `id`, `name`, `size_width`, `size_height`) |
| `images` | Array of product face image paths (prepend `https://cdn.tilesview.ai/assets/`) |

Example:

```json
[
  {
    "id": 856113,
    "name": "Bellisima Azura",
    "full_path": "upload_design/8774/600x1200mm/o_1jcgd59gt1d0j17oh1g9e1hp11itq25.webp",
    "sku": "",
    "surface_type": ["0", "1"],
    "category": [
      {
        "id": 39585,
        "name": "600 x 1200 mm",
        "size_width": "1200",
        "size_height": "600"
      }
    ],
    "images": [
      "upload_design/8774/600x1200mm/o_1jcgd59gt1d0j17oh1g9e1hp11itq25.webp",
      "upload_design/8774/600x1200mm/o_1jcgd74j11p2b2d21oa1o0d1u0kn.webp",
      "upload_design/8774/600x1200mm/o_1jcgd74j1ipf10sf126rgas8jao.webp",
      "upload_design/8774/600x1200mm/o_1jcgd74j122b195919fc3bj3j4p.webp"
    ]
  }
]
```

> **Note:** `surface_type` values — `0` = Glossy, `1` = Matt. Products can have one or both.

---

## Generate Catalog

After selecting presets, clicking **Generate PDF** should:

1. Send selected products and selected preset configuration to the backend.
2. Generate the catalog PDF on the server.
3. Store the generated PDF.
4. Return the PDF URL.
5. Display a PDF preview.
6. Save catalog information into history.

---

# PDF Generation Rules

The generated catalog should contain:

1. Selected Starting Brochure
2. Index Page
3. Product Pages
4. Collection Separators (where applicable)
5. Ending Brochure

The backend is responsible for generating the final PDF.

The frontend should not generate the PDF.

---

# Screen 3: Catalog History

Display all previously generated catalogs.

Each history item should display:

- Catalog Name
- Created Date
- PDF Preview/Thumbnail
- Download Button
- Edit Button
- Delete Button

---

## Edit Catalog

When clicking Edit:

- Load previously selected products.
- Load previously selected presets.
- Open the Catalog Generator screen.
- Allow changing products and/or presets.
- Generate a new PDF.
- Replace the previous PDF URL with the newly generated one.
- Preserve the same catalog record (update instead of creating a duplicate).

---

## Delete Catalog

Delete:

- Database record
- Stored PDF file

---

## Download Catalog

Download the generated PDF.

---

# API Requirements

The exact API design is up to the candidate, but it should support operations similar to:

- Get Products
- Get Presets
- Generate Catalog
- Get Catalog History
- Update Catalog
- Delete Catalog
- Download Catalog

---

# Deliverables

The submission should include:

- React frontend
- Node.js backend
- Database integration
- Server-side PDF generation
- Preset loading from folders
- Catalog history management
- Edit/Delete/Download functionality
- Setup instructions (README)

---

# Evaluation Criteria

Candidates will be evaluated based on:

- Code quality and project structure
- Component reusability
- Backend architecture
- API design
- PDF generation implementation
- State management
- Error handling
- Performance
- UI/UX
- Clean coding practices
- Documentation
- Drag-and-drop reordering of selected products
- Search and filter products
- Loading indicators during PDF generation
- Pagination in history
- Authentication
- Responsive design
