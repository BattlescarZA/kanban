const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const {
  globalSearch,
  advancedSearch
} = require('../controllers/searchController');

// All routes require authentication
router.use(authMiddleware);

// Search routes
router.get('/', globalSearch);
router.post('/advanced', advancedSearch);

module.exports = router;
