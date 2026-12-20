/**
 * Display rules for seller orders. Which actions are allowed is decided by the
 * backend (`allowedNextStatuses`, `cancellable`); this file only names and
 * colours them.
 */

export const STATUS_META = {
    PLACED: {
        label: "New",
        badge: "border-yellow-300 bg-yellow-50 text-yellow-800 dark:border-yellow-800 dark:bg-yellow-950/40 dark:text-yellow-300",
        dot: "bg-yellow-500",
    },
    CONFIRMED: {
        label: "Confirmed",
        badge: "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300",
        dot: "bg-blue-500",
    },
    PROCESSING: {
        label: "Processing",
        badge: "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-300",
        dot: "bg-indigo-500",
    },
    PACKED: {
        label: "Packed",
        badge: "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-900 dark:bg-violet-950/40 dark:text-violet-300",
        dot: "bg-violet-500",
    },
    SHIPPED: {
        label: "Shipped",
        badge: "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300",
        dot: "bg-sky-500",
    },
    OUT_FOR_DELIVERY: {
        label: "Out for delivery",
        badge: "border-cyan-200 bg-cyan-50 text-cyan-700 dark:border-cyan-900 dark:bg-cyan-950/40 dark:text-cyan-300",
        dot: "bg-cyan-500",
    },
    DELIVERED: {
        label: "Delivered",
        badge: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300",
        dot: "bg-emerald-500",
    },
    CANCELLED: {
        label: "Cancelled",
        badge: "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300",
        dot: "bg-red-500",
    },
    RETURN_REQUESTED: {
        label: "Return requested",
        badge: "border-orange-300 bg-orange-50 text-orange-700 dark:border-orange-900 dark:bg-orange-950/40 dark:text-orange-300",
        dot: "bg-orange-500",
    },
    RETURN_APPROVED: {
        label: "Return approved",
        badge: "border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-900 dark:bg-orange-950/40 dark:text-orange-300",
        dot: "bg-orange-400",
    },
    RETURNED: {
        label: "Returned",
        badge: "border-zinc-300 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
        dot: "bg-zinc-400",
    },
};

const UNKNOWN_STATUS = {
    label: "Unknown",
    badge: "border-zinc-300 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400",
    dot: "bg-zinc-400",
};

export const statusMeta = (status) => STATUS_META[status] ?? { ...UNKNOWN_STATUS, label: status || "Unknown" };

/**
 * Tabs group statuses by what the seller has to do, not by the raw enum.
 * `statuses` is sent to the API as the filter.
 */
export const ORDER_FILTERS = [
    { key: "all", label: "All", statuses: [] },
    { key: "new", label: "New", statuses: ["PLACED"], blurb: "Waiting for you to confirm" },
    { key: "to_ship", label: "To ship", statuses: ["CONFIRMED", "PROCESSING", "PACKED"], blurb: "Confirmed, not yet shipped" },
    { key: "in_transit", label: "In transit", statuses: ["SHIPPED", "OUT_FOR_DELIVERY"], blurb: "On the way to the customer" },
    { key: "delivered", label: "Delivered", statuses: ["DELIVERED"] },
    { key: "returns", label: "Returns", statuses: ["RETURN_REQUESTED", "RETURN_APPROVED", "RETURNED"], blurb: "Return requests and returned orders" },
    { key: "cancelled", label: "Cancelled", statuses: ["CANCELLED"] },
];

export const normalizeFilter = (key) =>
    ORDER_FILTERS.some((filter) => filter.key === key) ? key : "all";

export const filterFor = (key) => ORDER_FILTERS.find((filter) => filter.key === key) ?? ORDER_FILTERS[0];

export const countForFilter = (filter, countsByStatus, totalOrders) => {
    if (!countsByStatus) return null;
    if (!filter.statuses.length) return totalOrders ?? 0;
    return filter.statuses.reduce((sum, status) => sum + (countsByStatus[status] ?? 0), 0);
};

/** Button wording for moving an order to `next` from `current`. */
export function actionFor(current, next) {
    if (current === "RETURN_REQUESTED" && next === "DELIVERED") {
        return {
            label: "Reject return",
            title: "Reject this return request?",
            description: "The order goes back to Delivered. Tell the customer why the return was rejected.",
            requiresRemarks: true,
            tone: "danger",
        };
    }

    const actions = {
        CONFIRMED: { label: "Confirm order", description: "You accept the order and will prepare it for shipping." },
        PROCESSING: { label: "Start processing", description: "Mark the order as being prepared." },
        PACKED: { label: "Mark as packed", description: "The items are packed and ready to hand to the courier." },
        SHIPPED: { label: "Mark as shipped", description: "The parcel has left with the courier. Add tracking details in the note if you have them." },
        OUT_FOR_DELIVERY: { label: "Out for delivery", description: "The courier is delivering the parcel today." },
        DELIVERED: { label: "Mark as delivered", description: "The customer has received the order." },
        RETURN_APPROVED: { label: "Approve return", description: "The customer can send the items back." },
        RETURNED: { label: "Mark as returned", description: "You have received the returned items." },
    };

    const action = actions[next] ?? { label: `Move to ${statusMeta(next).label}`, description: "" };
    return { title: `${action.label}?`, requiresRemarks: false, tone: "primary", ...action };
}

