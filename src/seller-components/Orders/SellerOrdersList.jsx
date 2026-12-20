"use client";

import { Pagination } from "@mui/material";
import {
    AlertCircle,
    CheckCircle2,
    Clock,
    IndianRupee,
    Package,
    RefreshCw,
    Search,
    ShoppingBag,
    Truck,
    X,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
    cancelSellerOrder,
    getSellerOrders,
    getSellerOrderStats,
    updateSellerOrderStatus,
} from "@/redux-store/authstore/order/action";
import AccessDenied from "./AccessDenied";
import CancelOrderModal from "./CancelOrderModal";
import OrderActions from "./OrderActions";
import OrderStatusBadge from "./OrderStatusBadge";
import { OrderRowsSkeleton, SummaryCardsSkeleton } from "./Skeletons";
import UpdateStatusModal from "./UpdateStatusModal";
import useSessionRedirect from "./useSessionRedirect";
import {
    ORDER_FILTERS,
    actionFor,
    cityLine,
    countForFilter,
    customerName,
    filterFor,
    formatDate,
    formatMoney,
    isAwaitingOnlinePayment,
    itemImage,
    normalizeFilter,
    orderLabel,
    paymentMeta,
    paymentMethodLabel,
    timeAgo,
} from "./utils";

const PAGE_SIZE = 10;

export const paginationSx = {
    "& .MuiPaginationItem-root": {
        color: "var(--foreground, #09090b)",
        borderRadius: "8px",
        "&:hover": { backgroundColor: "rgba(228, 228, 231, 0.5)" },
    },
    "& .Mui-selected": {
        backgroundColor: "#eab308 !important",
        color: "#09090b",
        fontWeight: 600,
    },
};

