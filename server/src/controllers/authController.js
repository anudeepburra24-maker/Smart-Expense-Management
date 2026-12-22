import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { signAuthToken, generateResetToken, hashResetToken } from '../utils/token.js';
import { ensureDemoUser } from '../utils/seedData.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, currency } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    return res.status(409).json({ message: 'An account with this email already exists.' });
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    name,
    email,
    passwordHash,
    currency: currency || 'INR',
  });

  const token = signAuthToken(user._id);
  res.status(201).json({ token, user });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');

  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }

  const token = signAuthToken(user._id);
  res.json({ token, user: user.toJSON() });
});

export const demoLogin = asyncHandler(async (_req, res) => {
  const demoUser = await ensureDemoUser();
  const token = signAuthToken(demoUser._id);
  res.json({ token, user: demoUser.toJSON() });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const allowed = ['name', 'phone', 'location', 'bio', 'currency', 'theme'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      req.user[key] = req.body[key];
    }
  }

  if (req.body.notifications) {
    req.user.notifications = {
      ...req.user.notifications.toObject(),
      ...req.body.notifications,
    };
  }

  await req.user.save();
  res.json({ message: 'Profile updated successfully.', user: req.user });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');

  if (!(await user.comparePassword(currentPassword))) {
    return res.status(400).json({ message: 'Current password is incorrect.' });
  }

  if (currentPassword === newPassword) {
    return res.status(400).json({ message: 'New password must be different from your current password.' });
  }

  user.passwordHash = await User.hashPassword(newPassword);
  await user.save();

  res.json({ message: 'Password updated successfully.' });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email }).select('+resetPasswordTokenHash +resetPasswordExpiresAt');

  // Always return a generic response to prevent email enumeration
  const baseResponse = {
    message: 'If an account exists for that email, we generated a password reset link valid for 1 hour.',
  };

  if (!user) {
    return res.json(baseResponse);
  }

  const { rawToken, tokenHash, expiresAt } = generateResetToken();
  user.resetPasswordTokenHash = tokenHash;
  user.resetPasswordExpiresAt = expiresAt;
  await user.save({ validateBeforeSave: false });

  const allowPreview =
    process.env.NODE_ENV !== 'production' &&
    String(process.env.ALLOW_DEV_RESET_PREVIEW).toLowerCase() !== 'false';

  if (allowPreview) {
    const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
    return res.json({
      ...baseResponse,
      devResetToken: rawToken,
      devResetUrl: `${clientUrl}/forgot-password?token=${rawToken}`,
    });
  }

  return res.json(baseResponse);
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, newPassword } = req.body;
  const tokenHash = hashResetToken(token);

  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
  }).select('+passwordHash +resetPasswordTokenHash +resetPasswordExpiresAt');

  if (!user) {
    return res.status(400).json({ message: 'Reset token is invalid or has expired.' });
  }

  user.passwordHash = await User.hashPassword(newPassword);
  user.resetPasswordTokenHash = null;
  user.resetPasswordExpiresAt = null;
  await user.save();

  res.json({ message: 'Password has been reset successfully. You can now sign in.' });
});
