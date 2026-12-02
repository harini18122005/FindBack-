const STATUS_CONFIG = {
  open: {
    label: 'Open',
    pill: 'bg-[#EEF2F6] text-[#172B3A] border-[#CBD5E1]',
    dot: 'bg-[#172B3A]',
  },
  claimed: {
    label: 'Claimed',
    pill: 'bg-amber-50 text-amber-900 border-amber-200',
    dot: 'bg-amber-500',
  },
  returned: {
    label: 'Returned',
    pill: 'bg-[#E8F7F5] text-[#0F766E] border-[#159B8A]/35',
    dot: 'bg-[#159B8A]',
  },
};

export default function ItemStatusBadge({ status = 'open' }) {
  const normalized = String(status).toLowerCase();
  const cfg = STATUS_CONFIG[normalized] || STATUS_CONFIG.open;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}
