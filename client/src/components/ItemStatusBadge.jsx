const STATUS_STYLES = {
  open: 'bg-sky-50 text-sky-800 border-sky-200',
  claimed: 'bg-amber-50 text-amber-800 border-amber-200',
  returned: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

const STATUS_LABELS = {
  open: 'Open',
  claimed: 'Claimed',
  returned: 'Returned',
};

export default function ItemStatusBadge({ status = 'open' }) {
  const normalized = String(status).toLowerCase();
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        STATUS_STYLES[normalized] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {STATUS_LABELS[normalized] || 'Open'}
    </span>
  );
}
