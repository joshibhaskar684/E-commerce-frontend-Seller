"use client";

import { Modal } from "@mui/material";
import { AlertTriangle, ArrowRight, Loader2, X } from "lucide-react";
import { useState } from "react";
import OrderStatusBadge from "./OrderStatusBadge";
import { actionFor, isAwaitingOnlinePayment, orderLabel } from "./utils";

const MAX_REMARKS = 500;

/**
 * Confirms one status step. Callers key it on order id + target status so the
 * note resets between orders.
 */
export default function UpdateStatusModal({ open, order, nextStatus, loading, error, onClose, onConfirm }) {
    const [remarks, setRemarks] = useState("");

    if (!order || !nextStatus) return null;

    const action = actionFor(order.orderStatus, nextStatus);
    const trimmed = remarks.trim();
    const missingRemarks = action.requiresRemarks && trimmed.length === 0;
    // Confirming or shipping an unpaid online order is usually a mistake
    const paymentWarning =
        ["CONFIRMED", "PACKED", "SHIPPED"].includes(nextStatus) && isAwaitingOnlinePayment(order);

    const handleSubmit = (event) => {
        event.preventDefault();
        if (loading || missingRemarks) return;
        onConfirm(trimmed);
    };

    const danger = action.tone === "danger";

    return (
        <Modal open={open} onClose={loading ? undefined : onClose}>
            <div className="flex h-full w-full items-center justify-center p-4 outline-none">
                <form
                    onSubmit={handleSubmit}
                    className="max-h-full w-full max-w-md overflow-y-auto rounded-xl border border-zinc-200 bg-background text-foreground shadow-lg dark:border-zinc-800"
                >
                    <div className="flex items-start justify-between gap-4 border-b border-zinc-200 p-6 dark:border-zinc-800">
                        <div className="space-y-1.5">
                            <h3 className="text-lg font-semibold leading-none tracking-tight">{action.title}</h3>
                            <p className="text-sm text-zinc-500 dark:text-zinc-400">Order {orderLabel(order)}</p>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={loading}
                            aria-label="Close"
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-50 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>

                    <div className="space-y-4 p-6">
                        <div className="flex flex-wrap items-center gap-2">
                            <OrderStatusBadge status={order.orderStatus} />
                            <ArrowRight className="h-4 w-4 text-zinc-400" aria-hidden="true" />
                            <OrderStatusBadge status={nextStatus} />
                        </div>

                        {action.description && (
                            <p className="text-sm text-zinc-600 dark:text-zinc-300">{action.description}</p>
                        )}

                        {paymentWarning && (
                            <div className="flex gap-2 rounded-md border border-yellow-300 bg-yellow-50 p-3 text-[13px] text-yellow-800 dark:border-yellow-900/60 dark:bg-yellow-950/30 dark:text-yellow-300">
                                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                                <span>
                                    The customer chose online payment and it has not been confirmed yet.
                                    Check the payment before you ship.
                                </span>
                            </div>
                        )}

                        <label className="block space-y-1.5">
                            <span className="text-sm font-medium">
                                {action.requiresRemarks ? "Reason" : "Note"}{" "}
                                {!action.requiresRemarks && (
                                    <span className="font-normal text-zinc-500 dark:text-zinc-400">(optional)</span>
                                )}
                            </span>
                            <textarea
                                value={remarks}
                                onChange={(event) => setRemarks(event.target.value.slice(0, MAX_REMARKS))}
                                disabled={loading}
                                rows={3}
                                placeholder={
                                    nextStatus === "SHIPPED"
                                        ? "e.g. Shipped via Delhivery, AWB 1234567890"
                                        : action.requiresRemarks
                                          ? "Explain why so the customer understands"
                                          : "Visible in the order history"
                                }
                                className="w-full resize-none rounded-md border border-zinc-300 bg-background px-3 py-2 text-sm placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500 disabled:opacity-60 dark:border-zinc-700"
                            />
                            <span className="block text-right text-[11px] text-zinc-400">
                                {remarks.length}/{MAX_REMARKS}
                            </span>
                        </label>

                        {error && (
                            <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-[13px] text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
                                {error}
                            </p>
                        )}
                    </div>

                    <div className="flex flex-col-reverse gap-3 border-t border-zinc-200 p-4 sm:flex-row sm:justify-end dark:border-zinc-800">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={loading}
                            className="inline-flex h-10 items-center justify-center rounded-md border border-zinc-300 px-4 text-sm font-medium transition-colors hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
                        >
                            Back
                        </button>
                        <button
                            type="submit"
                            disabled={loading || missingRemarks}
                            className={`inline-flex h-10 items-center justify-center rounded-md px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 ${
                                danger
                                    ? "bg-red-600 text-white hover:bg-red-500 focus-visible:ring-red-500"
                                    : "bg-yellow-500 text-zinc-950 hover:bg-yellow-400 focus-visible:ring-yellow-500"
                            }`}
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Updating...
                                </>
                            ) : (
                                action.label
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </Modal>
    );
}
