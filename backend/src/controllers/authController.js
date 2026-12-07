import crypto from 'node:crypto';
import { z } from 'zod';
import { User } from '../models/User.js';
import { seedStarterWorkspace } from '../services/seedWorkspace.js';
import {
  sendPasswordResetEmail,
  sendWelcomeVerificationEmail,
} from '../services/mailer.js';
import {
  clearAuthCookie,
  setAuthCookie,
  signAuthToken,
} from '../utils/token.js';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  emailRemindersEnabled: z.boolean().optional(),
  preferences: z
    .object({
      defaultView: z.enum(['list', 'board', 'week', 'table']).optional(),
      theme: z.enum(['system', 'light', 'dark']).optional(),
    })
    .optional(),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
});

const resetPasswordSchema = z.object({
  token: z.string().min(10, 'Invalid reset token'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

export async function register(req, res, next) {
  try {
    const data = registerSchema.parse(req.body);

    const existing = await User.findOne({ email: data.email });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const verificationToken = crypto.randomBytes(24).toString('hex');
    const user = await User.create({
      name: data.name,
      email: data.email,
      password: data.password,
      verificationToken,
    });

    await seedStarterWorkspace(user._id);

    let emailPreviewUrl = null;
    try {
      const mailResult = await sendWelcomeVerificationEmail({ user, token: verificationToken });
      emailPreviewUrl = mailResult.previewUrl;
    } catch (mailErr) {
      console.warn('[Mail] Welcome email failed:', mailErr.message);
    }

    const token = signAuthToken(user._id);
    setAuthCookie(res, token);

    res.status(201).json({
      token,
      user: user.toSafeJSON(),
      emailPreviewUrl,
      message: 'Workspace created successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const data = loginSchema.parse(req.body);
    const user = await User.findOne({ email: data.email }).select('+password');

    if (!user || !(await user.comparePassword(data.password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = signAuthToken(user._id);
    setAuthCookie(res, token);

    res.json({
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res) {
  clearAuthCookie(res);
  res.json({ message: 'Signed out successfully' });
}

export async function getMe(req, res) {
  res.json({ user: req.user.toSafeJSON() });
}

export async function updateProfile(req, res, next) {
  try {
    const data = updateProfileSchema.parse(req.body);

    if (data.name !== undefined) req.user.name = data.name;
    if (data.emailRemindersEnabled !== undefined) {
      req.user.emailRemindersEnabled = data.emailRemindersEnabled;
    }
    if (data.preferences) {
      req.user.preferences = {
        ...req.user.preferences?.toObject?.(),
        ...data.preferences,
      };
    }

    await req.user.save();
    res.json({ user: req.user.toSafeJSON(), message: 'Preferences updated' });
  } catch (err) {
    next(err);
  }
}

export async function verifyEmail(req, res, next) {
  try {
    const { token } = z.object({ token: z.string().min(10) }).parse(req.body);
    const user = await User.findOne({ verificationToken: token }).select('+verificationToken');

    if (!user) {
      return res.status(400).json({ message: 'Verification link is invalid or already used' });
    }

    user.isVerified = true;
    user.verificationToken = undefined;
    await user.save();

    res.json({ message: 'Email verified successfully', user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
}

export async function resendVerification(req, res, next) {
  try {
    if (req.user.isVerified) {
      return res.json({ message: 'Your email is already verified' });
    }

    const verificationToken = crypto.randomBytes(24).toString('hex');
    req.user.verificationToken = verificationToken;
    await req.user.save();

    const mailResult = await sendWelcomeVerificationEmail({
      user: req.user,
      token: verificationToken,
    });

    res.json({
      message: 'Verification email sent',
      emailPreviewUrl: mailResult.previewUrl,
      mailMode: mailResult.mode,
    });
  } catch (err) {
    next(err);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    const { email } = forgotPasswordSchema.parse(req.body);
    const user = await User.findOne({ email });

    if (!user) {
      return res.json({
        message: 'If an account matches that email, a password reset link has been sent.',
      });
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    const mailResult = await sendPasswordResetEmail({ user, token: rawToken });

    res.json({
      message: 'If an account matches that email, a password reset link has been sent.',
      emailPreviewUrl: mailResult.previewUrl,
      mailMode: mailResult.mode,
    });
  } catch (err) {
    next(err);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const { token, password } = resetPasswordSchema.parse(req.body);
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+resetPasswordToken +resetPasswordExpires');

    if (!user) {
      return res.status(400).json({ message: 'Reset link is invalid or has expired' });
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    const authToken = signAuthToken(user._id);
    setAuthCookie(res, authToken);

    res.json({
      token: authToken,
      user: user.toSafeJSON(),
      message: 'Password updated successfully',
    });
  } catch (err) {
    next(err);
  }
}