// The step a seller normally takes next; anything else allowed is a secondary option
const PRIMARY_NEXT = {
    PLACED: "CONFIRMED",
    CONFIRMED: "PACKED",
    PROCESSING: "PACKED",
    PACKED: "SHIPPED",
    SHIPPED: "OUT_FOR_DELIVERY",
    OUT_FOR_DELIVERY: "DELIVERED",
    RETURN_REQUESTED: "RETURN_APPROVED",
    RETURN_APPROVED: "RETURNED",
};

/** Splits the server's allowed statuses into one primary step and the rest. */
export function splitActions(order) {
    const allowed = Array.isArray(order?.allowedNextStatuses) ? order.allowedNextStatuses : [];
    const preferred = PRIMARY_NEXT[order?.orderStatus];
    const primary = allowed.includes(preferred) ? preferred : allowed[0] ?? null;
    return { primary, secondary: allowed.filter((status) => status !== primary) };
}

/** Fulfilment progress shown on the details page. */
export const PROGRESS_STEPS = [
    { key: "PLACED", label: "Placed" },
    { key: "CONFIRMED", label: "Confirmed", includes: ["PROCESSING"] },
    { key: "PACKED", label: "Packed" },
    { key: "SHIPPED", label: "Shipped", includes: ["OUT_FOR_DELIVERY"] },
    { key: "DELIVERED", label: "Delivered" },
];

export function progressIndex(status) {
    return PROGRESS_STEPS.findIndex((step) => step.key === status || step.includes?.includes(status));
}

export const PAYMENT_METHOD_LABELS = {
    COD: "Cash on delivery",
    UPI: "UPI",
    CREDIT_CARD: "Credit card",
    DEBIT_CARD: "Debit card",
    NET_BANKING: "Net banking",
    WALLET: "Wallet",
    EMI: "EMI",
};

export const paymentMethodLabel = (method) => PAYMENT_METHOD_LABELS[method] ?? (method ? humanize(method) : "Not set");

export function paymentMeta(status) {
    switch (status) {
        case "SUCCESS":
            return { label: "Paid", tone: "text-emerald-700 dark:text-emerald-400" };
        case "PENDING":
        case "CREATED":
        case "INITIATED":
        case "PROCESSING":
            return { label: "Pending", tone: "text-yellow-700 dark:text-yellow-400" };
        case "FAILED":
        case "EXPIRED":
        case "CANCELLED":
            return { label: humanize(status), tone: "text-red-700 dark:text-red-400" };
        case "REFUND_PENDING":
            return { label: "Refund pending", tone: "text-orange-700 dark:text-orange-400" };
        case "REFUNDED":
        case "PARTIALLY_REFUNDED":
            return { label: humanize(status), tone: "text-zinc-600 dark:text-zinc-400" };
        default:
            return { label: status ? humanize(status) : "Unknown", tone: "text-zinc-600 dark:text-zinc-400" };
    }
}

/** Online payment that has not gone through yet: the seller should not ship. */
export const isAwaitingOnlinePayment = (order) =>
    order?.paymentMethod && order.paymentMethod !== "COD" && order?.paymentStatus !== "SUCCESS";

export function humanize(value) {
    return String(value)
        .toLowerCase()
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

const currency = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
});

export function formatMoney(value) {
    const amount = Number(value);
    return Number.isFinite(amount) ? currency.format(amount) : "—";
}

function toDate(value) {
    if (value == null || value === "") return null;
    // Instants may arrive as ISO strings or as epoch seconds
    const date = typeof value === "number" ? new Date(value < 1e12 ? value * 1000 : value) : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value) {
    const date = toDate(value);
    return date
        ? date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
        : "—";
}

export function formatDateTime(value) {
    const date = toDate(value);
    return date
        ? date.toLocaleString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
              hour: "numeric",
              minute: "2-digit",
          })
        : "—";
}

export function timeAgo(value) {
    const date = toDate(value);
    if (!date) return "";
    const seconds = Math.round((Date.now() - date.getTime()) / 1000);
    if (seconds < 60) return "just now";
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} h ago`;
    const days = Math.round(hours / 24);
    if (days < 30) return `${days} d ago`;
    return formatDate(date);
}

export const customerName = (order) => order?.addressSnapshot?.fullName || "Customer";

export function cityLine(order) {
    const address = order?.addressSnapshot;
    return [address?.city, address?.state].filter(Boolean).join(", ");
}

export function fullAddress(address) {
    if (!address) return "";
    if (address.fullAddress) return address.fullAddress;
    return [
        address.houseNumber,
        address.street,
        address.landmark,
        address.city,
        address.district,
        address.state,
        address.pincode,
        address.country,
    ]
        .filter(Boolean)
        .join(", ");
}

export const itemImage = (item) =>
    Array.isArray(item?.productImages) && item.productImages.length ? item.productImages[0] : null;

export const orderLabel = (order) => order?.orderNumber || `#${String(order?.id ?? "").slice(-8)}`;
