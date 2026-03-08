const { getTenantModel } = require('../middleware/tenantMiddleware');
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
 * Get all boards
 * GET /api/boards
 */
exports.getAllBoards = async (req, res) => {
  try {
    const { isArchived, isFavorite, visibility } = req.query;

    const Board = getTenantModel(req, 'Board', boardSchema);

    // Build query - user must be owner or member
    const query = {
      $or: [
        { owner: req.user.id },
        { 'members.user': req.user.id }
      ]
    };

    if (isArchived !== undefined) query.isArchived = isArchived === 'true';
    if (isFavorite !== undefined) query.isFavorite = isFavorite === 'true';
    if (visibility) query.visibility = visibility;

    const boards = await Board.find(query)
      .populate('owner', 'firstName lastName email avatar')
      .populate('members.user', 'firstName lastName email avatar')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: boards.length,
      data: boards
    });
  } catch (error) {
    console.error('Get all boards error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch boards',
      message: error.message
    });
  }
};

/**
 * Get board by ID
 * GET /api/boards/:id
 */
exports.getBoardById = async (req, res) => {
  try {
    const { id } = req.params;

    const Board = getTenantModel(req, 'Board', boardSchema);

    const board = await Board.findById(id)
      .populate('owner', 'firstName lastName email avatar')
      .populate('members.user', 'firstName lastName email avatar');

    if (!board) {
      return res.status(404).json({
        success: false,
        error: 'Board not found'
      });
    }

    // Check access
    const hasAccess = board.owner._id.toString() === req.user.id ||
                      board.members.some(m => m.user._id.toString() === req.user.id);

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        error: 'Access denied to this board'
      });
    }

    res.status(200).json({
      success: true,
      data: board
    });
  } catch (error) {
    console.error('Get board by ID error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch board',
      message: error.message
    });
  }
};

/**
 * Create new board
 * POST /api/boards
 */
exports.createBoard = async (req, res) => {
  try {
    const { title, description, color, icon, visibility, tags } = req.body;

    const Board = getTenantModel(req, 'Board', boardSchema);

    const board = await Board.create({
      title,
      description,
      color,
      icon,
      visibility,
      tags,
      owner: req.user.id,
      members: [{
        user: req.user.id,
        role: 'owner'
      }],
      companyName: req.tenant.id
    });

    await board.populate('owner', 'firstName lastName email avatar');

    // Log activity
    await logActivity(req, 'created_board', { board: board._id });

    res.status(201).json({
      success: true,
      data: board
    });
  } catch (error) {
    console.error('Create board error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create board',
      message: error.message
    });
  }
};

/**
 * Update board
 * PUT /api/boards/:id
 */
exports.updateBoard = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, color, icon, visibility, tags, isFavorite, backgroundImage } = req.body;

    console.log('=== UPDATE BOARD DEBUG ===');
    console.log('Board ID:', id);
    console.log('Tenant:', req.tenant.id);
    console.log('Has backgroundImage in request:', !!backgroundImage);
    if (backgroundImage) {
      console.log('Background Image Length:', backgroundImage.length);
      console.log('Background Image Preview:', backgroundImage.substring(0, 50));
    }

    const Board = getTenantModel(req, 'Board', boardSchema);
    console.log('Model collection name:', Board.collection.name);

    const board = await Board.findById(id);
    console.log('Board found:', !!board);

    if (!board) {
      return res.status(404).json({
        success: false,
        error: 'Board not found'
      });
    }

    // Check if user is owner or admin member
    const isOwner = board.owner.toString() === req.user.id;
    const isAdmin = board.members.some(m =>
      m.user.toString() === req.user.id && (m.role === 'admin' || m.role === 'owner')
    );

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        error: 'Only board owner or admin can update board settings'
      });
    }

    // Update fields
    if (title) board.title = title;
    if (description !== undefined) board.description = description;
    if (color) board.color = color;
    if (icon) board.icon = icon;
    if (visibility) board.visibility = visibility;
    if (tags) board.tags = tags;
    if (isFavorite !== undefined) board.isFavorite = isFavorite;
    if (backgroundImage !== undefined) {
      board.backgroundImage = backgroundImage;
      console.log('Set backgroundImage on board, length:', backgroundImage.length);
    }

    console.log('Saving board...');
    const savedBoard = await board.save();
    console.log('Board saved successfully');
    console.log('Saved board has backgroundImage:', !!savedBoard.backgroundImage);
    if (savedBoard.backgroundImage) {
      console.log('Saved backgroundImage length:', savedBoard.backgroundImage.length);
    }
    
    await board.populate('owner', 'firstName lastName email avatar');
    await board.populate('members.user', 'firstName lastName email avatar');

    // Log activity
    await logActivity(req, 'updated_board', { board: board._id });

    console.log('Returning board to client, has backgroundImage:', !!board.backgroundImage);
    res.status(200).json({
      success: true,
      data: board
    });
  } catch (error) {
    console.error('Update board error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update board',
      message: error.message
    });
  }
};

