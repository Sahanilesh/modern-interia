/** Draft / Published pill used in admin lists. */
export default function StatusBadge({ status }) {
  const published = status === 'published';
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[0.65rem] font-medium tracking-[0.16em] uppercase ${
        published ? 'bg-emerald-50 text-emerald-800' : 'bg-sand/70 text-stone'
      }`}
    >
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${published ? 'bg-emerald-600' : 'bg-taupe'}`} />
      {published ? 'Published' : 'Draft'}
    </span>
  );
}