export default function SellerOrdersList() {
    const dispatch = useDispatch();
    const router = useRouter();
    const searchParams = useSearchParams();
    const redirectIfSessionEnded = useSessionRedirect();

    // Filter, page and search live in the URL so refresh, back and shared links keep them
    const activeFilter = normalizeFilter(searchParams.get("status"));
    const page = Math.max(Number(searchParams.get("page")) || 1, 1);
    const urlQuery = searchParams.get("q") ?? "";
    const filter = filterFor(activeFilter);

    const { orders, ordersLoading, ordersError, stats, statsLoading, updatingId } = useSelector(
        (state) => state.orderReducer,
    );

    const [query, setQuery] = useState(urlQuery);
    const [statusTarget, setStatusTarget] = useState(null); // { order, nextStatus }
    const [cancelTarget, setCancelTarget] = useState(null);
    const [actionError, setActionError] = useState("");

    const setParams = useCallback(
        (changes) => {
            const params = new URLSearchParams(searchParams.toString());
            Object.entries(changes).forEach(([key, value]) => {
                if (value === null || value === "" || value === undefined) params.delete(key);
                else params.set(key, String(value));
            });
            const qs = params.toString();
            router.replace(qs ? `/seller/orders?${qs}` : "/seller/orders", { scroll: false });
        },
        [router, searchParams],
    );

    /* ------------------------------- data loading ------------------------------ */

    const loadOrders = useCallback(async () => {
        const result = await dispatch(
            getSellerOrders({ pageno: page, pagesize: PAGE_SIZE, statuses: filter.statuses, search: urlQuery }),
        );
        if (!result.success) redirectIfSessionEnded(result.error);
    }, [dispatch, page, filter, urlQuery, redirectIfSessionEnded]);

    const loadStats = useCallback(async () => {
        const result = await dispatch(getSellerOrderStats());
        if (!result.success) redirectIfSessionEnded(result.error);
    }, [dispatch, redirectIfSessionEnded]);

    useEffect(() => {
        loadOrders();
    }, [loadOrders]);

    useEffect(() => {
        loadStats();
    }, [loadStats]);

    // Debounce typing into the URL; the URL change triggers the fetch
    useEffect(() => {
        if (query.trim() === urlQuery.trim()) return;
        const timer = setTimeout(() => setParams({ q: query.trim(), page: null }), 400);
        return () => clearTimeout(timer);
    }, [query, urlQuery, setParams]);

    // A cancel on the last page can leave it empty; step back instead of showing "no orders"
    useEffect(() => {
        if (ordersLoading || !orders || page <= 1) return;
        if (!orders.content?.length && orders.totalPages < page) {
            setParams({ page: orders.totalPages > 1 ? orders.totalPages : null });
        }
    }, [orders, ordersLoading, page, setParams]);

    const refresh = () => {
        loadOrders();
        loadStats();
    };

    /* --------------------------------- actions --------------------------------- */

    const openStatus = (order, nextStatus) => {
        setActionError("");
        setStatusTarget({ order, nextStatus });
    };

    const openCancel = (order) => {
        setActionError("");
        setCancelTarget(order);
    };

    const afterMutation = async (result, close) => {
        if (result.success) {
            close();
            // The order may have left the current tab, and the counts changed
            refresh();
            return;
        }
        if (!redirectIfSessionEnded(result.error)) setActionError(result.error.message);
    };

    const confirmStatus = async (remarks) => {
        const { order, nextStatus } = statusTarget;
        const result = await dispatch(
            updateSellerOrderStatus({
                orderId: order.id,
                newStatus: nextStatus,
                remarks,
                successMessage: `${orderLabel(order)}: ${actionFor(order.orderStatus, nextStatus).label.toLowerCase()} done`,
            }),
        );
        afterMutation(result, () => setStatusTarget(null));
    };

    const confirmCancel = async (reason) => {
        const result = await dispatch(cancelSellerOrder({ orderId: cancelTarget.id, reason }));
        afterMutation(result, () => setCancelTarget(null));
    };

    /* ---------------------------------- derived -------------------------------- */

    const content = useMemo(() => orders?.content ?? [], [orders]);
    const totalPages = orders?.totalPages ?? 0;
    const totalElements = orders?.totalElements ?? 0;
    const firstLoad = !orders && !ordersError;
    const counts = stats?.countsByStatus;
    const detailsHref = (order) => `/seller/orders/${encodeURIComponent(order.id)}`;

    if (ordersError?.forbidden) {
        return <AccessDenied message={ordersError.message} />;
    }

    /* ---------------------------------- render --------------------------------- */

    return (
        <div className="hide-scrollbar min-h-screen w-full overflow-y-auto text-foreground">
            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6 md:p-10">
                {/* Header */}
                <div className="flex flex-col items-start justify-between gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-center dark:border-zinc-800">
                    <div className="space-y-1">
                        <h1 className="flex items-center gap-2 text-3xl font-bold tracking-tight">
                            <ShoppingBag className="h-7 w-7 text-yellow-500" />
                            Orders
                        </h1>
                        <p className="text-sm text-zinc-500 dark:text-zinc-400">
                            Confirm, pack and ship orders for your products, and handle returns.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={refresh}
                        disabled={ordersLoading}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-zinc-300 px-4 text-sm font-medium transition-colors hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
                    >
                        <RefreshCw className={`h-4 w-4 ${ordersLoading ? "animate-spin" : ""}`} />
                        Refresh
                    </button>
                </div>

                {/* Summary */}
                {!stats && statsLoading ? (
                    <SummaryCardsSkeleton />
                ) : stats ? (
                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                        <SummaryCard
                            icon={Package}
                            accent="text-zinc-400"
                            label="Total orders"
                            value={stats.totalOrders ?? 0}
                            hint="Orders with your products"
                        />
                        <SummaryCard
                            icon={Clock}
                            accent="text-yellow-500"
                            label="Needs your action"
                            value={(counts?.PLACED ?? 0) + (counts?.RETURN_REQUESTED ?? 0)}
                            hint={`${counts?.PLACED ?? 0} new · ${counts?.RETURN_REQUESTED ?? 0} return requests`}
                            highlight={(counts?.PLACED ?? 0) + (counts?.RETURN_REQUESTED ?? 0) > 0}
                        />
                        <SummaryCard
                            icon={Truck}
                            accent="text-sky-500"
                            label="To ship / in transit"
                            value={
                                ["CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY"].reduce(
                                    (sum, status) => sum + (counts?.[status] ?? 0),
                                    0,
                                )
                            }
                            hint="Confirmed but not delivered"
                        />
                        <SummaryCard
                            icon={IndianRupee}
                            accent="text-emerald-500"
                            label="Delivered revenue"
                            value={formatMoney(stats.deliveredRevenue)}
                            hint={`${counts?.DELIVERED ?? 0} delivered orders`}
                        />
                    </div>
                ) : null}

                {/* Status tabs */}
                <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0 hide-scrollbar">
                    <div role="tablist" aria-label="Filter orders by status" className="flex min-w-max gap-1 border-b border-zinc-200 dark:border-zinc-800">
                        {ORDER_FILTERS.map((option) => {
                            const active = option.key === activeFilter;
                            const count = countForFilter(option, counts, stats?.totalOrders);
                            return (
                                <button
                                    key={option.key}
                                    type="button"
                                    role="tab"
                                    aria-selected={active}
                                    title={option.blurb}
                                    onClick={() => setParams({ status: option.key === "all" ? null : option.key, page: null })}
                                    className={`-mb-px inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500 ${
                                        active
                                            ? "border-yellow-500 text-foreground"
                                            : "border-transparent text-zinc-500 hover:text-foreground dark:text-zinc-400"
                                    }`}
                                >
                                    {option.label}
                                    {count !== null && (
                                        <span
                                            className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${
                                                active
                                                    ? "bg-yellow-500 text-zinc-950"
                                                    : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                                            }`}
                                        >
                                            {count}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Search */}
                <div className="relative max-w-md">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                    <input
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search by order number or customer name"
                        aria-label="Search orders"
                        className="h-10 w-full rounded-md border border-zinc-300 bg-background pl-9 pr-9 text-sm placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500 dark:border-zinc-700"
                    />
                    {query && (
                        <button
                            type="button"
                            onClick={() => setQuery("")}
                            aria-label="Clear search"
                            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-400 transition-colors hover:text-zinc-900 dark:hover:text-zinc-50"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    )}
                </div>

                {/* Orders */}
                <div className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
                    {firstLoad ? (
                        <OrderRowsSkeleton />
                    ) : ordersError && !content.length ? (
                        <ErrorState message={ordersError.message} onRetry={loadOrders} />
                    ) : content.length === 0 ? (
                        <EmptyState
                            searching={Boolean(urlQuery)}
                            filterLabel={filter.key === "all" ? null : filter.label}
                            onClear={() => {
                                setQuery("");
                                setParams({ q: null, status: null, page: null });
                            }}
                        />
                    ) : (
                        <div className={`transition-opacity ${ordersLoading ? "opacity-60" : ""}`}>
                            {/* Desktop table */}
                            <table className="hidden w-full text-left text-sm md:table">
                                <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium uppercase tracking-wide text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-400">
                                    <tr>
                                        <th scope="col" className="px-4 py-3">Order</th>
                                        <th scope="col" className="px-4 py-3">Items</th>
                                        <th scope="col" className="px-4 py-3">Customer</th>
                                        <th scope="col" className="px-4 py-3 text-right">Your total</th>
                                        <th scope="col" className="px-4 py-3">Status</th>
                                        <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                                    {content.map((order) => (
                                        <tr
                                            key={order.id}
                                            onClick={() => router.push(detailsHref(order))}
                                            className="cursor-pointer align-middle transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900/40"
                                        >
                                            <td className="px-4 py-3">
                                                <Link
                                                    href={detailsHref(order)}
                                                    onClick={(event) => event.stopPropagation()}
                                                    className="font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500"
                                                >
                                                    {orderLabel(order)}
                                                </Link>
                                                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400" title={formatDate(order.createdAt)}>
                                                    {timeAgo(order.createdAt)}
                                                </p>
                                            </td>
                                            <td className="px-4 py-3">
                                                <ItemsSummary order={order} />
                                            </td>
                                            <td className="px-4 py-3">
                                                <p className="max-w-[160px] truncate">{customerName(order)}</p>
                                                <p className="max-w-[160px] truncate text-xs text-zinc-500 dark:text-zinc-400">
                                                    {cityLine(order) || "—"}
                                                </p>
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <p className="font-medium tabular-nums">{formatMoney(order.sellerSubtotal)}</p>
                                                <PaymentLine order={order} className="justify-end" />
                                            </td>
                                            <td className="px-4 py-3">
                                                <OrderStatusBadge status={order.orderStatus} />
                                            </td>
                                            <td className="px-4 py-3">
                                                <OrderActions
                                                    order={order}
                                                    href={detailsHref(order)}
                                                    busy={updatingId === order.id}
                                                    onStatus={openStatus}
                                                    onCancel={openCancel}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                            {/* Mobile cards */}
                            <ul className="divide-y divide-zinc-200 md:hidden dark:divide-zinc-800">
                                {content.map((order) => (
                                    <li key={order.id} className="space-y-3 p-4">
                                        <Link href={detailsHref(order)} className="block space-y-3">
                                            <div className="flex items-start justify-between gap-3">
                                                <div>
                                                    <p className="font-medium">{orderLabel(order)}</p>
                                                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                                        {customerName(order)} · {timeAgo(order.createdAt)}
                                                    </p>
                                                </div>
                                                <OrderStatusBadge status={order.orderStatus} />
                                            </div>
                                            <ItemsSummary order={order} />
                                            <div className="flex items-center justify-between">
                                                <PaymentLine order={order} />
                                                <p className="font-semibold tabular-nums">{formatMoney(order.sellerSubtotal)}</p>
                                            </div>
                                        </Link>
                                        <OrderActions
                                            order={order}
                                            href={detailsHref(order)}
                                            busy={updatingId === order.id}
                                            onStatus={openStatus}
                                            onCancel={openCancel}
                                            compact
                                        />
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {!firstLoad && content.length > 0 && (
                        <div className="flex flex-col items-center justify-between gap-3 border-t border-zinc-200 px-4 py-3 sm:flex-row dark:border-zinc-800">
                            <p className="text-[13px] text-zinc-500 dark:text-zinc-400">
                                Showing {(page - 1) * PAGE_SIZE + 1}–{(page - 1) * PAGE_SIZE + content.length} of {totalElements}
                                {filter.key !== "all" && ` ${filter.label.toLowerCase()}`} orders
                            </p>
                            {totalPages > 1 && (
                                <Pagination
                                    count={totalPages}
                                    page={Math.min(page, totalPages)}
                                    onChange={(_, value) => setParams({ page: value === 1 ? null : value })}
                                    shape="rounded"
                                    size="small"
                                    sx={paginationSx}
                                />
                            )}
                        </div>
                    )}
                </div>
            </div>

            <UpdateStatusModal
                key={statusTarget ? `status-${statusTarget.order.id}-${statusTarget.nextStatus}` : "status-closed"}
                open={Boolean(statusTarget)}
                order={statusTarget?.order}
                nextStatus={statusTarget?.nextStatus}
                loading={Boolean(statusTarget) && updatingId === statusTarget.order.id}
                error={actionError}
                onClose={() => setStatusTarget(null)}
                onConfirm={confirmStatus}
            />

            <CancelOrderModal
                key={cancelTarget ? `cancel-${cancelTarget.id}` : "cancel-closed"}
                open={Boolean(cancelTarget)}
                order={cancelTarget}
                loading={Boolean(cancelTarget) && updatingId === cancelTarget.id}
                error={actionError}
                onClose={() => setCancelTarget(null)}
                onConfirm={confirmCancel}
            />
        </div>
    );
}

function SummaryCard({ icon: Icon, accent, label, value, hint, highlight = false }) {
    return (
        <div
            className={`rounded-xl border p-4 ${
                highlight
                    ? "border-yellow-400 bg-yellow-50 dark:border-yellow-700 dark:bg-yellow-950/20"
                    : "border-zinc-200 dark:border-zinc-800"
            }`}
        >
            <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-medium text-zinc-500 dark:text-zinc-400">{label}</span>
                <Icon className={`h-4 w-4 shrink-0 ${accent}`} />
            </div>
            <p className="mt-2 truncate text-2xl font-semibold tabular-nums">{value}</p>
            <p className="mt-1 truncate text-[11px] text-zinc-500 dark:text-zinc-400">{hint}</p>
        </div>
    );
}

function ItemsSummary({ order }) {
    const items = order.items ?? [];
    const first = items[0];
    const image = itemImage(first);
    const more = items.length - 1;

    return (
        <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-800">
                {image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={image} alt="" className="h-full w-full object-cover" />
                ) : (
                    <Package className="h-4 w-4 text-zinc-400" />
                )}
            </span>
            <div className="min-w-0">
                <p className="max-w-[220px] truncate font-medium">{first?.productName ?? "Item"}</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Qty {order.itemCount ?? first?.quantity ?? 0}
                    {more > 0 && ` · +${more} more ${more === 1 ? "product" : "products"}`}
                </p>
            </div>
        </div>
    );
}

function PaymentLine({ order, className = "" }) {
    const payment = paymentMeta(order.paymentStatus);
    const awaiting = order.orderStatus === "PLACED" && isAwaitingOnlinePayment(order);
    return (
        <p className={`flex items-center gap-1 text-xs ${className}`}>
            <span className="text-zinc-500 dark:text-zinc-400">{paymentMethodLabel(order.paymentMethod)} ·</span>
            <span className={`font-medium ${awaiting ? "text-yellow-700 dark:text-yellow-400" : payment.tone}`}>
                {payment.label}
            </span>
        </p>
    );
}

function EmptyState({ searching, filterLabel, onClear }) {
    const title = searching
        ? "No orders match your search"
        : filterLabel
          ? `No ${filterLabel.toLowerCase()} orders`
          : "No orders yet";
    const body = searching
        ? "Check the order number or customer name, or clear the search."
        : filterLabel
          ? "Orders will show up here when they reach this stage."
          : "When customers buy your products, their orders will appear here.";

    return (
        <div className="flex flex-col items-center justify-center gap-3 px-4 py-16 text-center">
            <div className="rounded-full border border-zinc-200 p-3 dark:border-zinc-800">
                {searching || filterLabel ? (
                    <Search className="h-6 w-6 text-zinc-400" />
                ) : (
                    <CheckCircle2 className="h-6 w-6 text-zinc-400" />
                )}
            </div>
            <div className="space-y-1">
                <p className="text-sm font-medium">{title}</p>
                <p className="mx-auto max-w-md text-[13px] text-zinc-500 dark:text-zinc-400">{body}</p>
            </div>
            {(searching || filterLabel) && (
                <button
                    type="button"
                    onClick={onClear}
                    className="inline-flex h-9 items-center justify-center rounded-md border border-zinc-300 px-4 text-sm font-medium transition-colors hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500 dark:border-zinc-700 dark:hover:bg-zinc-800"
                >
                    Show all orders
                </button>
            )}
        </div>
    );
}

function ErrorState({ message, onRetry }) {
    return (
        <div className="flex flex-col items-center justify-center gap-3 px-4 py-16 text-center">
            <div className="rounded-full border border-red-200 p-3 dark:border-red-900/50">
                <AlertCircle className="h-6 w-6 text-red-500" />
            </div>
            <div className="space-y-1">
                <p className="text-sm font-medium">Couldn&apos;t load your orders</p>
                <p className="mx-auto max-w-md text-[13px] text-zinc-500 dark:text-zinc-400">{message}</p>
            </div>
            <button
                type="button"
                onClick={onRetry}
                className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-zinc-300 px-4 text-sm font-medium transition-colors hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
                <RefreshCw className="h-4 w-4" />
                Try again
            </button>
        </div>
    );
}
