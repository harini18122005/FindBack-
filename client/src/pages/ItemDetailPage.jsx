import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ItemStatusBadge from '../components/ItemStatusBadge.jsx';
import {
  confirmClaimReceipt,
  confirmItemHandover,
  fetchClaimStatus,
  fetchItemById,
  fetchItemClaims,
  reviewClaim,
  submitClaim,
} from '../services/api.js';

function formatDate(value) {
  if (!value) return 'Unknown date';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'Unknown date';
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatDateTime(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function ClaimStatusBadge({ status }) {
  const styles = {
    Pending: 'bg-amber-50 text-amber-900 border-amber-200',
    Approved: 'bg-[#E8F7F5] text-[#0F766E] border-[#159B8A]/35',
    Rejected: 'bg-[#FDF0ED] text-[#B94B37] border-[#F28B76]/50',
  };
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${
        styles[status] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {status}
    </span>
  );
}

function getSavedReviewCode(itemId) {
  try {
    const saved = JSON.parse(localStorage.getItem('findback_review_codes') || '{}');
    return saved[itemId] || '';
  } catch {
    return '';
  }
}

function getSavedClaimId(itemId) {
  try {
    const saved = JSON.parse(localStorage.getItem('findback_my_claims') || '{}');
    return saved[itemId] || '';
  } catch {
    return '';
  }
}

export default function ItemDetailPage() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [matches, setMatches] = useState([]);
  const [claimSummary, setClaimSummary] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [imgError, setImgError] = useState(false);

  // Claim submission & lookup state
  const [claimForm, setClaimForm] = useState({
    claimantName: '',
    claimantContact: '',
    description: '',
  });
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [claimError, setClaimError] = useState('');
  const [myClaim, setMyClaim] = useState(null);
  const [lookupClaimId, setLookupClaimId] = useState('');
  const [lookupError, setLookupError] = useState('');

  // Finder review state
  const [reviewCode, setReviewCode] = useState(() => getSavedReviewCode(id));
  const [unlocked, setUnlocked] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [privateDetails, setPrivateDetails] = useState('');
  const [claims, setClaims] = useState([]);
  const [rejectionReasons, setRejectionReasons] = useState({});
  const [actionLoadingId, setActionLoadingId] = useState('');
  const [handoverLoading, setHandoverLoading] = useState(false);
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [receiptError, setReceiptError] = useState('');

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchItemById(id);
      setItem(data.item);
      setMatches(data.matches || []);
      setClaimSummary(
        data.claimSummary || { total: 0, pending: 0, approved: 0, rejected: 0 }
      );
    } catch (err) {
      setError(err.message || 'Unable to load item details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  const loadMyClaimStatus = useCallback(
    async (explicitId = '') => {
      const targetId = explicitId || getSavedClaimId(id);
      if (!targetId) {
        setMyClaim(null);
        return;
      }
      try {
        const data = await fetchClaimStatus(targetId);
        if (data.claim?.itemId === id) {
          setMyClaim(data.claim);
          setLookupError('');
        } else if (explicitId) {
          setLookupError('This claim ID does not belong to the current item.');
        }
      } catch (err) {
        if (explicitId) {
          setLookupError(err.message || 'Claim ID not found.');
        } else {
          setMyClaim(null);
        }
      }
    },
    [id]
  );

  useEffect(() => {
    setUnlocked(false);
    setClaims([]);
    setPrivateDetails('');
    setReviewError('');
    setClaimError('');
    setLookupError('');
    setReceiptError('');
    setImgError(false);
    setReviewCode(getSavedReviewCode(id));
    loadDetail();
    loadMyClaimStatus();
  }, [id, loadDetail, loadMyClaimStatus]);

  const handleClaimSubmit = async (e) => {
    e.preventDefault();
    setClaimError('');

    if (
      !claimForm.claimantName.trim() ||
      !claimForm.claimantContact.trim() ||
      !claimForm.description.trim()
    ) {
      setClaimError('Please enter your name, contact information, and ownership explanation.');
      return;
    }

    setClaimSubmitting(true);
    try {
      const data = await submitClaim(id, {
        claimantName: claimForm.claimantName.trim(),
        claimantContact: claimForm.claimantContact.trim(),
        description: claimForm.description.trim(),
      });
      setMyClaim(data.claim);
      try {
        const saved = JSON.parse(localStorage.getItem('findback_my_claims') || '{}');
        saved[id] = data.claim._id;
        localStorage.setItem('findback_my_claims', JSON.stringify(saved));
      } catch {
        // Ignore storage failure
      }
      setClaimForm({ claimantName: '', claimantContact: '', description: '' });
      await loadDetail();
      if (unlocked && reviewCode.trim()) {
        const reviewData = await fetchItemClaims(id, reviewCode.trim());
        setClaims(reviewData.claims || []);
      }
    } catch (err) {
      setClaimError(err.message || 'Failed to submit ownership claim.');
    } finally {
      setClaimSubmitting(false);
    }
  };

  const handleLookupClaim = async (e) => {
    e.preventDefault();
    const targetId = lookupClaimId.trim();
    if (!targetId) return;
    try {
      const saved = JSON.parse(localStorage.getItem('findback_my_claims') || '{}');
      saved[id] = targetId;
      localStorage.setItem('findback_my_claims', JSON.stringify(saved));
    } catch {
      // Ignore storage failure
    }
    await loadMyClaimStatus(targetId);
  };

  const handleUnlockReview = async (e) => {
    e?.preventDefault();
    setReviewError('');
    const code = reviewCode.trim().toUpperCase();
    if (!code) {
      setReviewError('Please enter the finder review code.');
      return;
    }

    setReviewLoading(true);
    try {
      const data = await fetchItemClaims(id, code);
      setPrivateDetails(data.privateDetails || '');
      setClaims(data.claims || []);
      setUnlocked(true);
    } catch (err) {
      setUnlocked(false);
      setReviewError(err.message || 'Invalid review code.');
    } finally {
      setReviewLoading(false);
    }
  };

  const handleClaimDecision = async (claimId, status) => {
    setReviewError('');
    setActionLoadingId(claimId);
    try {
      const data = await reviewClaim(claimId, {
        status,
        rejectionReason: status === 'Rejected' ? rejectionReasons[claimId] || '' : '',
        reviewCode: reviewCode.trim().toUpperCase(),
      });
      setClaims((prev) => prev.map((c) => (c._id === claimId ? data.claim : c)));
      setItem((prev) => (prev ? { ...prev, status: data.itemStatus } : prev));
      await loadDetail();
      await loadMyClaimStatus();
    } catch (err) {
      setReviewError(err.message || 'Failed to update claim.');
    } finally {
      setActionLoadingId('');
    }
  };

  const handleConfirmHandover = async () => {
    setReviewError('');
    setHandoverLoading(true);
    try {
      const data = await confirmItemHandover(id, reviewCode.trim().toUpperCase());
      setItem(data.item);
      await loadDetail();
    } catch (err) {
      setReviewError(err.message || 'Failed to confirm item handover.');
    } finally {
      setHandoverLoading(false);
    }
  };

  const handleConfirmReceipt = async () => {
    if (!myClaim?._id) return;
    setReceiptError('');
    setReceiptLoading(true);
    try {
      const data = await confirmClaimReceipt(myClaim._id);
      setItem(data.item);
      await loadDetail();
    } catch (err) {
      setReceiptError(err.message || 'Failed to confirm item receipt.');
    } finally {
      setReceiptLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <div className="h-96 animate-pulse rounded-3xl border border-[#E5E1D5] bg-white/70" />
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div
          role="alert"
          className="rounded-2xl border border-[#F28B76]/50 bg-[#FDF0ED] p-8 text-center text-sm text-[#9F3A28]"
        >
          <p className="font-bold">{error || 'Item not found.'}</p>
          <div className="mt-4 flex justify-center gap-3">
            <button
              type="button"
              onClick={loadDetail}
              className="rounded-xl bg-[#172B3A] px-4 py-2 text-xs font-bold text-white hover:bg-[#223E53]"
            >
              Retry
            </button>
            <Link
              to="/browse"
              className="rounded-xl border border-[#D8D3C6] bg-white px-4 py-2 text-xs font-bold text-[#172B3A] hover:bg-[#F8F7F2]"
            >
              Back to Listings
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isLost = item.type === 'lost';
  const oppositeLabel = isLost ? 'Found' : 'Lost';
  const hasPhoto = Boolean(item.imageUrl && !imgError);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Link
        to="/browse"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#159B8A] transition-colors hover:text-[#172B3A]"
      >
        &larr; Back to Browse Items
      </Link>

      <article className="mt-4 overflow-hidden rounded-3xl border border-[#E5E1D5] bg-white shadow-[0_10px_32px_-12px_rgba(23,43,58,0.12)]">
        <div className="grid md:grid-cols-12">
          <div className="border-b border-[#EFECE3] md:col-span-5 md:border-r md:border-b-0">
            {hasPhoto ? (
              <img
                src={item.imageUrl}
                alt={item.itemName}
                className="h-full max-h-96 w-full object-cover"
                onError={() => setImgError(true)}
              />
            ) : (
              <div
                className={`flex h-full min-h-64 flex-col items-center justify-center p-8 ${
                  isLost
                    ? 'bg-gradient-to-br from-[#FDF1EE] via-[#F8F7F2] to-[#FCE3DD]'
                    : 'bg-gradient-to-br from-[#EAF7F5] via-[#F8F7F2] to-[#DCEFEB]'
                }`}
              >
                <div
                  className={`flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-sm ${
                    isLost ? 'text-[#B94B37]' : 'text-[#159B8A]'
                  }`}
                >
                  <svg
                    className="h-8 w-8"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.8}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                    />
                  </svg>
                </div>
                <span className="mt-3 text-xs font-bold uppercase tracking-widest text-[#627482]">
                  {item.category}
                </span>
              </div>
            )}
          </div>

          <div className="p-6 sm:p-8 md:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                  isLost
                    ? 'bg-[#FDF0ED] text-[#B94B37] ring-1 ring-[#F28B76]/50'
                    : 'bg-[#E8F7F5] text-[#0F766E] ring-1 ring-[#159B8A]/35'
                }`}
              >
                {isLost ? 'Lost' : 'Found'}
              </span>
              <ItemStatusBadge status={item.status} />
              <span className="inline-flex rounded-full bg-[#F8F7F2] px-3 py-1 text-xs font-semibold text-[#172B3A] ring-1 ring-[#E5E1D5]">
                {item.category}
              </span>
              <span className="inline-flex rounded-full bg-[#F8F7F2] px-3 py-1 text-xs font-semibold text-[#627482] ring-1 ring-[#E5E1D5]">
                Claims: {claimSummary.total}
              </span>
            </div>

            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#172B3A] sm:text-3xl">
              {item.itemName}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#4E606E] sm:text-base">
              {item.description}
            </p>

            <dl className="mt-6 grid gap-4 rounded-2xl border border-[#EFECE3] bg-[#F8F7F2] p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold text-[#627482]">Campus Location</dt>
                <dd className="mt-0.5 font-bold text-[#172B3A]">{item.location}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-[#627482]">
                  Date {isLost ? 'Lost' : 'Found'}
                </dt>
                <dd className="mt-0.5 font-bold text-[#172B3A]">{formatDate(item.date)}</dd>
              </div>
            </dl>

            <div className="mt-4 rounded-xl border border-[#159B8A]/25 bg-[#E8F7F5]/65 p-3.5 text-xs text-[#172B3A]">
              <span className="font-bold text-[#0F766E]">Privacy Protection:</span>{' '}
              {item.hasPrivateDetails
                ? 'Private identifying details are stored securely and shown only inside Finder Claim Review.'
                : 'No private identifying details were attached. Manual verification remains available during handover.'}
            </div>

            <div className="mt-4 rounded-xl border border-[#E5E1D5] bg-[#F8F7F2] p-4 text-xs text-[#4E606E]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[#172B3A]">Return &amp; Handover Status</span>
                <ItemStatusBadge status={item.status} />
              </div>
              {item.status === 'returned' ? (
                <div className="mt-2 space-y-1 text-[#0F766E]">
                  <p>
                    Physical handover confirmed on{' '}
                    <strong>{formatDateTime(item.returnedAt || item.finderHandoverAt)}</strong>.
                  </p>
                  <p className="text-[#4E606E]">
                    {item.claimantReceiptConfirmed
                      ? `Claimant receipt confirmed on ${formatDateTime(item.claimantReceiptAt)}.`
                      : 'Awaiting optional claimant receipt confirmation.'}
                  </p>
                </div>
              ) : item.status === 'claimed' ? (
                <div className="mt-2 space-y-1">
                  <p>
                    A claim has been approved. Pending finder handover confirmation to mark as
                    Returned.
                  </p>
                  {item.claimantReceiptConfirmed ? (
                    <p className="font-semibold text-[#0F766E]">
                      Claimant receipt recorded on {formatDateTime(item.claimantReceiptAt)}.
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="mt-2">
                  Currently Open for potential matches and ownership claims.
                </p>
              )}
            </div>
          </div>
        </div>
      </article>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#E5E1D5] bg-white p-6 shadow-[0_6px_22px_-8px_rgba(23,43,58,0.08)]">
          <h2 className="text-lg font-extrabold text-[#172B3A]">Submit Ownership Claim</h2>
          <p className="mt-1 text-xs leading-relaxed text-[#4E606E]">
            Your contact info stays hidden from public listings and is visible only to the finder
            during claim review.
          </p>

          {myClaim ? (
            <div className="mt-4 rounded-xl border border-[#E5E1D5] bg-[#F8F7F2] p-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#172B3A]">Tracked Claim Status</span>
                <ClaimStatusBadge status={myClaim.status} />
              </div>
              <p className="mt-1 font-mono text-[11px] text-[#627482]">ID: {myClaim._id}</p>
              {myClaim.status === 'Rejected' && myClaim.rejectionReason ? (
                <p className="mt-2 text-xs font-medium text-[#B94B37]">
                  Reason: {myClaim.rejectionReason}
                </p>
              ) : null}
              {myClaim.status === 'Approved' ? (
                <div className="mt-3 border-t border-[#E5E1D5] pt-3">
                  {receiptError ? (
                    <p className="mb-2 text-xs font-medium text-[#B94B37]">{receiptError}</p>
                  ) : null}
                  {item.claimantReceiptConfirmed ? (
                    <p className="text-xs font-bold text-[#0F766E]">
                      Receipt confirmed on {formatDateTime(item.claimantReceiptAt)}.
                    </p>
                  ) : (
                    <button
                      type="button"
                      disabled={receiptLoading}
                      onClick={handleConfirmReceipt}
                      className="rounded-xl bg-[#159B8A] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#118072] disabled:opacity-60"
                    >
                      {receiptLoading ? 'Confirming...' : 'Confirm Item Receipt'}
                    </button>
                  )}
                </div>
              ) : null}
              <button
                type="button"
                onClick={() => loadMyClaimStatus()}
                className="mt-2.5 block text-xs font-bold text-[#159B8A] hover:text-[#172B3A]"
              >
                Refresh claim status
              </button>
            </div>
          ) : null}

          <form onSubmit={handleLookupClaim} className="mt-4 flex gap-2">
            <input
              type="text"
              value={lookupClaimId}
              onChange={(e) => setLookupClaimId(e.target.value)}
              placeholder="Track existing claim by ID (optional)"
              aria-label="Track existing claim by ID"
              className="flex-1 rounded-xl border border-[#D8D3C6] bg-[#F8F7F2]/60 px-3 py-2 font-mono text-xs text-[#172B3A] placeholder-[#8A96A3] focus:border-[#159B8A] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl border border-[#D8D3C6] bg-white px-3 py-2 text-xs font-bold text-[#172B3A] hover:bg-[#F8F7F2]"
            >
              Check
            </button>
          </form>
          {lookupError ? (
            <p className="mt-1.5 text-xs font-medium text-[#B94B37]">{lookupError}</p>
          ) : null}

          {item.status === 'returned' ? (
            <p className="mt-4 rounded-xl border border-[#E5E1D5] bg-[#F8F7F2] p-4 text-sm text-[#4E606E]">
              This item has been marked as Returned and is closed for new claims.
            </p>
          ) : (
            <form onSubmit={handleClaimSubmit} className="mt-5 space-y-4 border-t border-[#EFECE3] pt-4" noValidate>
              {claimError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-[#F28B76]/50 bg-[#FDF0ED] px-3.5 py-2.5 text-xs font-medium text-[#9F3A28]"
                >
                  {claimError}
                </div>
              ) : null}

              <div>
                <label htmlFor="claimantName" className="block text-xs font-bold text-[#172B3A]">
                  Your Name <span className="text-[#B94B37]">*</span>
                </label>
                <input
                  id="claimantName"
                  type="text"
                  required
                  value={claimForm.claimantName}
                  onChange={(e) =>
                    setClaimForm((prev) => ({ ...prev, claimantName: e.target.value }))
                  }
                  placeholder="e.g., Meera Nair"
                  className="mt-1 w-full rounded-xl border border-[#D8D3C6] bg-[#F8F7F2]/50 px-3.5 py-2 text-sm text-[#172B3A] focus:border-[#159B8A] focus:bg-white focus:ring-2 focus:ring-[#159B8A]/20 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="claimantContact"
                  className="block text-xs font-bold text-[#172B3A]"
                >
                  Contact Info (Email or Phone) <span className="text-[#B94B37]">*</span>
                </label>
                <input
                  id="claimantContact"
                  type="text"
                  required
                  value={claimForm.claimantContact}
                  onChange={(e) =>
                    setClaimForm((prev) => ({ ...prev, claimantContact: e.target.value }))
                  }
                  placeholder="e.g., meera@campus.edu / 98765xxxxx"
                  className="mt-1 w-full rounded-xl border border-[#D8D3C6] bg-[#F8F7F2]/50 px-3.5 py-2 text-sm text-[#172B3A] focus:border-[#159B8A] focus:bg-white focus:ring-2 focus:ring-[#159B8A]/20 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="claimDescription"
                  className="block text-xs font-bold text-[#172B3A]"
                >
                  Why does this item belong to you? <span className="text-[#B94B37]">*</span>
                </label>
                <textarea
                  id="claimDescription"
                  rows={3}
                  required
                  value={claimForm.description}
                  onChange={(e) =>
                    setClaimForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="Share identifying details, unique marks, or contents for manual verification."
                  className="mt-1 w-full rounded-xl border border-[#D8D3C6] bg-[#F8F7F2]/50 px-3.5 py-2 text-sm text-[#172B3A] focus:border-[#159B8A] focus:bg-white focus:ring-2 focus:ring-[#159B8A]/20 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={claimSubmitting}
                className="w-full rounded-xl bg-[#172B3A] px-4 py-2.5 text-sm font-bold text-white shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#223E53] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {claimSubmitting ? 'Submitting Claim...' : 'Submit Claim'}
              </button>
            </form>
          )}
        </section>

        <section className="rounded-2xl border border-[#E5E1D5] bg-white p-6 shadow-[0_6px_22px_-8px_rgba(23,43,58,0.08)]">
          <h2 className="text-lg font-extrabold text-[#172B3A]">Finder Claim Review</h2>
          <p className="mt-1 text-xs leading-relaxed text-[#4E606E]">
            Enter the item&apos;s review code to inspect private identifying details and manually
            approve, reject, or confirm handover.
          </p>

          <form onSubmit={handleUnlockReview} className="mt-4 flex gap-2">
            <input
              type="text"
              value={reviewCode}
              onChange={(e) => setReviewCode(e.target.value)}
              placeholder="Review code (e.g., DEMO22)"
              aria-label="Finder review code"
              className="flex-1 rounded-xl border border-[#D8D3C6] bg-[#F8F7F2]/60 px-3.5 py-2 font-mono text-sm uppercase text-[#172B3A] focus:border-[#159B8A] focus:bg-white focus:ring-2 focus:ring-[#159B8A]/20 focus:outline-none"
            />
            <button
              type="submit"
              disabled={reviewLoading}
              className="rounded-xl bg-[#172B3A] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#223E53] disabled:opacity-60"
            >
              {reviewLoading ? 'Loading...' : unlocked ? 'Refresh' : 'Unlock'}
            </button>
          </form>

          {reviewError ? (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-[#F28B76]/50 bg-[#FDF0ED] px-3.5 py-2.5 text-xs font-medium text-[#9F3A28]"
            >
              {reviewError}
            </div>
          ) : null}

          {unlocked ? (
            <div className="mt-5 space-y-4">
              <div className="rounded-xl border border-[#159B8A]/30 bg-[#E8F7F5] p-4 text-xs text-[#172B3A]">
                <p className="font-bold text-[#0F766E]">
                  Private Identifying Details (Finder View Only)
                </p>
                <p className="mt-1 leading-relaxed text-[#172B3A]">
                  {privateDetails || 'No private details provided for this report.'}
                </p>
              </div>

              {item.status === 'returned' ? (
                <div className="rounded-xl border border-[#159B8A]/35 bg-[#E8F7F5] p-4 text-xs text-[#0F766E]">
                  <p className="font-bold">Item Marked as Returned</p>
                  <p className="mt-1">
                    Physical handover confirmed on{' '}
                    {formatDateTime(item.returnedAt || item.finderHandoverAt)}.
                  </p>
                </div>
              ) : claims.some((c) => c.status === 'Approved') ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
                  <p className="font-bold">Ready for Physical Handover</p>
                  <p className="mt-1 text-amber-900">
                    After verifying the owner in person, confirm handover to mark the item as
                    Returned.
                  </p>
                  <button
                    type="button"
                    disabled={handoverLoading}
                    onClick={handleConfirmHandover}
                    className="mt-3 w-full rounded-xl bg-[#159B8A] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#118072] disabled:opacity-60"
                  >
                    {handoverLoading
                      ? 'Confirming Handover...'
                      : 'Confirm Physical Handover & Mark Returned'}
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-[#E5E1D5] bg-[#F8F7F2] p-3 text-xs text-[#4E606E]">
                  Approve a claim before confirming physical handover.
                </div>
              )}

              {claims.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#D8D3C6] p-6 text-center text-xs text-[#627482]">
                  No ownership claims submitted yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {claims.map((claim) => (
                    <div
                      key={claim._id}
                      className="rounded-xl border border-[#E5E1D5] bg-[#F8F7F2]/80 p-4 text-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-bold text-[#172B3A]">{claim.claimantName}</p>
                          <p className="text-xs text-[#4E606E]">
                            Contact: {claim.claimantContact}
                          </p>
                        </div>
                        <ClaimStatusBadge status={claim.status} />
                      </div>

                      <p className="mt-2 text-xs leading-relaxed text-[#334155]">
                        {claim.description}
                      </p>

                      {claim.status === 'Rejected' && claim.rejectionReason ? (
                        <p className="mt-2 text-xs font-medium text-[#B94B37]">
                          Rejection reason: {claim.rejectionReason}
                        </p>
                      ) : null}

                      {item.status !== 'returned' ? (
                        <div className="mt-3 space-y-2 border-t border-[#E5E1D5] pt-3">
                          <input
                            type="text"
                            value={rejectionReasons[claim._id] ?? ''}
                            onChange={(e) =>
                              setRejectionReasons((prev) => ({
                                ...prev,
                                [claim._id]: e.target.value,
                              }))
                            }
                            placeholder="Optional rejection reason..."
                            className="w-full rounded-lg border border-[#D8D3C6] bg-white px-3 py-1.5 text-xs text-[#172B3A] focus:border-[#159B8A] focus:outline-none"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={actionLoadingId === claim._id}
                              onClick={() => handleClaimDecision(claim._id, 'Approved')}
                              className="flex-1 rounded-lg bg-[#159B8A] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#118072] disabled:opacity-60"
                            >
                              {actionLoadingId === claim._id ? 'Saving...' : 'Approve'}
                            </button>
                            <button
                              type="button"
                              disabled={actionLoadingId === claim._id}
                              onClick={() => handleClaimDecision(claim._id, 'Rejected')}
                              className="flex-1 rounded-lg bg-[#E76F51] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#D45A3D] disabled:opacity-60"
                            >
                              {actionLoadingId === claim._id ? 'Saving...' : 'Reject'}
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </section>
      </div>

      <section className="mt-10">
        <div>
          <h2 className="text-xl font-extrabold text-[#172B3A]">
            Potential {oppositeLabel} Matches
          </h2>
          <p className="text-sm text-[#4E606E]">
            Suggested {oppositeLabel.toLowerCase()} reports matched by category, keywords, and
            campus location.
          </p>
        </div>

        {matches.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-[#D8D3C6] bg-white p-8 text-center text-sm text-[#4E606E]">
            No potential {oppositeLabel.toLowerCase()} matches found yet. Check back as new campus
            reports are submitted.
          </div>
        ) : (
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            {matches.map(({ item: match, score, reasons }) => (
              <div
                key={match._id}
                className="flex flex-col justify-between rounded-2xl border border-[#E5E1D5] bg-white p-5 shadow-[0_6px_22px_-8px_rgba(23,43,58,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                        match.type === 'lost'
                          ? 'bg-[#FDF0ED] text-[#B94B37]'
                          : 'bg-[#E8F7F5] text-[#0F766E]'
                      }`}
                    >
                      {match.type}
                    </span>
                    <span className="rounded-full bg-[#172B3A] px-2.5 py-0.5 text-xs font-bold text-white">
                      {score}% Match
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-bold text-[#172B3A]">{match.itemName}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-[#4E606E]">{match.description}</p>
                  <p className="mt-2 text-xs text-[#627482]">
                    {match.location} · {formatDate(match.date)}
                  </p>

                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {reasons.map((reason) => (
                      <li
                        key={reason}
                        className="rounded-md bg-[#F8F7F2] px-2 py-0.5 text-[11px] font-semibold text-[#172B3A] ring-1 ring-[#E5E1D5]"
                      >
                        {reason}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 border-t border-[#EFECE3] pt-3">
                  <Link
                    to={`/items/${match._id}`}
                    className="text-xs font-bold text-[#159B8A] hover:text-[#172B3A]"
                  >
                    Inspect {oppositeLabel} Item &rarr;
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
