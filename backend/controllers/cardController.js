const { getTenantModel } = require('../middleware/tenantMiddleware');
const cardSchema = require('../models/Card');
const listSchema = require('../models/List');
const boardSchema = require('../models/Board');
const activitySchema = require('../models/Activity');
const userSchema = require('../models/User');
const fs = require('fs');
const path = require('path');

/**
 * Create activity log
 */
const logActivity = async (req, action, details = {}) => {
  try {
    const Activity = getTenantModel(req, 'Activity', activitySchema);
    await Activity.create({
      user: req.user.id,
      action,
      details,
      companyName: req.tenant.id,
      ...details
    });
  } catch (error) {
    console.error('Activity log error:', error);
  }
};

/**
 * Check board access
 */
const checkBoardAccess = async (req, boardId) => {
  const Board = getTenantModel(req, 'Board', boardSchema);
  const board = await Board.findById(boardId);
  
  if (!board) {
    return { hasAccess: false, error: 'Board not found' };
  }

  const hasAccess = board.owner.toString() === req.user.id ||
                    board.members.some(m => m.user.toString() === req.user.id);

  return { hasAccess, board };
};

/**
 * Get all cards for a board
 * GET /api/boards/:boardId/cards
 */
exports.getCardsByBoard = async (req, res) => {
  try {
    const { boardId } = req.params;

    // Check board access
    const { hasAccess, error } = await checkBoardAccess(req, boardId);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: error || 'Access denied' });
    }

    const Card = getTenantModel(req, 'Card', cardSchema);

    const cards = await Card.find({ board: boardId, isArchived: false })
      .populate('assignedTo', 'firstName lastName email avatar')
      .populate('list', 'title')
      .sort({ position: 1 });

    res.status(200).json({
      success: true,
      count: cards.length,
      data: cards
    });
  } catch (error) {
    console.error('Get cards error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch cards',
      message: error.message
    });
  }
};

/**
 * Get cards by list
 * GET /api/lists/:listId/cards
 */
exports.getCardsByList = async (req, res) => {
  try {
    const { listId } = req.params;

    const List = getTenantModel(req, 'List', listSchema);
    const list = await List.findById(listId);

    if (!list) {
      return res.status(404).json({
        success: false,
        error: 'List not found'
      });
    }

    // Check board access
    const { hasAccess, error } = await checkBoardAccess(req, list.board);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: error || 'Access denied' });
    }

    const Card = getTenantModel(req, 'Card', cardSchema);

    const cards = await Card.find({ list: listId, isArchived: false })
      .populate('assignedTo', 'firstName lastName email avatar')
      .sort({ position: 1 });

    res.status(200).json({
      success: true,
      count: cards.length,
      data: cards
    });
  } catch (error) {
    console.error('Get cards by list error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch cards',
      message: error.message
    });
  }
};

/**
 * Get card by ID
 * GET /api/cards/:id
 */
exports.getCardById = async (req, res) => {
  try {
    const { id } = req.params;

    const Card = getTenantModel(req, 'Card', cardSchema);

    const card = await Card.findById(id)
      .populate('assignedTo', 'firstName lastName email avatar')
      .populate('list', 'title')
      .populate('board', 'title')
      .populate('comments.user', 'firstName lastName email avatar');

    if (!card) {
      return res.status(404).json({
        success: false,
        error: 'Card not found'
      });
    }

    // Check board access
    const { hasAccess, error } = await checkBoardAccess(req, card.board._id);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: error || 'Access denied' });
    }

    res.status(200).json({
      success: true,
      data: card
    });
  } catch (error) {
    console.error('Get card by ID error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch card',
      message: error.message
    });
  }
};

/**
 * Create new card
 * POST /api/lists/:listId/cards
 */