/**
 * Delete board
 * DELETE /api/boards/:id
 */
exports.deleteBoard = async (req, res) => {
  try {
    const { id } = req.params;

    const Board = getTenantModel(req, 'Board', boardSchema);

    const board = await Board.findById(id);

    if (!board) {
      return res.status(404).json({
        success: false,
        error: 'Board not found'
      });
    }

    // Only owner can delete
    if (board.owner.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Only board owner can delete the board'
      });
    }

    await board.deleteOne();

    // Log activity
    await logActivity(req, 'deleted_board', { board: id });

    res.status(200).json({
      success: true,
      message: 'Board deleted successfully'
    });
  } catch (error) {
    console.error('Delete board error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete board',
      message: error.message
    });
  }
};

/**
 * Archive/Unarchive board
 * PATCH /api/boards/:id/archive
 */
exports.archiveBoard = async (req, res) => {
  try {
    const { id } = req.params;
    const { isArchived } = req.body;

    const Board = getTenantModel(req, 'Board', boardSchema);

    const board = await Board.findById(id);

    if (!board) {
      return res.status(404).json({
        success: false,
        error: 'Board not found'
      });
    }

    // Check permissions
    const isOwner = board.owner.toString() === req.user.id;
    const isAdmin = board.members.some(m => 
      m.user.toString() === req.user.id && (m.role === 'admin' || m.role === 'owner')
    );

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        error: 'Only board owner or admin can archive the board'
      });
    }

    board.isArchived = isArchived;
    await board.save();

    // Log activity
    await logActivity(req, 'archived_board', { board: board._id, isArchived });

    res.status(200).json({
      success: true,
      data: board
    });
  } catch (error) {
    console.error('Archive board error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to archive board',
      message: error.message
    });
  }
};

/**
 * Add member to board
 * POST /api/boards/:id/members
 */
exports.addMember = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId, role = 'member' } = req.body;

    const Board = getTenantModel(req, 'Board', boardSchema);

    const board = await Board.findById(id);

    if (!board) {
      return res.status(404).json({
        success: false,
        error: 'Board not found'
      });
    }

    // Check permissions
    const isOwner = board.owner.toString() === req.user.id;
    const isAdmin = board.members.some(m => 
      m.user.toString() === req.user.id && (m.role === 'admin' || m.role === 'owner')
    );

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        error: 'Only board owner or admin can add members'
      });
    }

    // Check if user is already a member
    const isMember = board.members.some(m => m.user.toString() === userId);
    if (isMember) {
      return res.status(400).json({
        success: false,
        error: 'User is already a member of this board'
      });
    }

    board.members.push({
      user: userId,
      role
    });

    await board.save();
    await board.populate('members.user', 'firstName lastName email avatar');

    // Log activity
    await logActivity(req, 'added_member', { board: board._id, addedUser: userId });

    res.status(200).json({
      success: true,
      data: board
    });
  } catch (error) {
    console.error('Add member error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to add member',
      message: error.message
    });
  }
};

/**
 * Remove member from board
 * DELETE /api/boards/:id/members/:userId
 */
exports.removeMember = async (req, res) => {
  try {
    const { id, userId } = req.params;

    const Board = getTenantModel(req, 'Board', boardSchema);

    const board = await Board.findById(id);

    if (!board) {
      return res.status(404).json({
        success: false,
        error: 'Board not found'
      });
    }

    // Check permissions
    const isOwner = board.owner.toString() === req.user.id;
    const isAdmin = board.members.some(m => 
      m.user.toString() === req.user.id && (m.role === 'admin' || m.role === 'owner')
    );

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        error: 'Only board owner or admin can remove members'
      });
    }

    // Cannot remove owner
    if (board.owner.toString() === userId) {
      return res.status(400).json({
        success: false,
        error: 'Cannot remove board owner'
      });
    }

    board.members = board.members.filter(m => m.user.toString() !== userId);
    await board.save();

    // Log activity
    await logActivity(req, 'removed_member', { board: board._id, removedUser: userId });

    res.status(200).json({
      success: true,
      data: board
    });
  } catch (error) {
    console.error('Remove member error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to remove member',
      message: error.message
    });
  }
};
