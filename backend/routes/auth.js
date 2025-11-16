const express = require('express');
const router = express.Router();
const User = require('../models/User');

const jwt = require('jsonwebtoken');
const multer = require('multer');
const SECRET_KEY = 'weddingAura'; // Store this in .env
const path = require('path');



// Signup
router.post('/signup', async (req, res) => {
  const { fullName, email, dob, gender, password } = req.body;

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ error: 'Email already exists' });

    const newUser = new User({ fullName, email, dob, gender, password });
    await newUser.save();

      // Token valid for 2 hours
      const token = jwt.sign({ id: newUser._id }, SECRET_KEY, { expiresIn: '2h' });

    res.status(201).json({ message: 'User created successfully', user: newUser, token });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Server error during signup' });
  }
});

// Login
 router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });

    if (!user || user.password !== password) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

      // Token valid for 2 hours
      const token = jwt.sign({ id: user._id }, SECRET_KEY, { expiresIn: '2h' });

   res.status(201).json({ message: 'Login successful', user: user, token });

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// Logout (stateless JWT) – client should clear local storage/cookies
router.post('/logout', (req, res) => {
  // With JWT (stateless), server can’t invalidate tokens without a blacklist.
  // The client must remove the stored token. This endpoint exists for symmetry.
  return res.status(200).json({ message: 'Logged out' });
});





// Get user by ID
router.get('/user/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});


// Update profile route// Update profile route
// routes/auth.js
// routes/auth.js



// Set up multer for storing user images
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/userProfileImages');
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + ext); // Save as unique timestamp filename
  }
});

const upload = multer({ storage: storage });

// Serve static files from uploads folder
const app = express();
app.use('/uploads', express.static('uploads'));

// ✅ Update Profile Route with Image Upload
// /api/auth/update route

router.put('/update', upload.single('profileImage'), async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required' });

    // Collect allowed fields dynamically to avoid overwriting with undefined
    const allowed = ['fullName','dob','gender','address','phone','alternatePhone','city','postalCode'];
    const updatedFields = {};
    allowed.forEach(f => { if (typeof req.body[f] === 'string' && req.body[f].length >= 0) updatedFields[f] = req.body[f]; });

    if (req.file) {
      updatedFields.UserImage = `/uploads/userProfileImages/${req.file.filename}`;
    }

    const updatedUser = await User.findOneAndUpdate({ email }, updatedFields, { new: true });
    if (!updatedUser) return res.status(404).json({ message: 'User not found' });
    res.status(200).json({ message: 'Profile updated', updatedUser });
  } catch (error) {
    console.error('Update error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});


module.exports = router;
