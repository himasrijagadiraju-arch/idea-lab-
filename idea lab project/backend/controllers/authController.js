const User = require('../models/User');
const jwt = require('jsonwebtoken');

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

// POST /api/auth/login
exports.login = async (req, res) => {
  const { email, password } = req.body;
  console.log(`🔑 Login attempt: email="${email}", password="${password}"`);
  if (!email || !password) {
    console.log(`❌ Login failed: missing email or password`);
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    const user = await User.findOne({ email });
    if (!user) {
      console.log(`❌ Login failed: User not found for email="${email}"`);
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      console.log(`❌ Login failed: Password incorrect for email="${email}"`);
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    console.log(`✅ Login success: email="${email}", role="${user.role}"`);
    res.json({
      token: generateToken(user._id),
      user: { 
        id: user._id, 
        name: user.name, 
        email: user.email, 
        role: user.role.trim().toLowerCase() 
      }
    });
  } catch (err) {
    console.error(`❌ Login server error:`, err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET /api/auth/me
exports.getMe = async (req, res) => {
  res.json({ user: { id: req.user._id, name: req.user.name, email: req.user.email, role: req.user.role } });
};

// GET /api/auth/users — Coordinator only
exports.getUsers = async (req, res) => {
  try {
    const users = await User.find({}).select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// POST /api/auth/users — Coordinator only
exports.createUser = async (req, res) => {
  const { name, email, password, role, phone, department } = req.body;
  if (!name || !email || !password || !role)
    return res.status(400).json({ message: 'Name, email, password and role are required' });

  if (!['coordinator', 'lab_incharge'].includes(role))
    return res.status(400).json({ message: 'Role must be coordinator or lab_incharge' });

  try {
    const existing = await User.findOne({ email });
    if (existing)
      return res.status(409).json({ message: 'A user with this email already exists' });

    const user = await User.create({ 
      name: name.trim(), 
      email: email.trim().toLowerCase(), 
      password, 
      role: role.trim().toLowerCase(), 
      phone: phone || '', 
      department: department || '' 
    });
    res.status(201).json({
      user: { id: user._id, name: user.name, email: user.email, role: user.role, phone: user.phone, department: user.department, createdAt: user.createdAt }
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// DELETE /api/auth/users/:id — Coordinator only
exports.deleteUser = async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString())
      return res.status(400).json({ message: 'You cannot delete your own account' });

    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};
