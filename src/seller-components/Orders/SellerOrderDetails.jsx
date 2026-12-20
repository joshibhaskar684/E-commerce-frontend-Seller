"use client";

import CopyButton from "@/components/Admin/shared/CopyButton";
import {
    cancelSellerOrder,
    getSellerOrderDetails,
    updateSellerOrderStatus,
} from "@/redux-store/authstore/order/action";
import {
    AlertCircle,
    AlertTriangle,
    ArrowLeft,
    Ban,
    Check,
    CreditCard,
    History,
    Loader2,
    MapPin,
    Package,
    Phone,
    RefreshCw,
    RotateCcw,
    Users,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import CancelOrderModal from "./CancelOrderModal";
import OrderStatusBadge from "./OrderStatusBadge";
import AccessDenied from "./AccessDenied";
import { OrderDetailsSkeleton } from "./Skeletons";
import UpdateStatusModal from "./UpdateStatusModal";
import useSessionRedirect from "./useSessionRedirect";
import {
    PROGRESS_STEPS,
    actionFor,
    formatDateTime,
    formatMoney,
    fullAddress,
    humanize,
    isAwaitingOnlinePayment,
    itemImage,
    orderLabel,
    paymentMeta,
    paymentMethodLabel,
    progressIndex,
    splitActions,
    statusMeta,
} from "./utils";

const ROLE_LABELS = { USER: "Customer", SELLER: "You", ADMIN: "Admin", SYSTEM: "System" };

export default function SellerOrderDetails({ orderId }) {
    const dispatch = useDispatch();
    const redirectIfSessionEnded = useSessionRedirect();

    const { orderDetails, detailsLoading, detailsError, updatingId } = useSelector(
        (state) => state.orderReducer,
    );
    // The store may still hold a different order while this one loads
    const order = orderDetails?.id === orderId ? orderDetails : null;

    const [nextStatus, setNextStatus] = useState(null);
    const [cancelOpen, setCancelOpen] = useState(false);
    const [actionError, setActionError] = useState("");

    const load = useCallback(async () => {
        const result = await dispatch(getSellerOrderDetails({ orderId }));
        if (!result.success) redirectIfSessionEnded(result.error);
    }, [dispatch, orderId, redirectIfSessionEnded]);

    useEffect(() => {
        if (orderId) load();
    }, [orderId, load]);

    const history = useMemo(
        () =>
            [...(order?.statusHistory ?? [])].sort(
                (a, b) => new Date(b?.changedAt ?? 0) - new Date(a?.changedAt ?? 0),
            ),
        [order],
    );

    const handleResult = (result, close) => {
        if (result.success) {
            close();
            return;
        }
        if (!redirectIfSessionEnded(result.error)) setActionError(result.error.message);
    };

    const confirmStatus = async (remarks) => {
        const result = await dispatch(
            updateSellerOrderStatus({
                orderId,
                newStatus: nextStatus,
                remarks,
                successMessage: `${actionFor(order.orderStatus, nextStatus).label} done`,
            }),
        );
        handleResult(result, () => setNextStatus(null));
    };

    const confirmCancel = async (reason) => {
        const result = await dispatch(cancelSellerOrder({ orderId, reason }));
        handleResult(result, () => setCancelOpen(false));
    };

    /* ---------------------------------- states --------------------------------- */

    if (detailsError?.forbidden) return <AccessDenied message={detailsError.message} />;

    if (!order) {
        return (
            <Shell>
                {detailsError && !detailsLoading ? (
                    <LoadError error={detailsError} onRetry={load} />
                ) : (
                    <OrderDetailsSkeleton />
                )}
            </Shell>
        );
    }

    const busy = updatingId === order.id;
    const { primary, secondary } = splitActions(order);
    const payment = paymentMeta(order.paymentStatus);
    const address = order.addressSnapshot;
    const cancelEntry = history.find((entry) => entry.newStatus === "CANCELLED");
    const returnEntry = history.find((entry) => entry.newStatus === "RETURN_REQUESTED");

    return (
        <Shell>
            {/* Header */}
            <div className="flex flex-col gap-4 border-b border-zinc-200 pb-6 lg:flex-row lg:items-end lg:justify-between dark:border-zinc-800">
                <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Order {orderLabel(order)}</h1>
                        <CopyButton value={order.orderNumber || order.id} label="Copy order number" />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
                        <OrderStatusBadge status={order.orderStatus} />
                        {order.sharedOrder && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-zinc-200 px-2.5 py-0.5 text-xs font-medium dark:border-zinc-800">
                                <Users className="h-3.5 w-3.5" />
                                Shared order
                            </span>
                        )}
                        <span>Placed {formatDateTime(order.createdAt)}</span>
                    </div>
                </div>

                {!order.sharedOrder && (primary || order.cancellable) && (
                    <div className="flex flex-wrap gap-2">
                        {order.cancellable && (
                            <button
                                type="button"
                                onClick={() => {
                                    setActionError("");
                                    setCancelOpen(true);
                                }}
                                disabled={busy}
                                className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-red-300 px-4 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 disabled:opacity-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/30"
                            >
                                <Ban className="h-4 w-4" />
                                Cancel order
                            </button>
                        )}
                        {secondary.map((status) => {
                            const action = actionFor(order.orderStatus, status);
                            return (
                                <button
                                    key={status}
                                    type="button"
                                    onClick={() => {
                                        setActionError("");
                                        setNextStatus(status);
                                    }}
                                    disabled={busy}
                                    className={`inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 disabled:opacity-50 ${
                                        action.tone === "danger"
                                            ? "border-red-300 text-red-600 hover:bg-red-50 focus-visible:ring-red-500 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/30"
                                            : "border-zinc-300 hover:bg-zinc-100 focus-visible:ring-yellow-500 dark:border-zinc-700 dark:hover:bg-zinc-800"
                                    }`}
                                >
                                    {action.label}
                                </button>
                            );
                        })}
                        {primary && (
                            <button
                                type="button"
                                onClick={() => {
                                    setActionError("");
                                    setNextStatus(primary);
                                }}
                                disabled={busy}
                                className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-yellow-500 px-4 text-sm font-medium text-zinc-950 shadow-sm transition-colors hover:bg-yellow-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500 focus-visible:ring-offset-2 disabled:opacity-50"
                            >
                                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                                {actionFor(order.orderStatus, primary).label}
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* Notices */}
            {order.sharedOrder && (
                <Notice tone="neutral" icon={Users} title="This order includes items from other sellers">
                    Only your items are shown. Because the order status covers every seller&apos;s items, it is
                    managed by the marketplace and you can&apos;t change it here.
                </Notice>
            )}
            {order.orderStatus === "PLACED" && isAwaitingOnlinePayment(order) && (
                <Notice tone="warning" icon={AlertTriangle} title="Payment not confirmed yet">
                    The customer chose {paymentMethodLabel(order.paymentMethod)} and the payment is{" "}
                    {payment.label.toLowerCase()}. Wait for it to go through before you ship.
                </Notice>
            )}
            {order.orderStatus === "CANCELLED" && (
                <Notice tone="danger" icon={Ban} title={`Cancelled ${cancelEntry ? `by ${roleLabel(cancelEntry.updatedByRole).toLowerCase()}` : ""}`}>
                    {cancelEntry?.remarks || "No reason was given."}
                </Notice>
            )}
            {order.orderStatus === "RETURN_REQUESTED" && (
                <Notice tone="warning" icon={RotateCcw} title="The customer asked to return this order">
                    {returnEntry?.remarks ? `Reason: ${returnEntry.remarks}` : "No reason was given."} Approve the
                    return, or reject it with an explanation.
                </Notice>
            )}

            {/* Progress */}
            {order.orderStatus !== "CANCELLED" && <Progress status={order.orderStatus} />}

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    {/* Items */}
                    <Card title="Your items" icon={Package}>
                        <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
                            {(order.items ?? []).map((item, index) => {
                                const image = itemImage(item);
                                const unit = Number(item.price);
                                const original = Number(item.originalPrice);
                                const lineTotal = item.subtotal ?? (Number.isFinite(unit) ? unit * (item.quantity ?? 0) : null);
                                return (
                                    <li key={item.id ?? `${item.productId}-${index}`} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                                        <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-800">
                                            {image ? (
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img src={image} alt={item.productName ?? ""} className="h-full w-full object-cover" />
                                            ) : (
                                                <Package className="h-5 w-5 text-zinc-400" />
                                            )}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <Link
                                                href={`/seller/products/${encodeURIComponent(item.productId)}`}
                                                className="line-clamp-2 font-medium hover:underline"
                                            >
                                                {item.productName ?? "Product"}
                                            </Link>
                                            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                                                {item.color && <>Colour: {item.color} · </>}
                                                Qty {item.quantity ?? 0} × {formatMoney(item.price)}
                                                {Number.isFinite(original) && original > unit && (
                                                    <span className="ml-1 line-through">{formatMoney(original)}</span>
                                                )}
                                            </p>
                                        </div>
                                        <p className="shrink-0 font-medium tabular-nums">{formatMoney(lineTotal)}</p>
                                    </li>
                                );
                            })}
                        </ul>
                        <div className="mt-4 flex items-center justify-between border-t border-zinc-200 pt-4 dark:border-zinc-800">
                            <span className="text-sm text-zinc-500 dark:text-zinc-400">
                                {order.itemCount ?? 0} {order.itemCount === 1 ? "unit" : "units"}
                                {order.sharedOrder && " · your items only"}
                            </span>
                            <span className="text-lg font-semibold tabular-nums">{formatMoney(order.sellerSubtotal)}</span>
                        </div>
                    </Card>

                    {/* Activity */}
                    <Card title="Order activity" icon={History}>
                        {history.length === 0 ? (
                            <p className="text-sm text-zinc-500 dark:text-zinc-400">No status changes recorded yet.</p>
                        ) : (
                            <ol className="relative space-y-5 border-l border-zinc-200 pl-5 dark:border-zinc-800">
                                {history.map((entry, index) => (
                                    <li key={entry.id ?? index} className="relative">
                                        <span
                                            className={`absolute -left-[26px] top-1 h-3 w-3 rounded-full ring-4 ring-background ${statusMeta(entry.newStatus).dot}`}
                                            aria-hidden="true"
                                        />
                                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                            <span className="text-sm font-medium">{statusMeta(entry.newStatus).label}</span>
                                            <span className="text-xs text-zinc-500 dark:text-zinc-400">
                                                by {roleLabel(entry.updatedByRole)} · {formatDateTime(entry.changedAt)}
                                            </span>
                                        </div>
                                        {entry.remarks && (
                                            <p className="mt-1 whitespace-pre-line text-sm text-zinc-600 dark:text-zinc-300">{entry.remarks}</p>
                                        )}
                                    </li>
                                ))}
                            </ol>
                        )}
                    </Card>
                </div>

                <div className="space-y-6">
                    {/* Delivery */}
                    <Card title="Deliver to" icon={MapPin}>
                        {address ? (
                            <div className="space-y-3 text-sm">
                                <div className="flex items-center gap-2">
                                    <p className="font-medium">{address.fullName || "Customer"}</p>
                                    {address.addressType && (
                                        <span className="rounded border border-zinc-200 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                                            {humanize(address.addressType)}
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-start gap-2">
                                    <p className="flex-1 leading-relaxed text-zinc-600 dark:text-zinc-300">{fullAddress(address)}</p>
                                    <CopyButton value={fullAddress(address)} label="Copy address" />
                                </div>
                                {[address.phoneNumber, address.alternatePhoneNumber].filter(Boolean).map((phone) => (
                                    <a
                                        key={phone}
                                        href={`tel:${phone}`}
                                        className="flex items-center gap-2 text-zinc-600 hover:text-foreground dark:text-zinc-300"
                                    >
                                        <Phone className="h-3.5 w-3.5 text-zinc-400" />
                                        {phone}
                                    </a>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-zinc-500 dark:text-zinc-400">No delivery address on this order.</p>
                        )}
                    </Card>

                    {/* Payment */}
                    <Card title="Payment" icon={CreditCard}>
                        <dl className="space-y-2 text-sm">
                            <Row label="Method" value={paymentMethodLabel(order.paymentMethod)} />
                            <Row label="Status" value={<span className={`font-medium ${payment.tone}`}>{payment.label}</span>} />
                            <Row label="Your items" value={formatMoney(order.sellerSubtotal)} />
                        </dl>
                    </Card>

                    {/* Reference */}
                    <Card title="Details">
                        <dl className="space-y-2 text-sm">
                            <Row
                                label="Order ID"
                                value={
                                    <span className="flex items-center gap-1">
                                        <span className="max-w-[140px] truncate font-mono text-xs">{order.id}</span>
                                        <CopyButton value={order.id} label="Copy order ID" />
                                    </span>
                                }
                            />
                            <Row label="Placed" value={formatDateTime(order.createdAt)} />
                            <Row label="Last updated" value={formatDateTime(order.updatedAt)} />
                        </dl>
                    </Card>
                </div>
            </div>

            <UpdateStatusModal
                key={nextStatus ? `status-${nextStatus}` : "status-closed"}
                open={Boolean(nextStatus)}
                order={order}
                nextStatus={nextStatus}
                loading={busy}
                error={actionError}
                onClose={() => setNextStatus(null)}
                onConfirm={confirmStatus}
            />

            <CancelOrderModal
                key={cancelOpen ? `cancel-${order.id}` : "cancel-closed"}
                open={cancelOpen}
                order={order}
                loading={busy}
                error={actionError}
                onClose={() => setCancelOpen(false)}
                onConfirm={confirmCancel}
            />
        </Shell>
    );
}

const roleLabel = (role) => ROLE_LABELS[role] ?? (role ? humanize(role) : "System");

function Shell({ children }) {
    return (
        <div className="hide-scrollbar min-h-screen w-full overflow-y-auto text-foreground">
            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6 md:p-10">
                <Link
                    href="/seller/orders"
                    className="inline-flex items-center gap-1.5 text-sm text-zinc-500 transition-colors hover:text-foreground dark:text-zinc-400"
                >
                    <ArrowLeft className="h-4 w-4" />
                    All orders
                </Link>
                {children}
            </div>
        </div>
    );
}

function Progress({ status }) {
    const isReturn = ["RETURN_REQUESTED", "RETURN_APPROVED", "RETURNED"].includes(status);
    // A return starts after delivery, so every delivery step is complete
    const reached = isReturn ? PROGRESS_STEPS.length - 1 : progressIndex(status);
    if (reached < 0) return null;

    return (
        <div className="rounded-xl border border-zinc-200 p-4 sm:p-6 dark:border-zinc-800">
            <ol className="flex items-start">
                {PROGRESS_STEPS.map((step, index) => {
                    const done = index <= reached;
                    const upNext = index === reached + 1;
                    // Sub-steps (Processing, Out for delivery) show their own name on the step they belong to
                    const label = index === reached && step.key !== status && !isReturn ? statusMeta(status).label : step.label;
                    return (
                        <li key={step.key} className="flex flex-1 flex-col items-center last:flex-none sm:last:flex-1">
                            <div className="flex w-full items-center">
                                <span
                                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold ${
                                        done
                                            ? "border-yellow-500 bg-yellow-500 text-zinc-950"
                                            : upNext
                                              ? "border-yellow-500 bg-background text-yellow-600"
                                              : "border-zinc-200 bg-background text-zinc-400 dark:border-zinc-700"
                                    }`}
                                    aria-current={index === reached ? "step" : undefined}
                                >
                                    {done ? <Check className="h-4 w-4" /> : index + 1}
                                </span>
                                {index < PROGRESS_STEPS.length - 1 && (
                                    <span
                                        className={`mx-1 h-0.5 flex-1 rounded ${index < reached ? "bg-yellow-500" : "bg-zinc-200 dark:bg-zinc-700"}`}
                                        aria-hidden="true"
                                    />
                                )}
                            </div>
                            <span
                                className={`mt-2 w-full pr-2 text-[11px] font-medium sm:text-xs ${
                                    done ? "text-foreground" : upNext ? "text-yellow-700 dark:text-yellow-400" : "text-zinc-400"
                                }`}
                            >
                                {label}
                            </span>
                        </li>
                    );
                })}
            </ol>
        </div>
    );
}

function Card({ title, icon: Icon, children }) {
    return (
        <section className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold">
                {Icon && <Icon className="h-4 w-4 text-zinc-400" />}
                {title}
            </h2>
            {children}
        </section>
    );
}

function Row({ label, value }) {
    return (
        <div className="flex items-center justify-between gap-4">
            <dt className="text-zinc-500 dark:text-zinc-400">{label}</dt>
            <dd className="text-right">{value}</dd>
        </div>
    );
}

const NOTICE_TONES = {
    neutral: "border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-300",
    warning: "border-yellow-300 bg-yellow-50 text-yellow-900 dark:border-yellow-900/60 dark:bg-yellow-950/30 dark:text-yellow-200",
    danger: "border-red-200 bg-red-50 text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300",
};

function Notice({ tone, icon: Icon, title, children }) {
    return (
        <div className={`flex gap-3 rounded-xl border p-4 ${NOTICE_TONES[tone]}`}>
            <Icon className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="space-y-1 text-sm">
                <p className="font-medium">{title}</p>
                <p className="opacity-90">{children}</p>
            </div>
        </div>
    );
}

function LoadError({ error, onRetry }) {
    const notFound = error?.status === 404;
    return (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-zinc-200 px-4 py-16 text-center dark:border-zinc-800">
            <div className="rounded-full border border-zinc-200 p-3 dark:border-zinc-800">
                <AlertCircle className={`h-6 w-6 ${notFound ? "text-zinc-400" : "text-red-500"}`} />
            </div>
            <div className="space-y-1">
                <p className="text-sm font-medium">{notFound ? "Order not found" : "Couldn't load this order"}</p>
                <p className="mx-auto max-w-md text-[13px] text-zinc-500 dark:text-zinc-400">
                    {notFound
                        ? "It may not exist, or it doesn't contain any of your products."
                        : error?.message}
                </p>
            </div>
            <div className="flex gap-2">
                <Link
                    href="/seller/orders"
                    className="inline-flex h-9 items-center justify-center rounded-md border border-zinc-300 px-4 text-sm font-medium transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                >
                    Back to orders
                </Link>
                {!notFound && (
                    <button
                        type="button"
                        onClick={onRetry}
                        className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-yellow-500 px-4 text-sm font-medium text-zinc-950 transition-colors hover:bg-yellow-400"
                    >
                        <RefreshCw className="h-4 w-4" />
                        Try again
                    </button>
                )}
            </div>
        </div>
    );
}
