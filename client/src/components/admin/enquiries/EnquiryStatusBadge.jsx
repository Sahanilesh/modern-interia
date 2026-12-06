import { ENQUIRY_STATUS_OPTIONS } from '../../../config/enquiry.js';

const TONES = {
  new: { box: 'bg-gold/15 text-bronze', dot: 'bg-gold' },
  active: { box: 'bg-sky-50 text-sky-800', dot: 'bg-sky-600' },
  good: { box: 'bg-emerald-50 text-emerald-800', dot: 'bg-emerald-600' },
  muted: { box: 'bg-sand/70 text-stone', dot: 'bg-taupe' },
};

/** Enquiry status pill (New / Contacted / In progress / Converted / Closed). */
export default function EnquiryStatusBadge({ status }) {
  const option = ENQUIRY_STATUS_OPTIONS.find((o) => o.value === status);
  const tone = TONES[option?.tone] ?? TONES.muted;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[0.65rem] font-medium tracking-[0.16em] whitespace-nowrap uppercase ${tone.box}`}
    >
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
      {option?.label ?? status}
    </span>
  );
}
