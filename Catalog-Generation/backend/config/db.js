const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

let isConnected = false;
let useFallback = false;

const FALLBACK_DB_PATH = path.join(__dirname, '../db_fallback.json');

// Initialize fallback JSON file if it doesn't exist
const initFallbackDb = () => {
  if (!fs.existsSync(FALLBACK_DB_PATH)) {
    const initialData = {
      users: [],
      catalogs: []
    };
    fs.writeFileSync(FALLBACK_DB_PATH, JSON.stringify(initialData, null, 2), 'utf8');
  }
};

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/catalog-db';
    console.log(`Attempting to connect to MongoDB at ${mongoUri}...`);
    
    // Set connection timeout to 3 seconds for quick fallback
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 3000
    });
    
    isConnected = true;
    useFallback = false;
    console.log('MongoDB connected successfully.');
  } catch (error) {
    console.warn('MongoDB connection failed. Switching to Local JSON File Fallback DB.');
    console.warn(`Error detail: ${error.message}`);
    useFallback = true;
    isConnected = false;
    initFallbackDb();
  }
};

const getDbState = () => {
  return {
    isConnected,
    useFallback,
    fallbackPath: FALLBACK_DB_PATH
  };
};

module.exports = {
  connectDB,
  getDbState
};
