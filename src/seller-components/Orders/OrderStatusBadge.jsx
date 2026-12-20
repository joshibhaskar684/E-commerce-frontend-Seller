import { statusMeta } from "./utils";

export default function OrderStatusBadge({ status, className = "" }) {
    const meta = statusMeta(status);
    return (
        <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badge} ${className}`}
        >
            <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
            {meta.label}
        </span>
    );
}
