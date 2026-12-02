import { Router } from 'express';
import mongoose from 'mongoose';
import { getDatabaseStatus } from '../config/db.js';
import Item, { ITEM_CATEGORIES, ITEM_TYPES } from '../models/Item.js';
import { findPotentialMatches } from '../utils/matching.js';

const router = Router();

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
      .select('-privateDetails')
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

    const item = await Item.findById(id).select('-privateDetails').lean();
    if (!item) {
      return res.status(404).json({ error: 'Item not found.' });
    }

    const oppositeType = item.type === 'lost' ? 'found' : 'lost';
    const candidates = await Item.find({
      type: oppositeType,
      status: { $ne: 'returned' },
    })
      .select('-privateDetails')
      .sort({ createdAt: -1 })
      .lean();

    const matches = findPotentialMatches(item, candidates);

    return res.json({ item, matches });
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
      status: 'open',
    });

    return res.status(201).json({ item: item.toPublicJSON() });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const firstError = Object.values(error.errors)[0]?.message || 'Validation error.';
      return res.status(400).json({ error: firstError });
    }
    return res.status(500).json({ error: 'Failed to create item report.' });
  }
});

export default router;
