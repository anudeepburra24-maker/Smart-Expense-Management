import mongoose from 'mongoose';
import { PAYMENT_METHODS } from '../utils/categories.js';

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['income', 'expense'],
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than zero'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      maxlength: 40,
      index: true,
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      index: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 200,
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: 'Bank Transfer',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 400,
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

transactionSchema.index({ userId: 1, date: -1 });
transactionSchema.index({ userId: 1, type: 1, date: -1 });
transactionSchema.index({ userId: 1, category: 1, date: -1 });

export const Transaction = mongoose.model('Transaction', transactionSchema);
