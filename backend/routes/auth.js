const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { generateOTP, sendOTPEmail } = require('../utils/emailService');

const jwt = require('jsonwebtoken');
const multer = require('multer');
const SECRET_KEY = 'weddingAura'; // Store this in .env
const path = require('path');
const crypto = require('crypto');
// Using bcryptjs (already in package.json) for Windows compatibility.
const bcrypt = require('bcryptjs');

// Helper to detect if a password string is already hashed
const isHashedPassword = (pwd) => typeof pwd === 'string' && pwd.startsWith('$2');



// Signup
router.post('/signup', async (req, res) => {
  const { fullName, email, dob, gender, password } = req.body;

  try {
    if (!password || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ error: 'Email already exists' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ fullName, email, dob, gender, password: hashedPassword });
    await newUser.save();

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
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    let passwordMatches = false;
    if (isHashedPassword(user.password)) {
      passwordMatches = await bcrypt.compare(password, user.password);
    } else {
      // Plain text legacy password support with automatic migration
      if (user.password === password) {
        passwordMatches = true;
        // Upgrade to hashed password
        user.password = await bcrypt.hash(password, 10);
        await user.save();
      }
    }

    if (!passwordMatches) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user._id }, SECRET_KEY, { expiresIn: '2h' });
    res.status(200).json({ message: 'Login successful', user, token });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// Logout (stateless JWT) – client should clear local storage/cookies
router.post('/logout', (req, res) => {
  // With JWT (stateless), server can't invalidate tokens without a blacklist.
  // The client must remove the stored token. This endpoint exists for symmetry.
  return res.status(200).json({ message: 'Logged out' });
});


// Send OTP to user's email
router.post('/send-otp', async (req, res) => {
  const { email } = req.body;

  try {
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found with this email' });
    }

    // Generate OTP
    const otp = generateOTP();
    
    // Set OTP expiry to 10 minutes from now
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);
    
    // Save OTP to database
    user.otp = otp;
    user.otpExpiry = otpExpiry;
    await user.save();

    // Send OTP via email
    const emailResult = await sendOTPEmail(email, otp, user.fullName || 'User');
    
    if (emailResult.success) {
      res.status(200).json({ 
        message: 'OTP sent successfully to your email',
        email: email 
      });
    } else {
      res.status(500).json({ error: 'Failed to send OTP email' });
    }
  } catch (error) {
    console.error('Send OTP error:', error);
    res.status(500).json({ error: 'Server error while sending OTP' });
  }
});

// Verify OTP and login user
router.post('/verify-otp', async (req, res) => {
  const { email, otp } = req.body;

  try {
    if (!email || !otp) {
      return res.status(400).json({ error: 'Email and OTP are required' });
    }

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if OTP exists
    if (!user.otp || !user.otpExpiry) {
      return res.status(400).json({ error: 'No OTP request found. Please request a new OTP' });
    }

    // Check if OTP has expired
    if (new Date() > user.otpExpiry) {
      // Clear expired OTP
      user.otp = null;
      user.otpExpiry = null;
      await user.save();
      return res.status(400).json({ error: 'OTP has expired. Please request a new OTP' });
    }

    // Verify OTP
    if (user.otp !== otp) {
      return res.status(401).json({ error: 'Invalid OTP' });
    }

    // OTP is valid - clear it and generate token
    user.otp = null;
    user.otpExpiry = null;
    await user.save();

    // Generate JWT token
    const token = jwt.sign({ id: user._id }, SECRET_KEY, { expiresIn: '2h' });

    res.status(200).json({ 
      message: 'OTP verified successfully',
      user: user,
      token: token
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ error: 'Server error during OTP verification' });
  }
});

// Request OTP for password change (user)
router.post('/password/request-otp', async (req, res) => {
  const { email, currentPassword } = req.body;
  try {
    if (!email || !currentPassword) {
      return res.status(400).json({ error: 'Email and current password are required' });
    }
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Verify current password (supports legacy plain or hashed)
    const currentMatches = isHashedPassword(user.password)
      ? await bcrypt.compare(currentPassword, user.password)
      : user.password === currentPassword;
    if (!currentMatches) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    const otp = generateOTP();
    user.passwordResetOtp = otp;
    user.passwordResetExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    await user.save();

    const emailResult = await sendOTPEmail(email, otp, user.fullName || 'User');
    if (!emailResult.success) {
      return res.status(500).json({ error: 'Failed to send OTP email' });
    }
    res.json({ message: 'OTP sent to your email for password change.' });
  } catch (err) {
    console.error('Password request OTP error:', err);
    res.status(500).json({ error: 'Server error requesting password OTP' });
  }
});

// Confirm password change with OTP
router.post('/password/confirm', async (req, res) => {
  const { email, otp, newPassword } = req.body;
  try {
    if (!email || !otp || !newPassword) {
      return res.status(400).json({ error: 'Email, OTP and new password are required' });
    }
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (!user.passwordResetOtp || !user.passwordResetExpiry) {
      return res.status(400).json({ error: 'No password reset request found' });
    }
    if (new Date() > user.passwordResetExpiry) {
      user.passwordResetOtp = null;
      user.passwordResetExpiry = null;
      await user.save();
      return res.status(400).json({ error: 'OTP expired. Request a new one.' });
    }
    if (user.passwordResetOtp !== otp) {
      return res.status(401).json({ error: 'Invalid OTP' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    // Hash new password (upgrade even if legacy plain existed)
    user.password = await bcrypt.hash(newPassword, 10);
    user.passwordResetOtp = null;
    user.passwordResetExpiry = null;
    await user.save();
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    console.error('Password confirm error:', err);
    res.status(500).json({ error: 'Server error confirming password change' });
  }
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
