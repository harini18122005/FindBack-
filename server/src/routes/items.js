import crypto from 'node:crypto';
import { Router } from 'express';
import mongoose from 'mongoose';
import { getDatabaseStatus } from '../config/db.js';
import Claim from '../models/Claim.js';
import Item, { ITEM_CATEGORIES, ITEM_TYPES } from '../models/Item.js';
import { findPotentialMatches } from '../utils/matching.js';

const router = Router();

function generateReviewCode() {
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function isValidHttpUrl(value) {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

router.use((_req, res, next) => {
  if (getDatabaseStatus() !== 'connected') {
    return res.status(503).json({
      error: 'Database is not connected. Please ensure MongoDB is running.',
    });
  }
  return next();
});

router.get('/', async (req, res) => {
  try {
    const filter = {};
    const { type, category, location, search, q } = req.query;

    if (type) {
      if (!ITEM_TYPES.includes(type)) {
        return res.status(400).json({ error: 'Invalid type filter. Expected lost or found.' });
      }
      filter.type = type;
    }

    if (category) {
      if (!ITEM_CATEGORIES.includes(category)) {
        return res.status(400).json({ error: 'Invalid category filter.' });
      }
      filter.category = category;
    }

    if (location && String(location).trim()) {
      filter.location = new RegExp(escapeRegex(String(location).trim()), 'i');
    }

    const keyword = String(search || q || '').trim();
    if (keyword) {
      const regex = new RegExp(escapeRegex(keyword), 'i');
      filter.$or = [{ itemName: regex }, { description: regex }];
    }

    const items = await Item.find(filter)
      .select('-privateDetails -reviewCode')
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ items });
  } catch {
    return res.status(500).json({ error: 'Failed to retrieve items.' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid item ID.' });
    }

    const item = await Item.findById(id).select('-privateDetails -reviewCode').lean();
    if (!item) {
      return res.status(404).json({ error: 'Item not found.' });
    }

    const oppositeType = item.type === 'lost' ? 'found' : 'lost';
    const [candidates, claims] = await Promise.all([
      Item.find({
        type: oppositeType,
        status: { $ne: 'returned' },
      })
        .select('-privateDetails -reviewCode')
        .sort({ createdAt: -1 })
        .lean(),
      Claim.find({ itemId: item._id }).select('status').lean(),
    ]);

    const matches = findPotentialMatches(item, candidates);
    const claimSummary = {
      total: claims.length,
      pending: claims.filter((c) => c.status === 'Pending').length,
      approved: claims.filter((c) => c.status === 'Approved').length,
      rejected: claims.filter((c) => c.status === 'Rejected').length,
    };

    return res.json({ item, matches, claimSummary });
  } catch {
    return res.status(500).json({ error: 'Failed to load item details.' });
  }
});

router.post('/', async (req, res) => {
  try {
    const {
      type,
      itemName,
      category,
      description,
      location,
      date,
      imageUrl = '',
      privateDetails = '',
    } = req.body ?? {};

    const errors = [];
    if (!ITEM_TYPES.includes(type)) {
      errors.push('Type must be either "lost" or "found".');
    }
    if (!itemName || !String(itemName).trim()) {
      errors.push('Item name is required.');
    }
    if (!ITEM_CATEGORIES.includes(category)) {
      errors.push('Please select a valid category.');
    }
    if (!description || !String(description).trim()) {
      errors.push('Description is required.');
    }
    if (!location || !String(location).trim()) {
      errors.push('Location is required.');
    }

    const parsedDate = date ? new Date(date) : null;
    if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
      errors.push('A valid date is required.');
    }

    const trimmedImageUrl = String(imageUrl || '').trim();
    if (!isValidHttpUrl(trimmedImageUrl)) {
      errors.push('Image URL must be a valid http:// or https:// URL.');
    }

    if (errors.length > 0) {
      return res.status(400).json({ error: errors[0], details: errors });
    }

    const trimmedPrivate = String(privateDetails || '').trim();
    const reviewCode = generateReviewCode();

    const item = await Item.create({
      type,
      itemName: String(itemName).trim(),
      category,
      description: String(description).trim(),
      location: String(location).trim(),
      date: parsedDate,
      imageUrl: trimmedImageUrl,
      privateDetails: trimmedPrivate,
      hasPrivateDetails: Boolean(trimmedPrivate),
      reviewCode,
      status: 'open',
    });

    return res.status(201).json({
      item: item.toPublicJSON(),
      reviewCode,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const firstError = Object.values(error.errors)[0]?.message || 'Validation error.';
      return res.status(400).json({ error: firstError });
    }
    return res.status(500).json({ error: 'Failed to create item report.' });
  }
});

router.post('/:id/claims', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid item ID.' });
    }

    const item = await Item.findById(id).select('_id status').lean();
    if (!item) {
      return res.status(404).json({ error: 'Item not found.' });
    }

    if (item.status === 'returned') {
      return res.status(400).json({ error: 'Claims cannot be submitted for a returned item.' });
    }

    const { claimantName, claimantContact, description } = req.body ?? {};
    const errors = [];
    if (!claimantName || !String(claimantName).trim()) {
      errors.push('Your name is required.');
    }
    if (!claimantContact || !String(claimantContact).trim()) {
      errors.push('Contact information is required.');
    }
    if (!description || !String(description).trim()) {
      errors.push('Please explain why this item belongs to you.');
    }

    if (errors.length > 0) {
      return res.status(400).json({ error: errors[0], details: errors });
    }

    // Claims always start Pending for manual finder review; never auto-rejected on mismatch.
    const claim = await Claim.create({
      itemId: item._id,
      claimantName: String(claimantName).trim(),
      claimantContact: String(claimantContact).trim(),
      description: String(description).trim(),
      status: 'Pending',
    });

    return res.status(201).json({
      claim: {
        _id: claim._id,
        itemId: claim.itemId,
        claimantName: claim.claimantName,
        status: claim.status,
        createdAt: claim.createdAt,
      },
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const firstError = Object.values(error.errors)[0]?.message || 'Validation error.';
      return res.status(400).json({ error: firstError });
    }
    return res.status(500).json({ error: 'Failed to submit ownership claim.' });
  }
});

