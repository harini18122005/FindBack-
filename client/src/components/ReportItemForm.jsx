import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CAMPUS_LOCATIONS, ITEM_CATEGORIES } from '../constants/itemOptions.js';
import { createItem } from '../services/api.js';

const initialForm = {
  itemName: '',
  category: ITEM_CATEGORIES[0],
  location: '',
  date: new Date().toISOString().split('T')[0],
  description: '',
  imageUrl: '',
  privateDetails: '',
};

export default function ReportItemForm({ type }) {
  const isLost = type === 'lost';
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdResult, setCreatedResult] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleCopyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setCopiedCode(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setCreatedResult(null);

    if (!form.itemName.trim() || !form.location.trim() || !form.description.trim() || !form.date) {
      setError('Please complete all required fields.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await createItem({
        type,
        itemName: form.itemName.trim(),
        category: form.category,
        location: form.location.trim(),
        date: form.date,
        description: form.description.trim(),
        imageUrl: form.imageUrl.trim(),
        privateDetails: form.privateDetails.trim(),
      });
      if (data.reviewCode && data.item?._id) {
        try {
          const saved = JSON.parse(localStorage.getItem('findback_review_codes') || '{}');
          saved[data.item._id] = data.reviewCode;
          localStorage.setItem('findback_review_codes', JSON.stringify(saved));
        } catch {
          // Ignore storage unavailability
        }
      }
      setCreatedResult(data);
      setForm({
        ...initialForm,
        date: new Date().toISOString().split('T')[0],
      });
    } catch (err) {
      setError(err.message || 'Unable to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[#E5E1D5] bg-white p-6 shadow-[0_8px_28px_-10px_rgba(23,43,58,0.10)] sm:p-8"
      noValidate
    >
      {error ? (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-[#F28B76]/60 bg-[#FDF0ED] px-4 py-3 text-sm font-medium text-[#9F3A28]"
        >
          {error}
        </div>
      ) : null}

      {createdResult?.item ? (
        <div
          role="status"
          className="mb-6 rounded-2xl border border-[#159B8A]/35 bg-[#E8F7F5] p-5 text-sm text-[#172B3A]"
        >
          <p className="font-bold text-[#0F766E]">
            {isLost ? 'Lost' : 'Found'} item &ldquo;{createdResult.item.itemName}&rdquo; reported
            successfully.
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#35505E]">
            Your public listing is live in the campus feed while private identifying details stay
            hidden.
          </p>

          {createdResult.reviewCode ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#159B8A]/30 bg-white px-4 py-3 text-xs">
              <div>
                <span className="font-semibold text-[#4E606E]">Finder Review Code: </span>
                <strong className="font-mono text-sm tracking-wider text-[#172B3A]">
                  {createdResult.reviewCode}
                </strong>
                <p className="mt-0.5 text-[11px] text-[#627482]">
                  Keep this code to unlock private details, review claims, and confirm handover.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopyCode(createdResult.reviewCode)}
                className="rounded-lg border border-[#E5E1D5] bg-[#F8F7F2] px-3 py-1.5 font-semibold text-[#172B3A] transition-colors hover:bg-[#ECE9DF]"
              >
                {copiedCode ? 'Copied' : 'Copy Code'}
              </button>
            </div>
          ) : null}

          <div className="mt-4 flex flex-wrap gap-4 text-xs font-bold">
            <Link
              to={`/items/${createdResult.item._id}`}
              className="text-[#0F766E] underline hover:text-[#172B3A]"
            >
              View item &amp; potential matches &rarr;
            </Link>
            <Link to="/browse" className="text-[#172B3A] underline hover:text-[#159B8A]">
              Browse all listings &rarr;
            </Link>
          </div>
        </div>
      ) : null}

      <div className="space-y-7">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#172B3A]">
            1. Item Details
          </h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="itemName" className="block text-sm font-semibold text-[#172B3A]">
                Item Name <span className="text-[#B94B37]">*</span>
              </label>
              <input
                id="itemName"
                name="itemName"
                type="text"
                required
                maxLength={120}
                value={form.itemName}
                onChange={handleChange}
                placeholder={
                  isLost ? 'e.g., Brown Leather Wallet' : 'e.g., Blue Insulated Water Bottle'
                }
                className="mt-1.5 w-full rounded-xl border border-[#D8D3C6] bg-[#F8F7F2]/50 px-3.5 py-2.5 text-sm text-[#172B3A] placeholder-[#8A96A3] focus:border-[#159B8A] focus:bg-white focus:ring-2 focus:ring-[#159B8A]/20 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="category" className="block text-sm font-semibold text-[#172B3A]">
                Category <span className="text-[#B94B37]">*</span>
              </label>
              <select
                id="category"
                name="category"
                value={form.category}
                onChange={handleChange}
                className="mt-1.5 w-full rounded-xl border border-[#D8D3C6] bg-[#F8F7F2]/50 px-3.5 py-2.5 text-sm text-[#172B3A] focus:border-[#159B8A] focus:bg-white focus:ring-2 focus:ring-[#159B8A]/20 focus:outline-none"
              >
                {ITEM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="date" className="block text-sm font-semibold text-[#172B3A]">
                Date {isLost ? 'Lost' : 'Found'} <span className="text-[#B94B37]">*</span>
              </label>
              <input
                id="date"
                name="date"
                type="date"
                required
                value={form.date}
                onChange={handleChange}
                className="mt-1.5 w-full rounded-xl border border-[#D8D3C6] bg-[#F8F7F2]/50 px-3.5 py-2.5 text-sm text-[#172B3A] focus:border-[#159B8A] focus:bg-white focus:ring-2 focus:ring-[#159B8A]/20 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="border-t border-[#EFECE3] pt-6">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#172B3A]">
            2. Location &amp; Public Description
          </h2>
          <div className="mt-3 grid gap-4">
            <div>
              <label htmlFor="location" className="block text-sm font-semibold text-[#172B3A]">
                Campus Location <span className="text-[#B94B37]">*</span>
              </label>
              <input
                id="location"
                name="location"
                type="text"
                list="campus-locations"
                required
                maxLength={120}
                value={form.location}
                onChange={handleChange}
                placeholder="Select or type location (e.g., Central Library, 2nd Floor)"
                className="mt-1.5 w-full rounded-xl border border-[#D8D3C6] bg-[#F8F7F2]/50 px-3.5 py-2.5 text-sm text-[#172B3A] placeholder-[#8A96A3] focus:border-[#159B8A] focus:bg-white focus:ring-2 focus:ring-[#159B8A]/20 focus:outline-none"
              />
              <datalist id="campus-locations">
                {CAMPUS_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-semibold text-[#172B3A]">
                Public Description <span className="text-[#B94B37]">*</span>
              </label>
              <textarea
                id="description"
                name="description"
                rows={3}
                required
                maxLength={1000}
                value={form.description}
                onChange={handleChange}
                placeholder="Describe visible traits (color, material, size). Do not include ID numbers or secret marks here."
                className="mt-1.5 w-full rounded-xl border border-[#D8D3C6] bg-[#F8F7F2]/50 px-3.5 py-2.5 text-sm text-[#172B3A] placeholder-[#8A96A3] focus:border-[#159B8A] focus:bg-white focus:ring-2 focus:ring-[#159B8A]/20 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="imageUrl" className="block text-sm font-semibold text-[#172B3A]">
                Photo URL <span className="text-xs font-normal text-[#627482]">(Optional)</span>
              </label>
              <input
                id="imageUrl"
                name="imageUrl"
                type="url"
                value={form.imageUrl}
                onChange={handleChange}
                placeholder="https://example.com/item-photo.jpg"
                className="mt-1.5 w-full rounded-xl border border-[#D8D3C6] bg-[#F8F7F2]/50 px-3.5 py-2.5 text-sm text-[#172B3A] placeholder-[#8A96A3] focus:border-[#159B8A] focus:bg-white focus:ring-2 focus:ring-[#159B8A]/20 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#159B8A]/30 bg-[#EAF7F5]/70 p-5">
          <label htmlFor="privateDetails" className="block text-sm font-bold text-[#172B3A]">
            3. Private Identifying Details{' '}
            <span className="text-xs font-semibold text-[#0F766E]">(Hidden from public view)</span>
          </label>
          <p className="mt-1 text-xs leading-relaxed text-[#35505E]">
            Never shown on public listings or search results. Used only inside Finder Claim Review
            for manual ownership verification.
          </p>
          <textarea
            id="privateDetails"
            name="privateDetails"
            rows={2}
            maxLength={500}
            value={form.privateDetails}
            onChange={handleChange}
            placeholder={
              isLost
                ? 'e.g., Last 4 digits of campus ID, inner pocket card, sticker or engraving'
                : 'e.g., Name on card inside wallet, unique scratch, key tag number'
            }
            className="mt-2.5 w-full rounded-xl border border-[#159B8A]/35 bg-white px-3.5 py-2.5 text-sm text-[#172B3A] placeholder-[#8A96A3] focus:border-[#159B8A] focus:ring-2 focus:ring-[#159B8A]/20 focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-7 flex flex-wrap items-center justify-end gap-3 border-t border-[#EFECE3] pt-5">
        <Link
          to="/browse"
          className="rounded-xl border border-[#D8D3C6] bg-white px-4 py-2.5 text-sm font-semibold text-[#445664] transition-colors hover:bg-[#F8F7F2]"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={submitting}
          className={`inline-flex items-center rounded-xl px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-60 ${
            isLost
              ? 'bg-[#172B3A] hover:-translate-y-0.5 hover:bg-[#223E53]'
              : 'bg-[#159B8A] hover:-translate-y-0.5 hover:bg-[#118072]'
          }`}
        >
          {submitting
            ? 'Submitting...'
            : isLost
              ? 'Submit Lost Report'
              : 'Submit Found Report'}
        </button>
      </div>
    </form>
  );
}
