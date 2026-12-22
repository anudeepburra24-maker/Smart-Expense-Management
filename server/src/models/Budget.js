import mongoose from 'mongoose';

const budgetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      maxlength: 40,
    },
    month: {
      type: String, // YYYY-MM
      required: [true, 'Month is required'],
      match: [/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be in YYYY-MM format'],
    },
    limitAmount: {
      type: Number,
      required: [true, 'Budget limit is required'],
      min: [1, 'Budget limit must be at least 1'],
    },
    alertThreshold: {
      type: Number,
      default: 80,
      min: [10, 'Threshold must be between 10 and 100'],
      max: [100, 'Threshold must be between 10 and 100'],
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 200,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

budgetSchema.index({ userId: 1, month: 1, category: 1 }, { unique: true });

export const Budget = mongoose.model('Budget', budgetSchema);
