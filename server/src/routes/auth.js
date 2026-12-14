import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();

function issueToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new Error('JWT_SECRET must contain at least 32 characters');
  return jwt.sign(
    { sub: user.id, tokenVersion: user.tokenVersion },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

router.post('/register', async (req, res) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2 || name.length > 80 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8 || password.length > 72) {
      return res.status(400).json({ message: 'Provide a valid name, email, and password (8–72 characters).' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, passwordHash });
    return res.status(201).json({
      message: 'Account created',
      token: issueToken(user),
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (error) {
    if (error?.code === 11000) return res.status(409).json({ message: 'An account with this email already exists' });
    if (error.message?.includes('JWT_SECRET')) return res.status(500).json({ message: 'Server authentication is not configured' });
    return res.status(500).json({ message: 'Could not create account' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    return res.json({
      message: 'Login successful',
      token: issueToken(user),
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (error) {
    if (error.message?.includes('JWT_SECRET')) return res.status(500).json({ message: 'Server authentication is not configured' });
    return res.status(500).json({ message: 'Could not log in' });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  return res.json({ user: { id: req.user.id, name: req.user.name, email: req.user.email } });
});

router.post('/logout', requireAuth, async (req, res) => {
  try {
    await User.updateOne({ _id: req.user.id }, { $inc: { tokenVersion: 1 } });
    return res.json({ message: 'Logged out successfully' });
  } catch {
    return res.status(500).json({ message: 'Could not log out' });
  }
});

export default router;