exports.createCard = async (req, res) => {
  try {
    const { listId } = req.params;
    const { title, description, assignedTo, labels, priority, dueDate, startDate, estimatedHours } = req.body;

    const List = getTenantModel(req, 'List', listSchema);
    const list = await List.findById(listId);

    if (!list) {
      return res.status(404).json({
        success: false,
        error: 'List not found'
      });
    }

    // Check board access
    const { hasAccess, error } = await checkBoardAccess(req, list.board);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: error || 'Access denied' });
    }

    const Card = getTenantModel(req, 'Card', cardSchema);

    // Get the highest position in the list
    const lastCard = await Card.findOne({ list: listId }).sort({ position: -1 });
    const position = lastCard ? lastCard.position + 1 : 0;

    const card = await Card.create({
      title,
      description,
      list: listId,
      board: list.board,
      position,
      assignedTo,
      labels,
      priority,
      dueDate,
      startDate,
      estimatedHours,
      companyName: req.tenant.id
    });

    await card.populate('assignedTo', 'firstName lastName email avatar');

    // Log activity
    await logActivity(req, 'created_card', { board: list.board, list: listId, card: card._id });

    res.status(201).json({
      success: true,
      data: card
    });
  } catch (error) {
    console.error('Create card error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create card',
      message: error.message
    });
  }
};

/**
 * Update card
 * PUT /api/cards/:id
 */
exports.updateCard = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const Card = getTenantModel(req, 'Card', cardSchema);

    const card = await Card.findById(id);

    if (!card) {
      return res.status(404).json({
        success: false,
        error: 'Card not found'
      });
    }

    // Check board access
    const { hasAccess, error } = await checkBoardAccess(req, card.board);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: error || 'Access denied' });
    }

    // Update allowed fields
    const allowedFields = [
      'title', 'description', 'assignedTo', 'labels', 'priority',
      'dueDate', 'startDate', 'estimatedHours', 'actualHours', 'coverImage'
    ];

    allowedFields.forEach(field => {
      if (updates[field] !== undefined) {
        card[field] = updates[field];
      }
    });

    await card.save();
    await card.populate('assignedTo', 'firstName lastName email avatar');

    // Log activity
    await logActivity(req, 'updated_card', { board: card.board, card: card._id });

    res.status(200).json({
      success: true,
      data: card
    });
  } catch (error) {
    console.error('Update card error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update card',
      message: error.message
    });
  }
};

/**
 * Move card to different list
 * PATCH /api/cards/:id/move
 */
exports.moveCard = async (req, res) => {
  try {
    const { id } = req.params;
    const { listId, position } = req.body;

    const Card = getTenantModel(req, 'Card', cardSchema);

    const card = await Card.findById(id);

    if (!card) {
      return res.status(404).json({
        success: false,
        error: 'Card not found'
      });
    }

    // Check board access
    const { hasAccess, error } = await checkBoardAccess(req, card.board);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: error || 'Access denied' });
    }

    const oldListId = card.list;
    card.list = listId;
    card.position = position;

    await card.save();

    // Log activity
    await logActivity(req, 'moved_card', {
      board: card.board,
      card: card._id,
      fromList: oldListId,
      toList: listId
    });

    res.status(200).json({
      success: true,
      data: card
    });
  } catch (error) {
    console.error('Move card error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to move card',
      message: error.message
    });
  }
};

/**
 * Delete card
 * DELETE /api/cards/:id
 */
exports.deleteCard = async (req, res) => {
  try {
    const { id } = req.params;

    const Card = getTenantModel(req, 'Card', cardSchema);

    const card = await Card.findById(id);

    if (!card) {
      return res.status(404).json({
        success: false,
        error: 'Card not found'
      });
    }

    // Check board access
    const { hasAccess, error } = await checkBoardAccess(req, card.board);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: error || 'Access denied' });
    }

    await card.deleteOne();

    // Log activity
    await logActivity(req, 'deleted_card', { board: card.board, card: id });

    res.status(200).json({
      success: true,
      message: 'Card deleted successfully'
    });
  } catch (error) {
    console.error('Delete card error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete card',
      message: error.message
    });
  }
};

/**
 * Add comment to card
 * POST /api/cards/:id/comments
 */
exports.addComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { text } = req.body;

    const Card = getTenantModel(req, 'Card', cardSchema);

    const card = await Card.findById(id);

    if (!card) {
      return res.status(404).json({
        success: false,
        error: 'Card not found'
      });
    }

    // Check board access
    const { hasAccess, error } = await checkBoardAccess(req, card.board);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: error || 'Access denied' });
    }

    card.comments.push({
      user: req.user.id,
      text
    });

    await card.save();
    await card.populate('comments.user', 'firstName lastName email avatar');

    // Log activity
    await logActivity(req, 'added_comment', { board: card.board, card: card._id });

    res.status(200).json({
      success: true,
      data: card
    });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to add comment',
      message: error.message
    });
  }
};

