import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { SUPPORTED_CURRENCIES } from '../utils/categories.js';

const notificationPrefsSchema = new mongoose.Schema(
  {
    budgetAlerts: { type: Boolean, default: true },
    weeklySummary: { type: Boolean, default: true },
    goalMilestones: { type: Boolean, default: true },
    largeTransactions: { type: Boolean, default: false },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      maxlength: 30,
    },
    location: {
      type: String,
      trim: true,
      default: '',
      maxlength: 80,
    },
    bio: {
      type: String,
      trim: true,
      default: '',
      maxlength: 200,
    },
    currency: {
      type: String,
      enum: SUPPORTED_CURRENCIES,
      default: 'INR',
    },
    theme: {
      type: String,
      enum: ['light', 'dark'],
      default: 'light',
    },
    notifications: {
      type: notificationPrefsSchema,
      default: () => ({}),
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
    resetPasswordTokenHash: {
      type: String,
      select: false,
      default: null,
    },
    resetPasswordExpiresAt: {
      type: Date,
      select: false,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.resetPasswordTokenHash;
        delete ret.resetPasswordExpiresAt;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.methods.comparePassword = function comparePassword(plainPassword) {
  return bcrypt.compare(plainPassword, this.passwordHash);
};

userSchema.statics.hashPassword = function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, 10);
};

export const User = mongoose.model('User', userSchema);
