import mongoose from 'mongoose';

const contributionSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: true,
      min: [0.01, 'Contribution must be greater than zero'],
    },
    date: {
      type: Date,
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
      default: '',
      maxlength: 140,
    },
  },
  { _id: true }
);

const savingsGoalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Goal name is required'],
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    category: {
      type: String,
      trim: true,
      default: 'General',
      maxlength: 40,
    },
    targetAmount: {
      type: Number,
      required: [true, 'Target amount is required'],
      min: [1, 'Target amount must be greater than zero'],
    },
    currentAmount: {
      type: Number,
      default: 0,
      min: [0, 'Current amount cannot be negative'],
    },
    targetDate: {
      type: Date,
      required: [true, 'Target date is required'],
    },
    color: {
      type: String,
      default: '#7C3AED',
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 200,
    },
    contributions: {
      type: [contributionSchema],
      default: [],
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

savingsGoalSchema.index({ userId: 1, targetDate: 1 });

export const SavingsGoal = mongoose.model('SavingsGoal', savingsGoalSchema);
