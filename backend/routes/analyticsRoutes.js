const express = require('express');
const router = express.Router();
const { authMiddleware, authorize } = require('../middleware/auth');
const {
  getDashboardAnalytics,
  getBoardAnalytics
} = require('../controllers/analyticsController');

// All routes require authentication and admin role
router.use(authMiddleware);
router.use(authorize('admin'));

// Analytics routes
router.get('/dashboard', getDashboardAnalytics);
router.get('/board/:boardId', getBoardAnalytics);

module.exports = router;
