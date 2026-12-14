import { Router } from 'express';
import mongoose from 'mongoose';
import Payment from '../models/Payment.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();
router.use(requireAuth);

router.post('/initiate', async (req, res) => {
  try {
    const { groupId, receiverUid, amount, clientRequestId } = req.body || {};
    if (!groupId || !receiverUid || !clientRequestId || typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ message: 'groupId, receiverUid, clientRequestId and a positive amount are required' });
    }
    if (receiverUid === req.user.uid) return res.status(400).json({ message: 'Payer and receiver must be different users' });
    const payment = await Payment.findOneAndUpdate(
      { payerUid: req.user.uid, clientRequestId },
      { $setOnInsert: { groupId, payerUid: req.user.uid, receiverUid, amount: Math.round(amount * 100) / 100, clientRequestId, status: 'awaiting_confirmation' } },
      { new: true, upsert: true, runValidators: true }
    );
    return res.status(201).json({ payment });
  } catch (error) {
    if (error?.code === 11000) return res.status(409).json({ message: 'Duplicate payment request' });
    return res.status(500).json({ message: 'Could not create payment record' });
  }
});

router.patch('/:paymentId/confirm', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.paymentId)) return res.status(400).json({ message: 'Invalid payment id' });
  try {
    const payment = await Payment.findOneAndUpdate(
      { _id: req.params.paymentId, receiverUid: req.user.uid, status: 'awaiting_confirmation' },
      { $set: { status: 'confirmed', confirmedAt: new Date() } },
      { new: true, runValidators: true }
    );
    if (!payment) return res.status(404).json({ message: 'Pending payment not found for this receiver' });
    return res.json({ payment });
  } catch {
    return res.status(500).json({ message: 'Could not confirm payment' });
  }
});

router.patch('/:paymentId/reject', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.paymentId)) return res.status(400).json({ message: 'Invalid payment id' });
  try {
    const payment = await Payment.findOneAndUpdate(
      { _id: req.params.paymentId, receiverUid: req.user.uid, status: 'awaiting_confirmation' },
      { $set: { status: 'rejected' } },
      { new: true }
    );
    if (!payment) return res.status(404).json({ message: 'Pending payment not found for this receiver' });
    return res.json({ payment });
  } catch {
    return res.status(500).json({ message: 'Could not reject payment' });
  }
});

router.get('/mine', async (req, res) => {
  try {
    const payments = await Payment.find({ $or: [{ payerUid: req.user.uid }, { receiverUid: req.user.uid }] }).sort({ createdAt: -1 }).limit(100).lean();
    return res.json({ payments });
  } catch {
    return res.status(500).json({ message: 'Could not load payments' });
  }
});

export default router;
