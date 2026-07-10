const fs = require('fs');
const { getDbState } = require('../config/db');
const User = require('../models/User');
const Catalog = require('../models/Catalog');
const bcrypt = require('bcryptjs');

// Helper to read fallback DB
const readFallbackData = () => {
  const { fallbackPath } = getDbState();
  try {
    const data = fs.readFileSync(fallbackPath, 'utf8');
    return JSON.parse(data);
  } catch (e) {
    return { users: [], catalogs: [] };
  }
};

// Helper to write fallback DB
const writeFallbackData = (data) => {
  const { fallbackPath } = getDbState();
  fs.writeFileSync(fallbackPath, JSON.stringify(data, null, 2), 'utf8');
};

// --- User Database Methods ---

const findUserByUsername = async (username) => {
  const state = getDbState();
  if (!state.useFallback) {
    return User.findOne({ username });
  } else {
    const db = readFallbackData();
    const user = db.users.find(u => u.username.toLowerCase() === username.toLowerCase());
    return user ? { ...user, comparePassword: async (pwd) => bcrypt.compare(pwd, user.password) } : null;
  }
};

const findUserById = async (id) => {
  const state = getDbState();
  if (!state.useFallback) {
    return User.findById(id);
  } else {
    const db = readFallbackData();
    const user = db.users.find(u => u.id === id);
    return user || null;
  }
};

const createUser = async (userData) => {
  const state = getDbState();
  if (!state.useFallback) {
    const newUser = new User(userData);
    return newUser.save();
  } else {
    const db = readFallbackData();
    if (db.users.some(u => u.username.toLowerCase() === userData.username.toLowerCase())) {
      throw new Error('User already exists');
    }
    
    // Hash password for fallback
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(userData.password, salt);
    
    const newUser = {
      id: Date.now().toString(),
      username: userData.username,
      password: hashedPassword,
      createdAt: new Date().toISOString()
    };
    
    db.users.push(newUser);
    writeFallbackData(db);
    return newUser;
  }
};

// --- Catalog Database Methods ---

const findCatalogsByUser = async (userId) => {
  const state = getDbState();
  if (!state.useFallback) {
    return Catalog.find({ user: userId }).sort({ createdAt: -1 });
  } else {
    const db = readFallbackData();
    return db.catalogs
      .filter(c => c.user === userId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
};

const findCatalogById = async (id) => {
  const state = getDbState();
  if (!state.useFallback) {
    return Catalog.findById(id);
  } else {
    const db = readFallbackData();
    const catalog = db.catalogs.find(c => c.id === id);
    return catalog || null;
  }
};

const createCatalog = async (catalogData) => {
  const state = getDbState();
  if (!state.useFallback) {
    const newCatalog = new Catalog(catalogData);
    return newCatalog.save();
  } else {
    const db = readFallbackData();
    const newCatalog = {
      id: Date.now().toString(),
      ...catalogData,
      createdAt: new Date().toISOString()
    };
    db.catalogs.push(newCatalog);
    writeFallbackData(db);
    return newCatalog;
  }
};

const updateCatalog = async (id, userId, updateData) => {
  const state = getDbState();
  if (!state.useFallback) {
    return Catalog.findOneAndUpdate(
      { _id: id, user: userId },
      { $set: updateData },
      { new: true }
    );
  } else {
    const db = readFallbackData();
    const index = db.catalogs.findIndex(c => c.id === id && c.user === userId);
    if (index === -1) return null;
    
    db.catalogs[index] = {
      ...db.catalogs[index],
      ...updateData,
      // Preserve key identifiers
      id: db.catalogs[index].id,
      user: db.catalogs[index].user,
      createdAt: db.catalogs[index].createdAt
    };
    
    writeFallbackData(db);
    return db.catalogs[index];
  }
};

const deleteCatalog = async (id, userId) => {
  const state = getDbState();
  if (!state.useFallback) {
    return Catalog.findOneAndDelete({ _id: id, user: userId });
  } else {
    const db = readFallbackData();
    const index = db.catalogs.findIndex(c => c.id === id && c.user === userId);
    if (index === -1) return null;
    
    const deleted = db.catalogs.splice(index, 1)[0];
    writeFallbackData(db);
    return deleted;
  }
};

module.exports = {
  findUserByUsername,
  findUserById,
  createUser,
  findCatalogsByUser,
  findCatalogById,
  createCatalog,
  updateCatalog,
  deleteCatalog
};
