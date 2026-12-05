import { CircleAlert, CircleCheck, TriangleAlert, X } from 'lucide-react';

const STYLES = {
  success: { box: 'border-emerald-600 bg-emerald-50 text-emerald-900', Icon: CircleCheck, role: 'status' },
  error: { box: 'border-red-600 bg-red-50 text-red-800', Icon: CircleAlert, role: 'alert' },
  warning: { box: 'border-amber-500 bg-amber-50 text-amber-900', Icon: TriangleAlert, role: 'status' },
};

/** Success / error / warning banner for admin pages. */
export default function AdminNotice({ type = 'success', children, onDismiss, className = '' }) {
  const { box, Icon, role } = STYLES[type] ?? STYLES.success;
  return (
    <div role={role} className={`flex items-start gap-3 border-l-2 px-4 py-3 text-sm ${box} ${className}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 leading-relaxed">{children}</div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} aria-label="Dismiss message" className="-my-1 -mr-1 flex h-8 w-8 shrink-0 items-center justify-center opacity-70 hover:opacity-100">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
