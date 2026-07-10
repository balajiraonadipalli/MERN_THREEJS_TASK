const mongoose = require('mongoose');

const CatalogSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  products: {
    type: Array,
    default: []
  },
  presets: {
    startingBrochure: { type: String, default: '' },
    endingBrochure: { type: String, default: '' },
    indexPage: { type: String, default: '' },
    collectionSeparator: { type: String, default: '' }
  },
  pdfUrl: {
    type: String,
    required: true
  },
  pdfPath: {
    type: String,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Catalog', CatalogSchema);
