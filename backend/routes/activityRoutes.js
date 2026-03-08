const express = require('express');
const router = express.Router();
const { authMiddleware, authorize } = require('../middleware/auth');
const {
  getBoardActivities,
  getAllActivities,
  getUserActivities,
  getActivityStats,
  cleanupActivities
} = require('../controllers/activityController');

// All routes require authentication
router.use(authMiddleware);

// Get all activities (user's accessible boards)
router.get('/', getAllActivities);

// Get activity statistics
router.get('/stats', getActivityStats);

// Get activities for a specific board
router.get('/board/:boardId', getBoardActivities);

// Get activities for a specific user
router.get('/user/:userId', getUserActivities);

// Cleanup old activities (admin only)
router.delete('/cleanup', authorize('admin'), cleanupActivities);

module.exports = router;
