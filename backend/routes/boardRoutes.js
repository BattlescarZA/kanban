const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const {
  getAllBoards,
  getBoardById,
  createBoard,
  updateBoard,
  deleteBoard,
  archiveBoard,
  addMember,
  removeMember
} = require('../controllers/boardController');

// All routes require authentication
router.use(authMiddleware);

// Board routes
router.get('/', getAllBoards);
router.post('/', createBoard);
router.get('/:id', getBoardById);
router.put('/:id', updateBoard);
router.delete('/:id', deleteBoard);
router.patch('/:id/archive', archiveBoard);

// Member management
router.post('/:id/members', addMember);
router.delete('/:id/members/:userId', removeMember);

module.exports = router;
