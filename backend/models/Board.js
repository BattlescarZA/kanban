const mongoose = require('mongoose');

const boardSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Board title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  color: {
    type: String,
    default: '#3498db'
  },
  icon: {
    type: String,
    default: '📋'
  },
  backgroundImage: {
    type: String,
    default: null
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  members: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    role: {
      type: String,
      enum: ['owner', 'admin', 'member', 'viewer'],
      default: 'member'
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],
  isArchived: {
    type: Boolean,
    default: false
  },
  isFavorite: {
    type: Boolean,
    default: false
  },
  visibility: {
    type: String,
    enum: ['private', 'team', 'company'],
    default: 'team'
  },
  tags: [{
    type: String,
    trim: true
  }],
  companyName: {
    type: String,
    required: true,
    lowercase: true
  }
}, {
  timestamps: true
});

// Index for faster queries
boardSchema.index({ owner: 1, companyName: 1 });
boardSchema.index({ 'members.user': 1, companyName: 1 });
boardSchema.index({ companyName: 1, isArchived: 1 });

module.exports = boardSchema;
