const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  board: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Board'
  },
  card: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Card'
  },
  list: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'List'
  },
  action: {
    type: String,
    required: true,
    enum: [
      'created_board',
      'updated_board',
      'deleted_board',
      'archived_board',
      'created_list',
      'updated_list',
      'deleted_list',
      'created_card',
      'updated_card',
      'deleted_card',
      'moved_card',
      'archived_card',
      'added_member',
      'removed_member',
      'added_comment',
      'updated_comment',
      'deleted_comment',
      'added_attachment',
      'removed_attachment',
      'completed_checklist_item',
      'added_label',
      'removed_label',
      'priority_changed',
      'assigned_users'
    ]
  },
  details: {
    type: mongoose.Schema.Types.Mixed
  },
  companyName: {
    type: String,
    required: true,
    lowercase: true
  }
}, {
  timestamps: true
});

// Index for faster queries
activitySchema.index({ board: 1, createdAt: -1 });
activitySchema.index({ card: 1, createdAt: -1 });
activitySchema.index({ user: 1, companyName: 1, createdAt: -1 });
activitySchema.index({ companyName: 1, createdAt: -1 });

module.exports = activitySchema;
