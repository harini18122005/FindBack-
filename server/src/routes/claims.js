import { Router } from 'express';
import mongoose from 'mongoose';
import { getDatabaseStatus } from '../config/db.js';
import Claim, { CLAIM_STATUSES } from '../models/Claim.js';
import Item from '../models/Item.js';

const router = Router();

router.use((_req, res, next) => {
  if (getDatabaseStatus() !== 'connected') {
    return res.status(503).json({
      error: 'Database is not connected. Please ensure MongoDB is running.',
    });
  }
  return next();
});

router.patch('/:claimId', async (req, res) => {
  try {
    const { claimId } = req.params;
    if (!mongoose.isValidObjectId(claimId)) {
      return res.status(400).json({ error: 'Invalid claim ID.' });
    }

    const { status, rejectionReason = '' } = req.body ?? {};
    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ error: 'Status must be "Approved" or "Rejected".' });
    }

    const reviewCode = String(
      req.headers['x-review-code'] || req.body?.reviewCode || ''
    )
      .trim()
      .toUpperCase();

    const claim = await Claim.findById(claimId);
    if (!claim) {
      return res.status(404).json({ error: 'Claim not found.' });
    }

    const item = await Item.findById(claim.itemId).select('+reviewCode');
    if (!item) {
      return res.status(404).json({ error: 'Associated item not found.' });
    }

    if (!item.reviewCode || reviewCode !== item.reviewCode) {
      return res.status(403).json({ error: 'Invalid review code for this item.' });
    }

    if (item.status === 'returned') {
      return res.status(400).json({ error: 'This item has already been marked as returned.' });
    }

    claim.status = status;
    claim.rejectionReason = status === 'Rejected' ? String(rejectionReason || '').trim() : '';
    claim.reviewedAt = new Date();
    await claim.save();

    if (status === 'Approved') {
      item.status = 'claimed';
      await item.save();
    } else {
      const otherApproved = await Claim.exists({
        itemId: item._id,
        _id: { $ne: claim._id },
        status: 'Approved',
      });
      if (!otherApproved && item.status === 'claimed') {
        item.status = 'open';
        await item.save();
      }
    }

    return res.json({
      claim,
      itemStatus: item.status,
    });
  } catch {
    return res.status(500).json({ error: 'Failed to update claim status.' });
  }
});

router.get('/:claimId/status', async (req, res) => {
  try {
    const { claimId } = req.params;
    if (!mongoose.isValidObjectId(claimId)) {
      return res.status(400).json({ error: 'Invalid claim ID.' });
    }

    const claim = await Claim.findById(claimId)
      .select('_id itemId status rejectionReason reviewedAt createdAt')
      .lean();
    if (!claim || !CLAIM_STATUSES.includes(claim.status)) {
      return res.status(404).json({ error: 'Claim not found.' });
    }

    return res.json({ claim });
  } catch {
    return res.status(500).json({ error: 'Failed to fetch claim status.' });
  }
});

router.post('/:claimId/confirm-receipt', async (req, res) => {
  try {
    const { claimId } = req.params;
    if (!mongoose.isValidObjectId(claimId)) {
      return res.status(400).json({ error: 'Invalid claim ID.' });
    }

    const claim = await Claim.findById(claimId).lean();
    if (!claim) {
      return res.status(404).json({ error: 'Claim not found.' });
    }

    if (claim.status !== 'Approved') {
      return res.status(400).json({
        error: 'Only an approved claim can confirm item receipt.',
      });
    }

    const item = await Item.findById(claim.itemId);
    if (!item) {
      return res.status(404).json({ error: 'Associated item not found.' });
    }

    if (item.claimantReceiptConfirmed) {
      return res.status(400).json({
        error: 'Receipt has already been confirmed for this item.',
      });
    }

    item.claimantReceiptConfirmed = true;
    item.claimantReceiptAt = new Date();
    await item.save();

    return res.json({ item: item.toPublicJSON() });
  } catch {
    return res.status(500).json({ error: 'Failed to confirm item receipt.' });
  }
});

export default router;
