import mongoose from 'mongoose';

export const ITEM_TYPES = ['lost', 'found'];
export const ITEM_STATUSES = ['open', 'claimed', 'returned'];
export const ITEM_CATEGORIES = [
  'ID Card',
  'Wallet',
  'Electronics',
  'Books & Notes',
  'Water Bottle',
  'Keys',
  'Accessories',
  'Other',
];

const itemSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ITEM_TYPES,
      required: [true, 'Item type (lost or found) is required'],
    },
    itemName: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      maxlength: [120, 'Item name must be 120 characters or fewer'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: ITEM_CATEGORIES,
        message: 'Invalid item category',
      },
    },
    description: {
      type: String,
      required: [true, 'Public description is required'],
      trim: true,
      maxlength: [1000, 'Description must be 1000 characters or fewer'],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: [120, 'Location must be 120 characters or fewer'],
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    privateDetails: {
      type: String,
      trim: true,
      default: '',
      select: false,
      maxlength: [500, 'Private details must be 500 characters or fewer'],
    },
    hasPrivateDetails: {
      type: Boolean,
      default: false,
    },
    reviewCode: {
      type: String,
      select: false,
      default: '',
    },
    status: {
      type: String,
      enum: ITEM_STATUSES,
      default: 'open',
    },
    finderHandoverConfirmed: {
      type: Boolean,
      default: false,
    },
    finderHandoverAt: {
      type: Date,
      default: null,
    },
    claimantReceiptConfirmed: {
      type: Boolean,
      default: false,
    },
    claimantReceiptAt: {
      type: Date,
      default: null,
    },
    returnedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

itemSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    _id: this._id,
    type: this.type,
    itemName: this.itemName,
    category: this.category,
    description: this.description,
    location: this.location,
    date: this.date,
    imageUrl: this.imageUrl,
    hasPrivateDetails: this.hasPrivateDetails,
    status: this.status,
    finderHandoverConfirmed: this.finderHandoverConfirmed,
    finderHandoverAt: this.finderHandoverAt,
    claimantReceiptConfirmed: this.claimantReceiptConfirmed,
    claimantReceiptAt: this.claimantReceiptAt,
    returnedAt: this.returnedAt,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

const Item = mongoose.model('Item', itemSchema);

export default Item;
