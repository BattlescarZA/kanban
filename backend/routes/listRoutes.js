const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const {
  getListsByBoard,
  createList,
  updateList,
  deleteList,
  reorderLists
} = require('../controllers/listController');

// All routes require authentication
router.use(authMiddleware);

// List routes
router.get('/board/:boardId', getListsByBoard);
router.post('/board/:boardId', createList);
router.put('/:id', updateList);
router.delete('/:id', deleteList);
router.patch('/board/:boardId/reorder', reorderLists);

module.exports = router;
