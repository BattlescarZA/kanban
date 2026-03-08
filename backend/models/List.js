const mongoose = require('mongoose');

const listSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'List title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  board: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Board',
    required: true
  },
  position: {
    type: Number,
    required: true,
    default: 0
  },
  color: {
    type: String,
    default: null
  },
  isArchived: {
    type: Boolean,
    default: false
  },
  wipLimit: {
    type: Number,
    default: null // Work In Progress limit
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
listSchema.index({ board: 1, position: 1 });
listSchema.index({ board: 1, companyName: 1 });

module.exports = listSchema;
