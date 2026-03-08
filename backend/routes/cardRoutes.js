const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const upload = require('../middleware/upload');
const {
  getCardsByBoard,
  getCardsByList,
  getCardById,
  createCard,
  updateCard,
  moveCard,
  deleteCard,
  addComment,
  addChecklistItem,
  toggleChecklistItem,
  archiveCard,
  assignUsers,
  unassignUser,
  addLabel,
  removeLabel,
  updatePriority,
  getArchivedCards,
  bulkUpdateCards,
  uploadAttachment,
  deleteAttachment,
  addSubtask,
  updateSubtask,
  deleteSubtask,
  toggleSubtask
} = require('../controllers/cardController');

// All routes require authentication
router.use(authMiddleware);

// Card routes
router.get('/board/:boardId', getCardsByBoard);
router.get('/board/:boardId/archived', getArchivedCards);
router.get('/list/:listId', getCardsByList);
router.post('/list/:listId', createCard);
router.get('/:id', getCardById);
router.put('/:id', updateCard);
router.patch('/:id/move', moveCard);
router.delete('/:id', deleteCard);

// Archive/Close ticket
router.patch('/:id/archive', archiveCard);

// Assign users
router.post('/:id/assign', assignUsers);
router.delete('/:id/assign/:userId', unassignUser);

// Labels
router.post('/:id/labels', addLabel);
router.delete('/:id/labels/:labelId', removeLabel);

// Priority
router.patch('/:id/priority', updatePriority);

// Comments
router.post('/:id/comments', addComment);

// Checklist
router.post('/:id/checklist', addChecklistItem);
router.patch('/:id/checklist/:itemId', toggleChecklistItem);

// Attachments
router.post('/:id/attachments', upload.single('file'), uploadAttachment);
router.delete('/:id/attachments/:attachmentId', deleteAttachment);

// Subtasks
router.post('/:id/subtasks', addSubtask);
router.put('/:id/subtasks/:subtaskId', updateSubtask);
router.delete('/:id/subtasks/:subtaskId', deleteSubtask);
router.patch('/:id/subtasks/:subtaskId/toggle', toggleSubtask);

// Bulk operations
router.patch('/bulk-update', bulkUpdateCards);

module.exports = router;
