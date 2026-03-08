const { getTenantModel } = require('../middleware/tenantMiddleware');
const cardSchema = require('../models/Card');
const boardSchema = require('../models/Board');
const userSchema = require('../models/User');
const activitySchema = require('../models/Activity');

/**
 * Get comprehensive analytics dashboard data
 * GET /api/analytics/dashboard
 */
exports.getDashboardAnalytics = async (req, res) => {
  try {
    const Card = getTenantModel(req, 'Card', cardSchema);
    const Board = getTenantModel(req, 'Board', boardSchema);
    const User = getTenantModel(req, 'User', userSchema);
    const Activity = getTenantModel(req, 'Activity', activitySchema);

    // Get date ranges
    const now = new Date();
    const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // 1. Overall Statistics
    const [totalBoards, totalCards, totalUsers, activeBoards] = await Promise.all([
      Board.countDocuments({ isArchived: false }),
      Card.countDocuments({ isArchived: false }),
      User.countDocuments({ status: 'active' }),
      Board.countDocuments({ isArchived: false, updatedAt: { $gte: last30Days } })
    ]);

    // 2. Cards by Status/Priority
    const cardsByPriority = await Card.aggregate([
      { $match: { isArchived: false } },
      { $group: { _id: '$priority', count: { $sum: 1 } } }
    ]);

    // 3. Cards by Board
    const cardsByBoard = await Card.aggregate([
      { $match: { isArchived: false } },
      {
        $lookup: {
          from: 'kanban_boards',
          localField: 'board',
          foreignField: '_id',
          as: 'boardInfo'
        }
      },
      { $unwind: '$boardInfo' },
      {
        $group: {
          _id: '$board',
          boardName: { $first: '$boardInfo.title' },
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    // 4. User Activity Statistics
    const userActivity = await User.aggregate([
      { $match: { status: 'active' } },
      {
        $lookup: {
          from: 'kanban_cards',
          localField: '_id',
          foreignField: 'assignedTo',
          as: 'assignedCards'
        }
      },
      {
        $project: {
          firstName: 1,
          lastName: 1,
          email: 1,
          role: 1,
          assignedCardsCount: { $size: '$assignedCards' }
        }
      },
      { $sort: { assignedCardsCount: -1 } },
      { $limit: 10 }
    ]);

    // 5. Recent Activity (last 30 days)
    const recentActivity = await Activity.aggregate([
      { $match: { createdAt: { $gte: last30Days } } },
      { $group: { _id: '$action', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // 6. Cards Created Over Time (last 30 days)
    const cardsOverTime = await Card.aggregate([
      { $match: { createdAt: { $gte: last30Days } } },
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

    // 7. Cards Completed Over Time (last 30 days)
    const cardsCompletedOverTime = await Card.aggregate([
      {
        $match: {
          isArchived: true,
          updatedAt: { $gte: last30Days }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$updatedAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // 8. Average Cards per Board
    const avgCardsPerBoard = totalBoards > 0 ? (totalCards / totalBoards).toFixed(2) : 0;

    // 9. Cards with Overdue Dates
    const overdueCards = await Card.countDocuments({
      isArchived: false,
      dueDate: { $lt: now }
    });

    // 10. Cards Due This Week
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const cardsDueThisWeek = await Card.countDocuments({
      isArchived: false,
      dueDate: { $gte: now, $lte: nextWeek }
    });

    // 11. Most Active Users (by activity logs)
    const mostActiveUsers = await Activity.aggregate([
      { $match: { createdAt: { $gte: last30Days } } },
      { $group: { _id: '$user', activityCount: { $sum: 1 } } },
      {
        $lookup: {
          from: 'kanban_users',
          localField: '_id',
          foreignField: '_id',
          as: 'userInfo'
        }
      },
      { $unwind: '$userInfo' },
      {
        $project: {
          firstName: '$userInfo.firstName',
          lastName: '$userInfo.lastName',
          email: '$userInfo.email',
          activityCount: 1
        }
      },
      { $sort: { activityCount: -1 } },
      { $limit: 10 }
    ]);

    // 12. Boards by Member Count
    const boardsByMembers = await Board.aggregate([
      { $match: { isArchived: false } },
      {
        $project: {
          title: 1,
          memberCount: { $size: '$members' }
        }
      },
      { $sort: { memberCount: -1 } },
      { $limit: 10 }
    ]);

    // 13. Activity Trend (last 7 days)
    const activityTrend = await Activity.aggregate([
      { $match: { createdAt: { $gte: last7Days } } },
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

    res.status(200).json({
      success: true,
      data: {
        overview: {
          totalBoards,
          totalCards,
          totalUsers,
          activeBoards,
          avgCardsPerBoard: parseFloat(avgCardsPerBoard),
          overdueCards,
          cardsDueThisWeek
        },
        cardsByPriority: cardsByPriority.map(item => ({
          priority: item._id,
          count: item.count
        })),
        cardsByBoard: cardsByBoard.map(item => ({
          boardId: item._id,
          boardName: item.boardName,
          count: item.count
        })),
        userActivity: userActivity.map(user => ({
          userId: user._id,
          name: `${user.firstName} ${user.lastName}`,
          email: user.email,
          role: user.role,
          assignedCards: user.assignedCardsCount
        })),
        recentActivity: recentActivity.map(item => ({
          action: item._id,
          count: item.count
        })),
        cardsOverTime: cardsOverTime.map(item => ({
          date: item._id,
          count: item.count
        })),
        cardsCompletedOverTime: cardsCompletedOverTime.map(item => ({
          date: item._id,
          count: item.count
        })),
        mostActiveUsers: mostActiveUsers.map(user => ({
          userId: user._id,
          name: `${user.firstName} ${user.lastName}`,
          email: user.email,
          activityCount: user.activityCount
        })),
        boardsByMembers: boardsByMembers.map(board => ({
          boardId: board._id,
          title: board.title,
          memberCount: board.memberCount
        })),
        activityTrend: activityTrend.map(item => ({
          date: item._id,
          count: item.count
        }))
      }
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch analytics',
      message: error.message
    });
  }
};

/**
 * Get board-specific analytics
 * GET /api/analytics/board/:boardId
 */
exports.getBoardAnalytics = async (req, res) => {
  try {
    const { boardId } = req.params;
    const Card = getTenantModel(req, 'Card', cardSchema);
    const Board = getTenantModel(req, 'Board', boardSchema);

    const board = await Board.findById(boardId);
    if (!board) {
      return res.status(404).json({
        success: false,
        error: 'Board not found'
      });
    }

    const now = new Date();
    const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Cards by list
    const cardsByList = await Card.aggregate([
      { $match: { board: board._id, isArchived: false } },
      {
        $lookup: {
          from: 'kanban_lists',
          localField: 'list',
          foreignField: '_id',
          as: 'listInfo'
        }
      },
      { $unwind: '$listInfo' },
      {
        $group: {
          _id: '$list',
          listName: { $first: '$listInfo.title' },
          count: { $sum: 1 }
        }
      }
    ]);

    // Cards by priority
    const cardsByPriority = await Card.aggregate([
      { $match: { board: board._id, isArchived: false } },
      { $group: { _id: '$priority', count: { $sum: 1 } } }
    ]);

    // Cards by assignee
    const cardsByAssignee = await Card.aggregate([
      { $match: { board: board._id, isArchived: false } },
      { $unwind: '$assignedTo' },
      {
        $lookup: {
          from: 'kanban_users',
          localField: 'assignedTo',
          foreignField: '_id',
          as: 'userInfo'
        }
      },
      { $unwind: '$userInfo' },
      {
        $group: {
          _id: '$assignedTo',
          userName: {
            $first: {
              $concat: ['$userInfo.firstName', ' ', '$userInfo.lastName']
            }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Card creation trend
    const cardCreationTrend = await Card.aggregate([
      { $match: { board: board._id, createdAt: { $gte: last30Days } } },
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

    res.status(200).json({
      success: true,
      data: {
        boardInfo: {
          id: board._id,
          title: board.title,
          memberCount: board.members.length
        },
        cardsByList,
        cardsByPriority,
        cardsByAssignee,
        cardCreationTrend
      }
    });
  } catch (error) {
    console.error('Get board analytics error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch board analytics',
      message: error.message
    });
  }
};
