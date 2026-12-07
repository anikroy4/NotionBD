import mongoose from 'mongoose';

const pageSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      default: 'Untitled',
      maxlength: 120,
    },
    icon: {
      type: String,
      default: '📄',
      maxlength: 16,
    },
    accentColor: {
      type: String,
      default: 'indigo',
      enum: ['indigo', 'emerald', 'amber', 'rose', 'sky', 'slate'],
    },
    cover: {
      type: String,
      default: null,
      enum: [null, 'sand', 'mist', 'sage', 'rose', 'slate', 'ink'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 400,
    },
    isFavorite: {
      type: Boolean,
      default: false,
    },
    defaultView: {
      type: String,
      enum: ['list', 'board', 'week', 'table'],
      default: 'list',
    },
    order: {
      type: Number,
      default: 0,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

pageSchema.index({ user: 1, order: 1 });

export const Page = mongoose.model('Page', pageSchema);