router.get('/:id/claims', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid item ID.' });
    }

    const reviewCode = String(
      req.headers['x-review-code'] || req.query.reviewCode || ''
    )
      .trim()
      .toUpperCase();

    const item = await Item.findById(id).select('+privateDetails +reviewCode').lean();
    if (!item) {
      return res.status(404).json({ error: 'Item not found.' });
    }

    if (!item.reviewCode || reviewCode !== item.reviewCode) {
      return res.status(403).json({
        error: 'Valid finder review code is required to inspect private details and claims.',
      });
    }

    const claims = await Claim.find({ itemId: item._id }).sort({ createdAt: -1 }).lean();

    return res.json({
      privateDetails: item.privateDetails || '',
      claims,
    });
  } catch {
    return res.status(500).json({ error: 'Failed to load claims for review.' });
  }
});

router.post('/:id/handover', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid item ID.' });
    }

    const reviewCode = String(
      req.headers['x-review-code'] || req.body?.reviewCode || ''
    )
      .trim()
      .toUpperCase();

    const item = await Item.findById(id).select('+reviewCode');
    if (!item) {
      return res.status(404).json({ error: 'Item not found.' });
    }

    if (!item.reviewCode || reviewCode !== item.reviewCode) {
      return res.status(403).json({ error: 'Invalid review code for this item.' });
    }

    if (item.status === 'returned' || item.finderHandoverConfirmed) {
      return res.status(400).json({
        error: 'Handover has already been confirmed and the item is marked as Returned.',
      });
    }

    const approvedClaim = await Claim.findOne({
      itemId: item._id,
      status: 'Approved',
    }).lean();

    if (!approvedClaim) {
      return res.status(400).json({
        error: 'An approved claim is required before confirming handover.',
      });
    }

    const now = new Date();
    item.finderHandoverConfirmed = true;
    item.finderHandoverAt = now;
    item.returnedAt = now;
    item.status = 'returned';
    await item.save();

    return res.json({ item: item.toPublicJSON() });
  } catch {
    return res.status(500).json({ error: 'Failed to confirm item handover.' });
  }
});

export default router;