/**
 * Add checklist item
 * POST /api/cards/:id/checklist
 */
exports.addChecklistItem = async (req, res) => {
  try {
    const { id } = req.params;
    const { text } = req.body;

    const Card = getTenantModel(req, 'Card', cardSchema);

    const card = await Card.findById(id);

    if (!card) {
      return res.status(404).json({
        success: false,
        error: 'Card not found'
      });
    }

    // Check board access
    const { hasAccess, error } = await checkBoardAccess(req, card.board);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: error || 'Access denied' });
    }

    card.checklist.push({ text, completed: false });
    await card.save();

    res.status(200).json({
      success: true,
      data: card
    });
  } catch (error) {
    console.error('Add checklist item error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to add checklist item',
      message: error.message
    });
  }
};

/**
 * Toggle checklist item
 * PATCH /api/cards/:id/checklist/:itemId
 */
exports.toggleChecklistItem = async (req, res) => {
  try {
    const { id, itemId } = req.params;

    const Card = getTenantModel(req, 'Card', cardSchema);

    const card = await Card.findById(id);

    if (!card) {
      return res.status(404).json({
        success: false,
        error: 'Card not found'
      });
    }

    // Check board access
    const { hasAccess, error } = await checkBoardAccess(req, card.board);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: error || 'Access denied' });
    }

    const item = card.checklist.id(itemId);
    if (!item) {
      return res.status(404).json({
        success: false,
        error: 'Checklist item not found'
      });
    }

    item.completed = !item.completed;
    if (item.completed) {
      item.completedAt = new Date();
      item.completedBy = req.user.id;
    } else {
      item.completedAt = undefined;
      item.completedBy = undefined;
    }

    await card.save();

    res.status(200).json({
      success: true,
      data: card
    });
  } catch (error) {
    console.error('Toggle checklist item error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to toggle checklist item',
      message: error.message
    });
  }
};

/**
 * Archive/Unarchive card (Close/Open ticket)
 * PATCH /api/cards/:id/archive
 */
exports.archiveCard = async (req, res) => {
  try {
    const { id } = req.params;
    const { isArchived } = req.body;

    const Card = getTenantModel(req, 'Card', cardSchema);

    const card = await Card.findById(id);

    if (!card) {
      return res.status(404).json({
        success: false,
        error: 'Card not found'
      });
    }

    // Check board access
    const { hasAccess, error } = await checkBoardAccess(req, card.board);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: error || 'Access denied' });
    }

    card.isArchived = isArchived;
    await card.save();

    // Log activity
    await logActivity(req, 'archived_card', {
      board: card.board,
      card: card._id,
      isArchived
    });

    res.status(200).json({
      success: true,
      data: card,
      message: isArchived ? 'Card closed successfully' : 'Card reopened successfully'
    });
  } catch (error) {
    console.error('Archive card error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to archive card',
      message: error.message
    });
  }
};

/**
 * Assign users to card
 * POST /api/cards/:id/assign
 */
exports.assignUsers = async (req, res) => {
  try {
    const { id } = req.params;
    const { userIds } = req.body;

    const Card = getTenantModel(req, 'Card', cardSchema);

    const card = await Card.findById(id);

    if (!card) {
      return res.status(404).json({
        success: false,
        error: 'Card not found'
      });
    }

    // Check board access
    const { hasAccess, error } = await checkBoardAccess(req, card.board);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: error || 'Access denied' });
    }

    // Verify users exist in the same company
    const User = getTenantModel(req, 'User', userSchema);
    const users = await User.find({ _id: { $in: userIds } });

    if (users.length !== userIds.length) {
      return res.status(400).json({
        success: false,
        error: 'One or more users not found'
      });
    }

    card.assignedTo = userIds;
    await card.save();
    await card.populate('assignedTo', 'firstName lastName email avatar');

    // Log activity
    await logActivity(req, 'updated_card', {
      board: card.board,
      card: card._id,
      action: 'assigned_users'
    });

    res.status(200).json({
      success: true,
      data: card
    });
  } catch (error) {
    console.error('Assign users error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to assign users',
      message: error.message
    });
  }
};

/**
 * Unassign user from card
 * DELETE /api/cards/:id/assign/:userId
 */
