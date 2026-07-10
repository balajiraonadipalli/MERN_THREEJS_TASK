const dbService = require('../services/dbService');
const jwt = require('jsonwebtoken');

const generateToken = (userId) => {
  return jwt.sign(
    { user: { id: userId } },
    process.env.JWT_SECRET || 'secretkey123',
    { expiresIn: '7d' }
  );
};

exports.register = async (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ msg: 'Please enter all fields' });
  }
  
  try {
    // Check for existing user
    const existingUser = await dbService.findUserByUsername(username);
    if (existingUser) {
      return res.status(400).json({ msg: 'User already exists' });
    }
    
    // Create new user
    const user = await dbService.createUser({ username, password });
    
    // Generate token
    const token = generateToken(user._id || user.id);
    
    res.status(201).json({
      token,
      user: {
        id: user._id || user.id,
        username: user.username
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ msg: 'Server error during registration' });
  }
};

exports.login = async (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ msg: 'Please enter all fields' });
  }
  
  try {
    // Check for user
    const user = await dbService.findUserByUsername(username);
    if (!user) {
      return res.status(400).json({ msg: 'Invalid credentials' });
    }
    
    // Validate password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ msg: 'Invalid credentials' });
    }
    
    // Generate token
    const token = generateToken(user._id || user.id);
    
    res.json({
      token,
      user: {
        id: user._id || user.id,
        username: user.username
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ msg: 'Server error during login' });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await dbService.findUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }
    res.json({
      id: user._id || user.id,
      username: user.username
    });
  } catch (error) {
    console.error('Get user info error:', error);
    res.status(500).json({ msg: 'Server error fetching user details' });
  }
};
