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

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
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
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
      noValidate
    >
      {error ? (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {error}
        </div>
      ) : null}

      {createdResult?.item ? (
        <div
          role="status"
          className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          <p className="font-semibold">
            {isLost ? 'Lost' : 'Found'} item &ldquo;{createdResult.item.itemName}&rdquo; reported
            successfully.
          </p>
          <p className="mt-1 text-emerald-800">
            Your report is now saved and visible in campus listings (private verification details
            remain hidden).
          </p>
          {createdResult.reviewCode ? (
            <p className="mt-2 rounded-lg border border-emerald-300 bg-white px-3 py-2 text-xs text-emerald-950">
              Finder Review Code:{' '}
              <strong className="font-mono text-sm tracking-wider">
                {createdResult.reviewCode}
              </strong>{' '}
              — keep this code to unlock private details and review submitted claims.
            </p>
          ) : null}
          <div className="mt-2 flex flex-wrap gap-4">
            <Link
              to={`/items/${createdResult.item._id}`}
              className="inline-block font-semibold text-emerald-900 underline hover:text-emerald-700"
            >
              View item &amp; matches &rarr;
            </Link>
            <Link
              to="/browse"
              className="inline-block font-semibold text-emerald-900 underline hover:text-emerald-700"
            >
              View all campus listings &rarr;
            </Link>
          </div>
        </div>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="itemName" className="block text-sm font-medium text-slate-700">
            Item Name <span className="text-rose-600">*</span>
          </label>
          <input
            id="itemName"
            name="itemName"
            type="text"
            required
            maxLength={120}
            value={form.itemName}
            onChange={handleChange}
            placeholder={isLost ? 'e.g., Blue Stainless Steel Water Bottle' : 'e.g., Black Leather Wallet'}
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="category" className="block text-sm font-medium text-slate-700">
            Category <span className="text-rose-600">*</span>
          </label>
          <select
            id="category"
            name="category"
            value={form.category}
            onChange={handleChange}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          >
            {ITEM_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="date" className="block text-sm font-medium text-slate-700">
            Date {isLost ? 'Lost' : 'Found'} <span className="text-rose-600">*</span>
          </label>
          <input
            id="date"
            name="date"
            type="date"
            required
            value={form.date}
            onChange={handleChange}
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="location" className="block text-sm font-medium text-slate-700">
            Campus Location <span className="text-rose-600">*</span>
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
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
          <datalist id="campus-locations">
            {CAMPUS_LOCATIONS.map((loc) => (
              <option key={loc} value={loc} />
            ))}
          </datalist>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="description" className="block text-sm font-medium text-slate-700">
            Public Description <span className="text-rose-600">*</span>
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            required
            maxLength={1000}
            value={form.description}
            onChange={handleChange}
            placeholder="General appearance visible to everyone (color, brand, size). Avoid sensitive numbers here."
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="imageUrl" className="block text-sm font-medium text-slate-700">
            Image URL <span className="text-xs font-normal text-slate-500">(Optional)</span>
          </label>
          <input
            id="imageUrl"
            name="imageUrl"
            type="url"
            value={form.imageUrl}
            onChange={handleChange}
            placeholder="https://example.com/item-photo.jpg"
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
        </div>

        <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 sm:col-span-2">
          <label htmlFor="privateDetails" className="block text-sm font-semibold text-indigo-950">
            Private Identifying Details{' '}
            <span className="text-xs font-normal text-indigo-700">(Hidden from public listings)</span>
          </label>
          <p className="mt-1 text-xs text-indigo-800">
            Stored separately and never shown publicly. Used only as supporting information during
            ownership claim review.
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
                ? 'e.g., Roll number, sticker inside cover, last 4 digits of ID, contents inside wallet'
                : 'e.g., Name on card, unique scratch/engraving, items inside bag'
            }
            className="mt-2 w-full rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-6 flex items-center justify-end gap-3">
        <Link
          to="/browse"
          className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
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