exports.unassignUser = async (req, res) => {
  try {
    const { id, userId } = req.params;

    const Card = getTenantModel(req, 'Card', cardSchema);

    const card = await Card.findById(id);

    if (!card) {
      return res.status(404).json({
        success: false,
        error: 'Card not found'
      });
    }

    // Check board access
    const { hasAccess, error } = await checkBoardAccess(req, card.board);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: error || 'Access denied' });
    }

    card.assignedTo = card.assignedTo.filter(u => u.toString() !== userId);
    await card.save();
    await card.populate('assignedTo', 'firstName lastName email avatar');

    res.status(200).json({
      success: true,
      data: card
    });
  } catch (error) {
    console.error('Unassign user error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to unassign user',
      message: error.message
    });
  }
};

/**
 * Add label to card
 * POST /api/cards/:id/labels
 */
exports.addLabel = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, color } = req.body;

    const Card = getTenantModel(req, 'Card', cardSchema);

    const card = await Card.findById(id);

    if (!card) {
      return res.status(404).json({
        success: false,
        error: 'Card not found'
      });
    }

    // Check board access
    const { hasAccess, error } = await checkBoardAccess(req, card.board);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: error || 'Access denied' });
    }

    card.labels.push({ name, color });
    await card.save();

    // Log activity
    await logActivity(req, 'added_label', {
      board: card.board,
      card: card._id,
      label: name
    });

    res.status(200).json({
      success: true,
      data: card
    });
  } catch (error) {
    console.error('Add label error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to add label',
      message: error.message
    });
  }
};

/**
 * Remove label from card
 * DELETE /api/cards/:id/labels/:labelId
 */
exports.removeLabel = async (req, res) => {
  try {
    const { id, labelId } = req.params;

    const Card = getTenantModel(req, 'Card', cardSchema);

    const card = await Card.findById(id);

    if (!card) {
      return res.status(404).json({
        success: false,
        error: 'Card not found'
      });
    }

    // Check board access
    const { hasAccess, error } = await checkBoardAccess(req, card.board);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: error || 'Access denied' });
    }

    card.labels = card.labels.filter(l => l._id.toString() !== labelId);
    await card.save();

    // Log activity
    await logActivity(req, 'removed_label', {
      board: card.board,
      card: card._id
    });

    res.status(200).json({
      success: true,
      data: card
    });
  } catch (error) {
    console.error('Remove label error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to remove label',
      message: error.message
    });
  }
};

/**
 * Update card priority
 * PATCH /api/cards/:id/priority
 */
exports.updatePriority = async (req, res) => {
  try {
    const { id } = req.params;
    const { priority } = req.body;

    if (!['low', 'medium', 'high', 'urgent'].includes(priority)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid priority. Must be: low, medium, high, or urgent'
      });
    }

    const Card = getTenantModel(req, 'Card', cardSchema);

    const card = await Card.findById(id);

    if (!card) {
      return res.status(404).json({
        success: false,
        error: 'Card not found'
      });
    }

    // Check board access
    const { hasAccess, error } = await checkBoardAccess(req, card.board);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: error || 'Access denied' });
    }

    card.priority = priority;
    await card.save();

    // Log activity
    await logActivity(req, 'updated_card', {
      board: card.board,
      card: card._id,
      action: 'priority_changed',
      priority
    });

    res.status(200).json({
      success: true,
      data: card
    });
  } catch (error) {
    console.error('Update priority error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update priority',
      message: error.message
    });
  }
};

/**
 * Get archived cards
 * GET /api/boards/:boardId/cards/archived
 */
exports.getArchivedCards = async (req, res) => {
  try {
    const { boardId } = req.params;

    // Check board access
    const { hasAccess, error } = await checkBoardAccess(req, boardId);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: error || 'Access denied' });
    }

    const Card = getTenantModel(req, 'Card', cardSchema);

    const cards = await Card.find({ board: boardId, isArchived: true })
      .populate('assignedTo', 'firstName lastName email avatar')
      .populate('list', 'title')
      .sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      count: cards.length,
      data: cards
    });
  } catch (error) {
    console.error('Get archived cards error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch archived cards',
      message: error.message
    });
  }
};

/**
 * Bulk update cards
 * PATCH /api/cards/bulk-update
 */
