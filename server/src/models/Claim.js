import mongoose from 'mongoose';

export const CLAIM_STATUSES = ['Pending', 'Approved', 'Rejected'];

const claimSchema = new mongoose.Schema(
  {
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: [true, 'Item reference is required'],
      index: true,
    },
    claimantName: {
      type: String,
      required: [true, 'Claimant name is required'],
      trim: true,
      maxlength: [100, 'Name must be 100 characters or fewer'],
    },
    claimantContact: {
      type: String,
      required: [true, 'Contact information is required'],
      trim: true,
      maxlength: [150, 'Contact information must be 150 characters or fewer'],
    },
    description: {
      type: String,
      required: [true, 'Ownership explanation is required'],
      trim: true,
      maxlength: [1000, 'Explanation must be 1000 characters or fewer'],
    },
    status: {
      type: String,
      enum: CLAIM_STATUSES,
      default: 'Pending',
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
      maxlength: [400, 'Rejection reason must be 400 characters or fewer'],
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const Claim = mongoose.model('Claim', claimSchema);

export default Claim;
