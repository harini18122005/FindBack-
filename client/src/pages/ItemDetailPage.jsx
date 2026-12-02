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
    Pending: 'bg-amber-50 text-amber-800 border-amber-200',
    Approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Rejected: 'bg-rose-50 text-rose-800 border-rose-200',
  };
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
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

  // Claim submission state
  const [claimForm, setClaimForm] = useState({
    claimantName: '',
    claimantContact: '',
    description: '',
  });
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [claimError, setClaimError] = useState('');
  const [myClaim, setMyClaim] = useState(null);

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

  const loadMyClaimStatus = useCallback(async () => {
    const savedId = getSavedClaimId(id);
    if (!savedId) {
      setMyClaim(null);
      return;
    }
    try {
      const data = await fetchClaimStatus(savedId);
      setMyClaim(data.claim);
    } catch {
      setMyClaim(null);
    }
  }, [id]);

  useEffect(() => {
    setUnlocked(false);
    setClaims([]);
    setPrivateDetails('');
    setReviewError('');
    setClaimError('');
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
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading item details and potential matches...
        </div>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-800"
        >
          <p className="font-semibold">{error || 'Item not found.'}</p>
          <div className="mt-4 flex justify-center gap-3">
            <button
              type="button"
              onClick={loadDetail}
              className="rounded-lg bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
            >
              Retry
            </button>
            <Link
              to="/browse"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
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

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link to="/browse" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
        &larr; Back to Listings
      </Link>

      <article className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.itemName}
            className="max-h-80 w-full border-b border-slate-100 object-cover"
          />
        ) : null}

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${
                isLost ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              {isLost ? 'Lost' : 'Found'}
            </span>
            <ItemStatusBadge status={item.status} />
            <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
              {item.category}
            </span>
            <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
              Claims: {claimSummary.total}
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-bold text-slate-900 sm:text-3xl">{item.itemName}</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-700 sm:text-base">
            {item.description}
          </p>

          <dl className="mt-6 grid gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-slate-500">Campus Location</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{item.location}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">
                Date {isLost ? 'Lost' : 'Found'}
              </dt>
              <dd className="mt-0.5 font-medium text-slate-900">{formatDate(item.date)}</dd>
            </div>
          </dl>

          <div className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 text-xs text-indigo-900">
            <span className="font-semibold">Privacy Protection:</span>{' '}
            {item.hasPrivateDetails
              ? 'Private identifying details are stored securely and hidden from public view. They are revealed only inside Finder Claim Review.'
              : 'No private identifying details were attached to this report. Manual verification remains available during handover.'}
          </div>

          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-slate-900">Return &amp; Handover Tracking</span>
              <ItemStatusBadge status={item.status} />
            </div>
            {item.status === 'returned' ? (
              <div className="mt-2 space-y-1 text-emerald-900">
                <p>
                  Handover confirmed on{' '}
                  <strong>{formatDateTime(item.returnedAt || item.finderHandoverAt)}</strong>.
                </p>
                <p className="text-slate-600">
                  {item.claimantReceiptConfirmed
                    ? `Claimant receipt confirmed on ${formatDateTime(item.claimantReceiptAt)}.`
                    : 'Awaiting optional claimant receipt confirmation.'}
                </p>
              </div>
            ) : item.status === 'claimed' ? (
              <div className="mt-2 space-y-1 text-slate-600">
                <p>
                  A claim has been approved. Pending physical handover confirmation from the finder
                  to mark this item as Returned.
                </p>
                {item.claimantReceiptConfirmed ? (
                  <p className="text-emerald-800">
                    Claimant receipt recorded on {formatDateTime(item.claimantReceiptAt)}.
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="mt-2 text-slate-600">
                Item is currently Open for potential matches and ownership claims.
              </p>
            )}
          </div>
        </div>
      </article>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900">Submit Ownership Claim</h2>
          <p className="mt-1 text-xs text-slate-600">
            Your contact information is hidden from public listings and shown only to the item
            finder during claim review.
          </p>

          {myClaim ? (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-800">Your Latest Claim</span>
                <ClaimStatusBadge status={myClaim.status} />
              </div>
              {myClaim.status === 'Rejected' && myClaim.rejectionReason ? (
                <p className="mt-2 text-xs text-rose-700">
                  Reason: {myClaim.rejectionReason}
                </p>
              ) : null}
              {myClaim.status === 'Approved' ? (
                <div className="mt-3 border-t border-slate-200 pt-3">
                  {receiptError ? (
                    <p className="mb-2 text-xs text-rose-700">{receiptError}</p>
                  ) : null}
                  {item.claimantReceiptConfirmed ? (
                    <p className="text-xs font-medium text-emerald-700">
                      Receipt confirmed on {formatDateTime(item.claimantReceiptAt)}.
                    </p>
                  ) : (
                    <button
                      type="button"
                      disabled={receiptLoading}
                      onClick={handleConfirmReceipt}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {receiptLoading ? 'Confirming...' : 'Confirm Item Receipt'}
                    </button>
                  )}
                </div>
              ) : null}
              <button
                type="button"
                onClick={loadMyClaimStatus}
                className="mt-2 block text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Refresh status
              </button>
            </div>
          ) : null}

          {item.status === 'returned' ? (
            <p className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
              This item has already been returned and is closed for new claims.
            </p>
          ) : (
            <form onSubmit={handleClaimSubmit} className="mt-4 space-y-4" noValidate>
              {claimError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
                >
                  {claimError}
                </div>
              ) : null}

              <div>
                <label
                  htmlFor="claimantName"
                  className="block text-xs font-medium text-slate-700"
                >
                  Your Name <span className="text-rose-600">*</span>
                </label>
                <input
                  id="claimantName"
                  type="text"
                  required
                  value={claimForm.claimantName}
                  onChange={(e) =>
                    setClaimForm((prev) => ({ ...prev, claimantName: e.target.value }))
                  }
                  placeholder="e.g., Ananya Sharma"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="claimantContact"
                  className="block text-xs font-medium text-slate-700"
                >
                  Contact Info (Email or Phone) <span className="text-rose-600">*</span>
                </label>
                <input
                  id="claimantContact"
                  type="text"
                  required
                  value={claimForm.claimantContact}
                  onChange={(e) =>
                    setClaimForm((prev) => ({ ...prev, claimantContact: e.target.value }))
                  }
                  placeholder="e.g., ananya@campus.edu / 98765xxxxx"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="claimDescription"
                  className="block text-xs font-medium text-slate-700"
                >
                  Why does this item belong to you? <span className="text-rose-600">*</span>
                </label>
                <textarea
                  id="claimDescription"
                  rows={3}
                  required
                  value={claimForm.description}
                  onChange={(e) =>
                    setClaimForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="Share identifying details, unique marks, contents, or context for manual verification."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={claimSubmitting}
                className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {claimSubmitting ? 'Submitting Claim...' : 'Submit Claim'}
              </button>
            </form>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900">Finder Claim Review</h2>
          <p className="mt-1 text-xs text-slate-600">
            Enter the item&apos;s review code to inspect private identifying details and manually
            approve or reject claims.
          </p>

          <form onSubmit={handleUnlockReview} className="mt-4 flex gap-2">
            <input
              type="text"
              value={reviewCode}
              onChange={(e) => setReviewCode(e.target.value)}
              placeholder="Review code (e.g., A3F91C)"
              aria-label="Finder review code"
              className="flex-1 rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm uppercase text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
            <button
              type="submit"
              disabled={reviewLoading}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {reviewLoading ? 'Loading...' : unlocked ? 'Refresh' : 'Unlock'}
            </button>
          </form>

          {reviewError ? (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
            >
              {reviewError}
            </div>
          ) : null}

          {unlocked ? (
            <div className="mt-5 space-y-4">
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 text-xs text-indigo-950">
                <p className="font-semibold">Private Identifying Details (Finder View Only)</p>
                <p className="mt-1 text-indigo-900">
                  {privateDetails || 'No private details provided for this report.'}
                </p>
              </div>

              {item.status === 'returned' ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
                  <p className="font-semibold">Item Marked as Returned</p>
                  <p className="mt-1">
                    Physical handover confirmed on{' '}
                    {formatDateTime(item.returnedAt || item.finderHandoverAt)}.
                  </p>
                </div>
              ) : claims.some((c) => c.status === 'Approved') ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
                  <p className="font-semibold">Ready for Physical Handover</p>
                  <p className="mt-1 text-amber-900">
                    Once you verify the owner in person and hand over the item, confirm handover to
                    mark it as Returned.
                  </p>
                  <button
                    type="button"
                    disabled={handoverLoading}
                    onClick={handleConfirmHandover}
                    className="mt-3 w-full rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {handoverLoading
                      ? 'Confirming Handover...'
                      : 'Confirm Physical Handover & Mark Returned'}
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                  Approve a claim before confirming physical handover.
                </div>
              )}

              {claims.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                  No ownership claims submitted yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {claims.map((claim) => (
                    <div
                      key={claim._id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-900">{claim.claimantName}</p>
                          <p className="text-xs text-slate-600">
                            Contact: {claim.claimantContact}
                          </p>
                        </div>
                        <ClaimStatusBadge status={claim.status} />
                      </div>

                      <p className="mt-2 text-xs leading-relaxed text-slate-700">
                        {claim.description}
                      </p>

                      {claim.status === 'Rejected' && claim.rejectionReason ? (
                        <p className="mt-2 text-xs text-rose-700">
                          Rejection reason: {claim.rejectionReason}
                        </p>
                      ) : null}

                      {item.status !== 'returned' ? (
                        <div className="mt-3 space-y-2 border-t border-slate-200 pt-3">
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
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={actionLoadingId === claim._id}
                              onClick={() => handleClaimDecision(claim._id, 'Approved')}
                              className="flex-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                            >
                              {actionLoadingId === claim._id ? 'Saving...' : 'Approve'}
                            </button>
                            <button
                              type="button"
                              disabled={actionLoadingId === claim._id}
                              onClick={() => handleClaimDecision(claim._id, 'Rejected')}
                              className="flex-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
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

      <section className="mt-8">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Potential {oppositeLabel} Matches</h2>
          <p className="text-sm text-slate-600">
            Suggested {oppositeLabel.toLowerCase()} reports matched by category, keywords, and
            campus location.
          </p>
        </div>

        {matches.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
            No potential {oppositeLabel.toLowerCase()} matches found yet. Check back as new campus
            reports are submitted.
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {matches.map(({ item: match, score, reasons }) => (
              <div
                key={match._id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${
                        match.type === 'lost'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {match.type}
                    </span>
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                      Match Score: {score}%
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-semibold text-slate-900">{match.itemName}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-slate-600">{match.description}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    Location: {match.location} · {formatDate(match.date)}
                  </p>

                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {reasons.map((reason) => (
                      <li
                        key={reason}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {reason}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3">
                  <Link
                    to={`/items/${match._id}`}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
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