exports.bulkUpdateCards = async (req, res) => {
  try {
    const { cardIds, updates } = req.body;

    if (!cardIds || !Array.isArray(cardIds) || cardIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Card IDs array is required'
      });
    }

    const Card = getTenantModel(req, 'Card', cardSchema);

    // Get all cards and verify access
    const cards = await Card.find({ _id: { $in: cardIds } });

    if (cards.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No cards found'
      });
    }

    // Check board access for all cards
    const boardIds = [...new Set(cards.map(c => c.board.toString()))];
    for (const boardId of boardIds) {
      const { hasAccess, error } = await checkBoardAccess(req, boardId);
      if (!hasAccess) {
        return res.status(403).json({ success: false, error: error || 'Access denied to one or more boards' });
      }
    }

    // Perform bulk update
    const allowedFields = ['priority', 'dueDate', 'isArchived'];
    const updateData = {};
    
    allowedFields.forEach(field => {
      if (updates[field] !== undefined) {
        updateData[field] = updates[field];
      }
    });

    await Card.updateMany(
      { _id: { $in: cardIds } },
      { $set: updateData }
    );

    const updatedCards = await Card.find({ _id: { $in: cardIds } })
      .populate('assignedTo', 'firstName lastName email avatar');

    res.status(200).json({
      success: true,
      count: updatedCards.length,
      data: updatedCards
    });
  } catch (error) {
    console.error('Bulk update cards error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to bulk update cards',
      message: error.message
    });
  }
};

/**
 * Upload attachment to card
 * POST /api/cards/:id/attachments
 */
exports.uploadAttachment = async (req, res) => {
  try {
    const { id } = req.params;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }

    const Card = getTenantModel(req, 'Card', cardSchema);
    const card = await Card.findById(id);

    if (!card) {
      return res.status(404).json({
        success: false,
        error: 'Card not found'
      });
    }

    // Check board access
    const { hasAccess, error } = await checkBoardAccess(req, card.board);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: error || 'Access denied' });
    }

    // Create attachment object
    const attachment = {
      name: req.file.originalname,
      url: `/uploads/${req.headers['x-company-name']}/${req.file.filename}`,
      type: req.file.mimetype,
      size: req.file.size,
      uploadedBy: req.user.id
    };

    card.attachments.push(attachment);
    await card.save();

    // Log activity
    await logActivity(req, 'added_attachment', {
      board: card.board,
      card: card._id,
      fileName: req.file.originalname
    });

    res.status(200).json({
      success: true,
      data: card,
      attachment: card.attachments[card.attachments.length - 1]
    });
  } catch (error) {
    console.error('Upload attachment error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to upload attachment',
      message: error.message
    });
  }
};

/**
 * Delete attachment from card
 * DELETE /api/cards/:id/attachments/:attachmentId
 */
exports.deleteAttachment = async (req, res) => {
  try {
    const { id, attachmentId } = req.params;

    const Card = getTenantModel(req, 'Card', cardSchema);
    const card = await Card.findById(id);

    if (!card) {
      return res.status(404).json({
        success: false,
        error: 'Card not found'
      });
    }

    // Check board access
    const { hasAccess, error } = await checkBoardAccess(req, card.board);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: error || 'Access denied' });
    }

    const attachment = card.attachments.id(attachmentId);
    if (!attachment) {
      return res.status(404).json({
        success: false,
        error: 'Attachment not found'
      });
    }

    // Delete file from filesystem
    try {
      const filePath = path.join(__dirname, '..', attachment.url);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (fileError) {
      console.error('Error deleting file:', fileError);
      // Continue even if file deletion fails
    }

    // Remove attachment from card
    card.attachments.pull(attachmentId);
    await card.save();

    // Log activity
    await logActivity(req, 'removed_attachment', {
      board: card.board,
      card: card._id,
      fileName: attachment.name
    });

    res.status(200).json({
      success: true,
      data: card,
      message: 'Attachment deleted successfully'
    });
  } catch (error) {
    console.error('Delete attachment error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete attachment',
      message: error.message
    });
  }
};

// Add subtask to card
exports.addSubtask = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, assignedTo, dueDate, priority, estimatedHours } = req.body;

    if (!title) {
      return res.status(400).json({
        success: false,
        error: 'Subtask title is required'
      });
    }

    const card = await Card.findById(id);
    if (!card) {
      return res.status(404).json({
        success: false,
        error: 'Card not found'
      });
    }

    await checkBoardAccess(req, card.board);

    const position = card.subtasks.length;
    card.subtasks.push({
      title,
      description: description || '',
      assignedTo: assignedTo || null,
      dueDate: dueDate || null,
      priority: priority || 'medium',
      estimatedHours: estimatedHours || 0,
      position
    });

    await card.save();

    await logActivity(req, 'added_subtask', {
      cardId: card._id,
      cardTitle: card.title,
      subtaskTitle: title
    });

    res.status(200).json({
      success: true,
      data: card,
      message: 'Subtask added successfully'
    });
  } catch (error) {
    console.error('Add subtask error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to add subtask',
      message: error.message
    });
  }
};

