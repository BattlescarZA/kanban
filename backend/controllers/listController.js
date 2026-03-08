const { getTenantModel } = require('../middleware/tenantMiddleware');
const listSchema = require('../models/List');
const boardSchema = require('../models/Board');
const activitySchema = require('../models/Activity');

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
 * Get all lists for a board
 * GET /api/boards/:boardId/lists
 */
exports.getListsByBoard = async (req, res) => {
  try {
    const { boardId } = req.params;

    // Check board access
    const { hasAccess, error } = await checkBoardAccess(req, boardId);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: error || 'Access denied' });
    }

    const List = getTenantModel(req, 'List', listSchema);

    const lists = await List.find({ board: boardId, isArchived: false })
      .sort({ position: 1 });

    res.status(200).json({
      success: true,
      count: lists.length,
      data: lists
    });
  } catch (error) {
    console.error('Get lists error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch lists',
      message: error.message
    });
  }
};

/**
 * Create new list
 * POST /api/boards/:boardId/lists
 */
exports.createList = async (req, res) => {
  try {
    const { boardId } = req.params;
    const { title, color, wipLimit } = req.body;

    // Check board access
    const { hasAccess, error } = await checkBoardAccess(req, boardId);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: error || 'Access denied' });
    }

    const List = getTenantModel(req, 'List', listSchema);

    // Get the highest position
    const lastList = await List.findOne({ board: boardId }).sort({ position: -1 });
    const position = lastList ? lastList.position + 1 : 0;

    const list = await List.create({
      title,
      board: boardId,
      position,
      color,
      wipLimit,
      companyName: req.tenant.id
    });

    // Log activity
    await logActivity(req, 'created_list', { board: boardId, list: list._id });

    res.status(201).json({
      success: true,
      data: list
    });
  } catch (error) {
    console.error('Create list error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create list',
      message: error.message
    });
  }
};

/**
 * Update list
 * PUT /api/lists/:id
 */
exports.updateList = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, color, wipLimit, position } = req.body;

    const List = getTenantModel(req, 'List', listSchema);

    const list = await List.findById(id);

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

    // Update fields
    if (title) list.title = title;
    if (color !== undefined) list.color = color;
    if (wipLimit !== undefined) list.wipLimit = wipLimit;
    if (position !== undefined) list.position = position;

    await list.save();

    // Log activity
    await logActivity(req, 'updated_list', { board: list.board, list: list._id });

    res.status(200).json({
      success: true,
      data: list
    });
  } catch (error) {
    console.error('Update list error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update list',
      message: error.message
    });
  }
};

/**
 * Delete list
 * DELETE /api/lists/:id
 */
exports.deleteList = async (req, res) => {
  try {
    const { id } = req.params;

    const List = getTenantModel(req, 'List', listSchema);

    const list = await List.findById(id);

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

    await list.deleteOne();

    // Log activity
    await logActivity(req, 'deleted_list', { board: list.board, list: id });

    res.status(200).json({
      success: true,
      message: 'List deleted successfully'
    });
  } catch (error) {
    console.error('Delete list error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete list',
      message: error.message
    });
  }
};

/**
 * Reorder lists
 * PATCH /api/boards/:boardId/lists/reorder
 */
exports.reorderLists = async (req, res) => {
  try {
    const { boardId } = req.params;
    const { listOrders } = req.body; // Array of { id, position }

    // Check board access
    const { hasAccess, error } = await checkBoardAccess(req, boardId);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: error || 'Access denied' });
    }

    const List = getTenantModel(req, 'List', listSchema);

    // Update positions
    const updatePromises = listOrders.map(({ id, position }) =>
      List.findByIdAndUpdate(id, { position }, { new: true })
    );

    await Promise.all(updatePromises);

    const lists = await List.find({ board: boardId }).sort({ position: 1 });

    res.status(200).json({
      success: true,
      data: lists
    });
  } catch (error) {
    console.error('Reorder lists error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to reorder lists',
      message: error.message
    });
  }
};
