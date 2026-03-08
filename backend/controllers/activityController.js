const { getTenantModel } = require('../middleware/tenantMiddleware');

// Get activities for a board
exports.getBoardActivities = async (req, res) => {
  try {
    const { boardId } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    const Activity = getTenantModel(req, 'Activity', require('../models/Activity'));
    const Board = getTenantModel(req, 'Board', require('../models/Board'));

    // Check board access
    const board = await Board.findById(boardId);
    if (!board) {
      return res.status(404).json({
        success: false,
        error: 'Board not found'
      });
    }

    const isMember = board.members.some(
      member => member.user.toString() === req.user._id.toString()
    );
    const isOwner = board.owner.toString() === req.user._id.toString();

    if (!isMember && !isOwner) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    const activities = await Activity.find({ 'details.boardId': boardId })
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(offset));

    const total = await Activity.countDocuments({ 'details.boardId': boardId });

    res.status(200).json({
      success: true,
      data: {
        activities,
        total,
        limit: parseInt(limit),
        offset: parseInt(offset)
      }
    });
  } catch (error) {
    console.error('Get board activities error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch activities',
      message: error.message
    });
  }
};

// Get all activities for user's accessible boards
exports.getAllActivities = async (req, res) => {
  try {
    const { limit = 50, offset = 0, action, userId } = req.query;

    const Activity = getTenantModel(req, 'Activity', require('../models/Activity'));
    const Board = getTenantModel(req, 'Board', require('../models/Board'));

    // Get all boards user has access to
    const boards = await Board.find({
      $or: [
        { owner: req.user._id },
        { 'members.user': req.user._id }
      ]
    }).select('_id');

    const boardIds = boards.map(b => b._id);

    // Build query
    const query = {
      $or: [
        { 'details.boardId': { $in: boardIds } },
        { user: req.user._id }
      ]
    };

    if (action) {
      query.action = action;
    }

    if (userId) {
      query.user = userId;
    }

    const activities = await Activity.find(query)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(offset));

    const total = await Activity.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        activities,
        total,
        limit: parseInt(limit),
        offset: parseInt(offset)
      }
    });
  } catch (error) {
    console.error('Get all activities error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch activities',
      message: error.message
    });
  }
};

// Get user's own activities
exports.getUserActivities = async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    const Activity = getTenantModel(req, 'Activity', require('../models/Activity'));

    // Users can only view their own activities unless admin
    if (userId !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    const activities = await Activity.find({ user: userId })
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(offset));

    const total = await Activity.countDocuments({ user: userId });

    res.status(200).json({
      success: true,
      data: {
        activities,
        total,
        limit: parseInt(limit),
        offset: parseInt(offset)
      }
    });
  } catch (error) {
    console.error('Get user activities error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch activities',
      message: error.message
    });
  }
};

// Get activity statistics
exports.getActivityStats = async (req, res) => {
  try {
    const { boardId, days = 7 } = req.query;

    const Activity = getTenantModel(req, 'Activity', require('../models/Activity'));
    const Board = getTenantModel(req, 'Board', require('../models/Board'));

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    let query = {
      createdAt: { $gte: startDate }
    };

    if (boardId) {
      // Check board access
      const board = await Board.findById(boardId);
      if (!board) {
        return res.status(404).json({
          success: false,
          error: 'Board not found'
        });
      }

      const isMember = board.members.some(
        member => member.user.toString() === req.user._id.toString()
      );
      const isOwner = board.owner.toString() === req.user._id.toString();

      if (!isMember && !isOwner) {
        return res.status(403).json({
          success: false,
          error: 'Access denied'
        });
      }

      query['details.boardId'] = boardId;
    } else {
      // Get all boards user has access to
      const boards = await Board.find({
        $or: [
          { owner: req.user._id },
          { 'members.user': req.user._id }
        ]
      }).select('_id');

      const boardIds = boards.map(b => b._id);
      query['details.boardId'] = { $in: boardIds };
    }

    // Activity by action type
    const byAction = await Activity.aggregate([
      { $match: query },
      { $group: { _id: '$action', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Activity by user
    const byUser = await Activity.aggregate([
      { $match: query },
      { $group: { _id: '$user', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: '$user' },
      {
        $project: {
          _id: 1,
          count: 1,
          'user.name': 1,
          'user.email': 1
        }
      }
    ]);

    // Activity over time (daily)
    const overTime = await Activity.aggregate([
      { $match: query },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const totalActivities = await Activity.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        totalActivities,
        byAction,
        byUser,
        overTime,
        period: `Last ${days} days`
      }
    });
  } catch (error) {
    console.error('Get activity stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch activity statistics',
      message: error.message
    });
  }
};

// Delete old activities (cleanup)
exports.cleanupActivities = async (req, res) => {
  try {
    // Only admins can cleanup
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Admin access required'
      });
    }

    const { days = 90 } = req.body;

    const Activity = getTenantModel(req, 'Activity', require('../models/Activity'));

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - parseInt(days));

    const result = await Activity.deleteMany({
      createdAt: { $lt: cutoffDate }
    });

    res.status(200).json({
      success: true,
      data: {
        deletedCount: result.deletedCount,
        message: `Deleted activities older than ${days} days`
      }
    });
  } catch (error) {
    console.error('Cleanup activities error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to cleanup activities',
      message: error.message
    });
  }
};