// Update subtask
exports.updateSubtask = async (req, res) => {
  try {
    const { id, subtaskId } = req.params;
    const updates = req.body;

    const card = await Card.findById(id);
    if (!card) {
      return res.status(404).json({
        success: false,
        error: 'Card not found'
      });
    }

    await checkBoardAccess(req, card.board);

    const subtask = card.subtasks.id(subtaskId);
    if (!subtask) {
      return res.status(404).json({
        success: false,
        error: 'Subtask not found'
      });
    }

    // Update subtask fields
    if (updates.title !== undefined) subtask.title = updates.title;
    if (updates.description !== undefined) subtask.description = updates.description;
    if (updates.assignedTo !== undefined) subtask.assignedTo = updates.assignedTo;
    if (updates.dueDate !== undefined) subtask.dueDate = updates.dueDate;
    if (updates.priority !== undefined) subtask.priority = updates.priority;
    if (updates.estimatedHours !== undefined) subtask.estimatedHours = updates.estimatedHours;
    if (updates.actualHours !== undefined) subtask.actualHours = updates.actualHours;

    if (updates.completed !== undefined) {
      subtask.completed = updates.completed;
      if (updates.completed) {
        subtask.completedAt = new Date();
        subtask.completedBy = req.user._id;
      } else {
        subtask.completedAt = null;
        subtask.completedBy = null;
      }
    }

    await card.save();

    await logActivity(req, 'updated_subtask', {
      cardId: card._id,
      cardTitle: card.title,
      subtaskTitle: subtask.title
    });

    res.status(200).json({
      success: true,
      data: card,
      message: 'Subtask updated successfully'
    });
  } catch (error) {
    console.error('Update subtask error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update subtask',
      message: error.message
    });
  }
};

// Delete subtask
exports.deleteSubtask = async (req, res) => {
  try {
    const { id, subtaskId } = req.params;

    const card = await Card.findById(id);
    if (!card) {
      return res.status(404).json({
        success: false,
        error: 'Card not found'
      });
    }

    await checkBoardAccess(req, card.board);

    const subtask = card.subtasks.id(subtaskId);
    if (!subtask) {
      return res.status(404).json({
        success: false,
        error: 'Subtask not found'
      });
    }

    const subtaskTitle = subtask.title;
    subtask.remove();
    await card.save();

    await logActivity(req, 'deleted_subtask', {
      cardId: card._id,
      cardTitle: card.title,
      subtaskTitle
    });

    res.status(200).json({
      success: true,
      data: card,
      message: 'Subtask deleted successfully'
    });
  } catch (error) {
    console.error('Delete subtask error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete subtask',
      message: error.message
    });
  }
};

// Toggle subtask completion
exports.toggleSubtask = async (req, res) => {
  try {
    const { id, subtaskId } = req.params;

    const card = await Card.findById(id);
    if (!card) {
      return res.status(404).json({
        success: false,
        error: 'Card not found'
      });
    }

    await checkBoardAccess(req, card.board);

    const subtask = card.subtasks.id(subtaskId);
    if (!subtask) {
      return res.status(404).json({
        success: false,
        error: 'Subtask not found'
      });
    }

    subtask.completed = !subtask.completed;
    if (subtask.completed) {
      subtask.completedAt = new Date();
      subtask.completedBy = req.user._id;
    } else {
      subtask.completedAt = null;
      subtask.completedBy = null;
    }

    await card.save();

    await logActivity(req, subtask.completed ? 'completed_subtask' : 'uncompleted_subtask', {
      cardId: card._id,
      cardTitle: card.title,
      subtaskTitle: subtask.title
    });

    res.status(200).json({
      success: true,
      data: card,
      message: `Subtask ${subtask.completed ? 'completed' : 'uncompleted'} successfully`
    });
  } catch (error) {
    console.error('Toggle subtask error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to toggle subtask',
      message: error.message
    });
  }
};
