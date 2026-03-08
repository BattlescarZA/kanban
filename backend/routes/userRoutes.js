const express = require('express');
const router = express.Router();
const { authMiddleware, authorize } = require('../middleware/auth');
const {
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  getUserStats,
  resetUserPassword
} = require('../controllers/userController');

// All routes require authentication
router.use(authMiddleware);

// Get user statistics (admin/manager only)
router.get('/stats', authorize('admin', 'manager'), getUserStats);

// Get all users
router.get('/', getAllUsers);

// Reset user password (admin only) - MUST be before /:id routes
router.put('/:id/reset-password', authorize('admin'), resetUserPassword);

// Get user by ID
router.get('/:id', getUserById);

// Update user (admin only)
router.put('/:id', authorize('admin'), updateUser);

// Delete user (admin only)
router.delete('/:id', authorize('admin'), deleteUser);

module.exports = router;
