const { getTenantModel } = require('../middleware/tenantMiddleware');
const cardSchema = require('../models/Card');
const boardSchema = require('../models/Board');
const userSchema = require('../models/User');

/**
 * Global search across boards, cards, and users
 * GET /api/search?q=query&type=all|boards|cards|users
 */
exports.globalSearch = async (req, res) => {
  try {
    const { q, type = 'all' } = req.query;

    if (!q || q.trim().length < 2) {
      return res.status(400).json({
        success: false,
        error: 'Search query must be at least 2 characters'
      });
    }

    const searchQuery = q.trim();
    const searchRegex = new RegExp(searchQuery, 'i');

    const results = {
      boards: [],
      cards: [],
      users: []
    };

    // Search Boards
    if (type === 'all' || type === 'boards') {
      const Board = getTenantModel(req, 'Board', boardSchema);
      results.boards = await Board.find({
        $or: [
          { title: searchRegex },
          { description: searchRegex },
          { tags: searchRegex }
        ],
        $or: [
          { owner: req.user.id },
          { 'members.user': req.user.id }
        ]
      })
      .select('title description color icon tags createdAt')
      .limit(10)
      .lean();
    }

    // Search Cards
    if (type === 'all' || type === 'cards') {
      const Card = getTenantModel(req, 'Card', cardSchema);
      const Board = getTenantModel(req, 'Board', boardSchema);

      // Get boards user has access to
      const accessibleBoards = await Board.find({
        $or: [
          { owner: req.user.id },
          { 'members.user': req.user.id }
        ]
      }).select('_id').lean();

      const boardIds = accessibleBoards.map(b => b._id);

      results.cards = await Card.find({
        board: { $in: boardIds },
        $or: [
          { title: searchRegex },
          { description: searchRegex },
          { 'labels.name': searchRegex },
          { 'comments.text': searchRegex }
        ]
      })
      .populate('board', 'title')
      .populate('list', 'title')
      .populate('assignedTo', 'firstName lastName email')
      .select('title description priority dueDate labels board list assignedTo createdAt')
      .limit(20)
      .lean();
    }

    // Search Users (admin only or team members)
    if (type === 'all' || type === 'users') {
      const User = getTenantModel(req, 'User', userSchema);
      results.users = await User.find({
        $or: [
          { firstName: searchRegex },
          { lastName: searchRegex },
          { email: searchRegex }
        ],
        status: 'active'
      })
      .select('firstName lastName email role avatar')
      .limit(10)
      .lean();
    }

    // Calculate total results
    const totalResults = results.boards.length + results.cards.length + results.users.length;

    res.status(200).json({
      success: true,
      query: searchQuery,
      totalResults,
      data: results
    });
  } catch (error) {
    console.error('Global search error:', error);
    res.status(500).json({
      success: false,
      error: 'Search failed',
      message: error.message
    });
  }
};

/**
 * Advanced search with filters
 * POST /api/search/advanced
 */
exports.advancedSearch = async (req, res) => {
  try {
    const {
      query,
      boardId,
      assignedTo,
      priority,
      labels,
      dueDateFrom,
      dueDateTo,
      createdFrom,
      createdTo
    } = req.body;

    const Card = getTenantModel(req, 'Card', cardSchema);
    const Board = getTenantModel(req, 'Board', boardSchema);

    // Build search criteria
    const searchCriteria = {};

    // Text search
    if (query && query.trim().length >= 2) {
      const searchRegex = new RegExp(query.trim(), 'i');
      searchCriteria.$or = [
        { title: searchRegex },
        { description: searchRegex }
      ];
    }

    // Board filter
    if (boardId) {
      searchCriteria.board = boardId;
    } else {
      // Get accessible boards
      const accessibleBoards = await Board.find({
        $or: [
          { owner: req.user.id },
          { 'members.user': req.user.id }
        ]
      }).select('_id').lean();
      searchCriteria.board = { $in: accessibleBoards.map(b => b._id) };
    }

    // Assigned to filter
    if (assignedTo) {
      searchCriteria.assignedTo = assignedTo;
    }

    // Priority filter
    if (priority) {
      searchCriteria.priority = priority;
    }

    // Labels filter
    if (labels && labels.length > 0) {
      searchCriteria['labels.name'] = { $in: labels };
    }

    // Due date range
    if (dueDateFrom || dueDateTo) {
      searchCriteria.dueDate = {};
      if (dueDateFrom) searchCriteria.dueDate.$gte = new Date(dueDateFrom);
      if (dueDateTo) searchCriteria.dueDate.$lte = new Date(dueDateTo);
    }

    // Created date range
    if (createdFrom || createdTo) {
      searchCriteria.createdAt = {};
      if (createdFrom) searchCriteria.createdAt.$gte = new Date(createdFrom);
      if (createdTo) searchCriteria.createdAt.$lte = new Date(createdTo);
    }

    // Exclude archived cards by default
    searchCriteria.isArchived = false;

    const cards = await Card.find(searchCriteria)
      .populate('board', 'title')
      .populate('list', 'title')
      .populate('assignedTo', 'firstName lastName email avatar')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    res.status(200).json({
      success: true,
      count: cards.length,
      data: cards
    });
  } catch (error) {
    console.error('Advanced search error:', error);
    res.status(500).json({
      success: false,
      error: 'Advanced search failed',
      message: error.message
    });
  }
};
