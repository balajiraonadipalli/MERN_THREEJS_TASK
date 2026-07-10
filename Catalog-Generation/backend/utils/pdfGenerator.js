const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// Helper to fetch images from CDN
const fetchImage = async (url) => {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
  } catch (error) {
    console.error(`Failed to fetch image from URL: ${url}`, error.message);
    return null;
  }
};

// Helper to embed preset (PDF or Image)
const embedPreset = async (pdfDoc, filePath) => {
  if (!fs.existsSync(filePath)) {
    console.warn(`Preset file not found: ${filePath}`);
    return 0; // returns number of pages added
  }

  const ext = path.extname(filePath).toLowerCase();

  if (ext === '.pdf') {
    try {
      const pdfBytes = fs.readFileSync(filePath);
      const srcDoc = await PDFDocument.load(pdfBytes);
      const copiedPages = await pdfDoc.copyPages(srcDoc, srcDoc.getPageIndices());
      copiedPages.forEach(page => pdfDoc.addPage(page));
      return copiedPages.length;
    } catch (e) {
      console.error(`Error embedding PDF preset: ${filePath}`, e.message);
      return 0;
    }
  } else if (['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) {
    try {
      const page = pdfDoc.addPage([595, 842]); // A4 portrait
      const imgBytes = fs.readFileSync(filePath);
      let processedBytes = imgBytes;

      // WebP needs sharp conversion to PNG
      if (ext === '.webp') {
        processedBytes = await sharp(imgBytes).png().toBuffer();
      }

      let img;
      if (ext === '.png' || ext === '.webp') {
        img = await pdfDoc.embedPng(processedBytes);
      } else {
        img = await pdfDoc.embedJpg(processedBytes);
      }

      const { width, height } = page.getSize();
      const scale = Math.min(width / img.width, height / img.height);
      const newWidth = img.width * scale;
      const newHeight = img.height * scale;
      const x = (width - newWidth) / 2;
      const y = (height - newHeight) / 2;

      page.drawImage(img, {
        x,
        y,
        width: newWidth,
        height: newHeight
      });
      return 1;
    } catch (e) {
      console.error(`Error embedding image preset: ${filePath}`, e.message);
      return 0;
    }
  }
  return 0;
};

// Main generator pipeline
exports.generateCatalogPDF = async (catalogName, products, presets, outputPath) => {
  const pdfDoc = await PDFDocument.create();
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const presetsBaseDir = path.join(__dirname, '../../presets');
  let currentPageNum = 1;

  // 1. Starting Brochure
  let startPagesCount = 0;
  if (presets.startingBrochure) {
    const fullPath = path.join(presetsBaseDir, presets.startingBrochure);
    startPagesCount = await embedPreset(pdfDoc, fullPath);
    currentPageNum += startPagesCount;
  }

  // 2. Draft Index Page (we insert it at index S, but draw contents later)
  const indexPageIndex = pdfDoc.getPageCount();
  const indexPage = pdfDoc.addPage([595, 842]); // A4 Portrait
  currentPageNum += 1;

  // Let's keep a track of items for the index
  const indexItems = [];

  // 3. Product Pages and Separators
  let currentCategory = null;

  for (let i = 0; i < products.length; i++) {
    const product = products[i];
    const catName = product.category && product.category[0] ? product.category[0].name : 'Standard';

    // Insert collection separator if category changes
    if (i > 0 && catName !== currentCategory && presets.collectionSeparator) {
      const fullPath = path.join(presetsBaseDir, presets.collectionSeparator);
      
      const separatorPage = pdfDoc.addPage([595, 842]);
      currentPageNum += 1;

      // Draw Separator Background if it exists
      if (fs.existsSync(fullPath)) {
        const ext = path.extname(fullPath).toLowerCase();
        try {
          const imgBytes = fs.readFileSync(fullPath);
          let processedBytes = imgBytes;
          if (ext === '.webp') processedBytes = await sharp(imgBytes).png().toBuffer();
          
          let img;
          if (ext === '.png' || ext === '.webp') img = await pdfDoc.embedPng(processedBytes);
          else img = await pdfDoc.embedJpg(processedBytes);

          separatorPage.drawImage(img, {
            x: 0,
            y: 0,
            width: 595,
            height: 842
          });
        } catch (e) {
          console.error(`Error loading separator preset: ${fullPath}`, e.message);
        }
      } else {
        // Draw standard background color for separator
        separatorPage.drawRectangle({
          x: 0,
          y: 0,
          width: 595,
          height: 842,
          color: rgb(0.1, 0.12, 0.15)
        });
      }

      // Draw Separator Title Text
      separatorPage.drawText('COLLECTION', {
        x: 50,
        y: 450,
        size: 24,
        font: helveticaBold,
        color: rgb(1, 1, 1)
      });
      separatorPage.drawText(catName.toUpperCase(), {
        x: 50,
        y: 400,
        size: 32,
        font: helveticaBold,
        color: rgb(0.3, 0.6, 1) // Slate Blue highlight
      });
      separatorPage.drawRectangle({
        x: 50,
        y: 380,
        width: 150,
        height: 4,
        color: rgb(0.3, 0.6, 1)
      });
    }

    currentCategory = catName;

    // Track page index of product for Index page
    indexItems.push({
      name: product.name,
      category: catName,
      pageNumber: currentPageNum
    });

    // Generate Product Page
    const prodPage = pdfDoc.addPage([595, 842]);
    currentPageNum += 1;

    // Draw grid border and light theme background
    prodPage.drawRectangle({
      x: 0,
      y: 0,
      width: 595,
      height: 842,
      color: rgb(0.98, 0.98, 0.98)
    });
    prodPage.drawRectangle({
      x: 20,
      y: 20,
      width: 555,
      height: 802,
      borderColor: rgb(0.9, 0.9, 0.9),
      borderWidth: 1
    });

    // Draw Header
    prodPage.drawText(catalogName.toUpperCase(), {
      x: 35,
      y: 795,
      size: 10,
      font: helveticaBold,
      color: rgb(0.5, 0.5, 0.5)
    });
    prodPage.drawText(`PAGE ${currentPageNum - 1}`, {
      x: 515,
      y: 795,
      size: 10,
      font: helvetica,
      color: rgb(0.5, 0.5, 0.5)
    });
    prodPage.drawLine({
      start: { x: 35, y: 785 },
      end: { x: 560, y: 785 },
      thickness: 1,
      color: rgb(0.9, 0.9, 0.9)
    });

    // Fetch and Embed Product Image
    const imgUrl = `https://cdn.tilesview.ai/assets/${product.full_path || product.images[0]}`;
    const imgBuffer = await fetchImage(imgUrl);

    if (imgBuffer) {
      try {
        // Convert to PNG using sharp for compatibility
        const pngBuffer = await sharp(imgBuffer).png().toBuffer();
        const embedImg = await pdfDoc.embedPng(pngBuffer);

        // Product image bounding box: 450w x 420h centered in upper section
        const boxWidth = 460;
        const boxHeight = 420;
        const boxX = 67.5;
        const boxY = 320;

        const scale = Math.min(boxWidth / embedImg.width, boxHeight / embedImg.height);
        const imgW = embedImg.width * scale;
        const imgH = embedImg.height * scale;
        const imgX = boxX + (boxWidth - imgW) / 2;
        const imgY = boxY + (boxHeight - imgH) / 2;

        prodPage.drawImage(embedImg, {
          x: imgX,
          y: imgY,
          width: imgW,
          height: imgH
        });
      } catch (e) {
        console.error(`Error rendering image for product: ${product.name}`, e.message);
        // Draw placeholder box
        prodPage.drawRectangle({
          x: 67.5,
          y: 320,
          width: 460,
          height: 420,
          color: rgb(0.9, 0.9, 0.9)
        });
        prodPage.drawText('Image Rendering Error', {
          x: 220,
          y: 520,
          size: 14,
          font: helveticaBold,
          color: rgb(0.6, 0.6, 0.6)
        });
      }
    } else {
      // Draw placeholder box if fetch fails
      prodPage.drawRectangle({
        x: 67.5,
        y: 320,
        width: 460,
        height: 420,
        color: rgb(0.9, 0.9, 0.9)
      });
      prodPage.drawText('Image Not Available', {
        x: 230,
        y: 520,
        size: 14,
        font: helveticaBold,
        color: rgb(0.6, 0.6, 0.6)
      });
    }

    // Details Divider
    prodPage.drawLine({
      start: { x: 35, y: 280 },
      end: { x: 560, y: 280 },
      thickness: 1,
      color: rgb(0.9, 0.9, 0.9)
    });

    // Product Metadata Section
    prodPage.drawText(product.name || 'Unnamed Product', {
      x: 35,
      y: 250,
      size: 20,
      font: helveticaBold,
      color: rgb(0.1, 0.1, 0.1)
    });

    // SKU
    prodPage.drawText('SKU:', { x: 35, y: 215, size: 10, font: helveticaBold, color: rgb(0.5, 0.5, 0.5) });
    prodPage.drawText(product.sku || 'N/A', { x: 100, y: 215, size: 10, font: helvetica, color: rgb(0.2, 0.2, 0.2) });

    // Category / Size
    const sizeStr = product.category && product.category[0] 
      ? `${product.category[0].name} (${product.category[0].size_width}x${product.category[0].size_height} mm)`
      : 'Standard';
    prodPage.drawText('CATEGORY:', { x: 35, y: 190, size: 10, font: helveticaBold, color: rgb(0.5, 0.5, 0.5) });
    prodPage.drawText(sizeStr, { x: 100, y: 190, size: 10, font: helvetica, color: rgb(0.2, 0.2, 0.2) });

    // Finishes
    const finishes = [];
    if (product.surface_type) {
      if (product.surface_type.includes('0') || product.surface_type.includes(0)) finishes.push('Glossy');
      if (product.surface_type.includes('1') || product.surface_type.includes(1)) finishes.push('Matt');
    }
    const finishStr = finishes.length > 0 ? finishes.join(', ') : 'N/A';
    prodPage.drawText('FINISH:', { x: 35, y: 165, size: 10, font: helveticaBold, color: rgb(0.5, 0.5, 0.5) });
    prodPage.drawText(finishStr, { x: 100, y: 165, size: 10, font: helvetica, color: rgb(0.2, 0.2, 0.2) });

    // Premium watermark/footer
    prodPage.drawText('Generated dynamically via Tilesview AI Catalog Engine', {
      x: 35,
      y: 40,
      size: 8,
      font: helvetica,
      color: rgb(0.7, 0.7, 0.7)
    });
  }

  // 4. Draw Index Page (TOC)
  const indexPreset = presets.indexPage ? path.join(presetsBaseDir, presets.indexPage) : null;
  const indexFilename = indexPreset ? path.basename(indexPreset).toLowerCase() : '';
  
  let layoutType = 'default'; // 'default', 'banner', 'full-background'
  let embedImg = null;

  if (indexPreset && fs.existsSync(indexPreset)) {
    const ext = path.extname(indexPreset).toLowerCase();
    try {
      const imgBytes = fs.readFileSync(indexPreset);
      let processedBytes = imgBytes;
      if (ext === '.webp') processedBytes = await sharp(imgBytes).png().toBuffer();
      
      if (ext === '.png' || ext === '.webp') {
        embedImg = await pdfDoc.embedPng(processedBytes);
      } else {
        embedImg = await pdfDoc.embedJpg(processedBytes);
      }

      // Check filename to decide layout
      if (indexFilename.includes('600x600')) {
        layoutType = 'banner'; // Square image = header banner card
      } else {
        layoutType = 'full-background'; // A4 WebP/PDF image = full page background
      }
    } catch (e) {
      console.error(`Error loading index preset: ${indexPreset}`, e.message);
    }
  }

  if (layoutType === 'banner') {
    // LAYOUT B: SQUARE BANNER CARD (e.g. 600X600.png)
    // Draw clean background
    indexPage.drawRectangle({
      x: 0,
      y: 0,
      width: 595,
      height: 842,
      color: rgb(0.98, 0.98, 0.98)
    });
    
    // Draw square image card in upper-center (180x180)
    if (embedImg) {
      const imgSize = 180;
      const imgX = (595 - imgSize) / 2;
      const imgY = 600;
      
      // Draw background card border
      indexPage.drawRectangle({
        x: imgX - 10,
        y: imgY - 10,
        width: imgSize + 20,
        height: imgSize + 20,
        color: rgb(0.94, 0.95, 0.97),
        borderWidth: 1,
        borderColor: rgb(0.85, 0.87, 0.9)
      });

      indexPage.drawImage(embedImg, {
        x: imgX,
        y: imgY,
        width: imgSize,
        height: imgSize
      });
    }

    // Title below the logo card
    indexPage.drawText('PRODUCT INDEX', {
      x: 50,
      y: 530,
      size: 22,
      font: helveticaBold,
      color: rgb(0.12, 0.16, 0.22)
    });
    indexPage.drawText('Tilesview AI Surface Collection Table of Contents', {
      x: 50,
      y: 512,
      size: 9,
      font: helvetica,
      color: rgb(0.5, 0.5, 0.6)
    });

    indexPage.drawLine({
      start: { x: 50, y: 500 },
      end: { x: 545, y: 500 },
      thickness: 1.5,
      color: rgb(0.3, 0.6, 1) // blue accent line
    });

    // Draw grid table header
    indexPage.drawText('PRODUCT NAME', { x: 50, y: 480, size: 9, font: helveticaBold, color: rgb(0.4, 0.4, 0.5) });
    indexPage.drawText('CATEGORY', { x: 280, y: 480, size: 9, font: helveticaBold, color: rgb(0.4, 0.4, 0.5) });
    indexPage.drawText('PAGE', { x: 505, y: 480, size: 9, font: helveticaBold, color: rgb(0.4, 0.4, 0.5) });

    // Render Table Items (capping at 17 items for space)
    let yOffset = 455;
    const maxItems = 16;
    const itemsToRender = indexItems.slice(0, maxItems);

    itemsToRender.forEach((item, idx) => {
      if (idx % 2 === 0) {
        indexPage.drawRectangle({
          x: 45,
          y: yOffset - 4,
          width: 505,
          height: 18,
          color: rgb(0.9, 0.92, 0.95, 0.4)
        });
      }
      indexPage.drawText(item.name, { x: 50, y: yOffset, size: 9, font: helvetica, color: rgb(0.2, 0.2, 0.2) });
      indexPage.drawText(item.category, { x: 280, y: yOffset, size: 8, font: helvetica, color: rgb(0.4, 0.4, 0.4) });
      indexPage.drawText(String(item.pageNumber), { x: 512, y: yOffset, size: 9, font: helveticaBold, color: rgb(0.3, 0.6, 1) });
      yOffset -= 20;
    });

    if (indexItems.length > maxItems) {
      indexPage.drawText(`... and ${indexItems.length - maxItems} more products.`, {
        x: 50,
        y: yOffset,
        size: 8,
        font: helvetica,
        color: rgb(0.5, 0.5, 0.5)
      });
    }

  } else if (layoutType === 'full-background') {
    // LAYOUT C: FULL PAGE TEMPLATE BACKGROUND (e.g. Index 1.webp)
    if (embedImg) {
      indexPage.drawImage(embedImg, {
        x: 0,
        y: 0,
        width: 595,
        height: 842
      });
    }

    // Draw an elegant semi-transparent overlay card in the center to make text highly readable
    indexPage.drawRectangle({
      x: 35,
      y: 70,
      width: 525,
      height: 700,
      color: rgb(255, 255, 255, 0.88), // semi-transparent white card
      borderWidth: 1,
      borderColor: rgb(255, 255, 255, 0.5)
    });

    // Draw header inside the card
    indexPage.drawText('INDEX', {
      x: 60,
      y: 720,
      size: 24,
      font: helveticaBold,
      color: rgb(0.1, 0.15, 0.25)
    });
    indexPage.drawText('Table of Contents', {
      x: 60,
      y: 702,
      size: 10,
      font: helvetica,
      color: rgb(0.4, 0.4, 0.5)
    });
    indexPage.drawLine({
      start: { x: 60, y: 690 },
      end: { x: 535, y: 690 },
      thickness: 1.5,
      color: rgb(0.1, 0.15, 0.25)
    });

    // Table Header
    indexPage.drawText('COLLECTION ITEM', { x: 60, y: 665, size: 9, font: helveticaBold, color: rgb(0.4, 0.4, 0.5) });
    indexPage.drawText('FORMAT', { x: 280, y: 665, size: 9, font: helveticaBold, color: rgb(0.4, 0.4, 0.5) });
    indexPage.drawText('PAGE', { x: 505, y: 665, size: 9, font: helveticaBold, color: rgb(0.4, 0.4, 0.5) });

    // Render Table Items (capping at 23 items)
    let yOffset = 640;
    const maxItems = 23;
    const itemsToRender = indexItems.slice(0, maxItems);

    itemsToRender.forEach((item, idx) => {
      if (idx % 2 === 0) {
        indexPage.drawRectangle({
          x: 55,
          y: yOffset - 4,
          width: 485,
          height: 18,
          color: rgb(0.2, 0.3, 0.4, 0.05) // light shading
        });
      }
      indexPage.drawText(item.name, { x: 60, y: yOffset, size: 9, font: helvetica, color: rgb(0.15, 0.15, 0.15) });
      indexPage.drawText(item.category, { x: 280, y: yOffset, size: 8, font: helvetica, color: rgb(0.4, 0.4, 0.4) });
      indexPage.drawText(String(item.pageNumber), { x: 512, y: yOffset, size: 9, font: helveticaBold, color: rgb(0.1, 0.15, 0.25) });
      yOffset -= 22;
    });

    if (indexItems.length > maxItems) {
      indexPage.drawText(`... and ${indexItems.length - maxItems} more products.`, {
        x: 60,
        y: yOffset,
        size: 8,
        font: helvetica,
        color: rgb(0.5, 0.5, 0.5)
      });
    }

  } else {
    // LAYOUT A: DEFAULT CLEAN GRID (No preset selected)
    // Elegant standard Index background
    indexPage.drawRectangle({
      x: 0,
      y: 0,
      width: 595,
      height: 842,
      color: rgb(0.96, 0.97, 0.98)
    });

    // Draw Index Header Overlay
    indexPage.drawRectangle({
      x: 40,
      y: 700,
      width: 515,
      height: 90,
      color: rgb(0.12, 0.16, 0.22, 0.9) // Dark navy semitransparent banner
    });
    indexPage.drawText('PRODUCT INDEX', {
      x: 60,
      y: 750,
      size: 24,
      font: helveticaBold,
      color: rgb(1, 1, 1)
    });
    indexPage.drawText('Catalog Table of Contents and Details', {
      x: 60,
      y: 720,
      size: 11,
      font: helvetica,
      color: rgb(0.8, 0.8, 0.9)
    });

    // Table header
    indexPage.drawText('PRODUCT NAME', { x: 50, y: 650, size: 10, font: helveticaBold, color: rgb(0.4, 0.4, 0.5) });
    indexPage.drawText('CATEGORY', { x: 280, y: 650, size: 10, font: helveticaBold, color: rgb(0.4, 0.4, 0.5) });
    indexPage.drawText('PAGE', { x: 500, y: 650, size: 10, font: helveticaBold, color: rgb(0.4, 0.4, 0.5) });
    indexPage.drawLine({
      start: { x: 50, y: 640 },
      end: { x: 540, y: 640 },
      thickness: 1.5,
      color: rgb(0.7, 0.7, 0.8)
    });

    // Render Table Items (fit up to 22 items)
    let yOffset = 615;
    const maxIndexItems = 22;
    const itemsToRender = indexItems.slice(0, maxIndexItems);

    itemsToRender.forEach((item, idx) => {
      // Alternating background rows for premium look
      if (idx % 2 === 0) {
        indexPage.drawRectangle({
          x: 45,
          y: yOffset - 5,
          width: 505,
          height: 20,
          color: rgb(0.9, 0.92, 0.95, 0.5)
        });
      }

      indexPage.drawText(item.name, { x: 50, y: yOffset, size: 10, font: helvetica, color: rgb(0.2, 0.2, 0.2) });
      indexPage.drawText(item.category, { x: 280, y: yOffset, size: 9, font: helvetica, color: rgb(0.4, 0.4, 0.4) });
      indexPage.drawText(String(item.pageNumber), { x: 508, y: yOffset, size: 10, font: helveticaBold, color: rgb(0.3, 0.6, 1) });
      
      yOffset -= 22;
    });

    if (indexItems.length > maxIndexItems) {
      indexPage.drawText(`... and ${indexItems.length - maxIndexItems} more products.`, {
        x: 50,
        y: yOffset,
        size: 9,
        font: helvetica,
        color: rgb(0.5, 0.5, 0.5)
      });
    }
  }

  // Draw Page Number on Index Page
  indexPage.drawText(`PAGE ${startPagesCount + 1}`, {
    x: 515,
    y: 40,
    size: 10,
    font: helvetica,
    color: rgb(0.5, 0.5, 0.5)
  });

  // 5. Ending Brochure
  if (presets.endingBrochure) {
    const fullPath = path.join(presetsBaseDir, presets.endingBrochure);
    await embedPreset(pdfDoc, fullPath);
  }

  // Write catalog to disk
  const pdfBytes = await pdfDoc.save();
  
  // Ensure target folder exists
  const outputDir = path.dirname(outputPath);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  fs.writeFileSync(outputPath, pdfBytes);
  console.log(`Successfully generated catalog PDF at ${outputPath}`);
};
