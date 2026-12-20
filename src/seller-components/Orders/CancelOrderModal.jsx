"use client";

import { Modal } from "@mui/material";
import { AlertTriangle, Ban, Loader2, X } from "lucide-react";
import { useState } from "react";
import { formatMoney, orderLabel } from "./utils";

const REASONS = [
    "Item out of stock",
    "Unable to deliver to this address",
    "Pricing or listing error",
    "Customer asked to cancel",
];

const MIN_REASON = 5;
const MAX_REASON = 500;

/**
 * Cancelling cannot be undone, so it always needs a reason the customer will
 * see. Callers key this on the order id so the form resets per order.
 */
export default function CancelOrderModal({ open, order, loading, error, onClose, onConfirm }) {
    const [preset, setPreset] = useState("");
    const [details, setDetails] = useState("");

    if (!order) return null;

    const reason = [preset, details.trim()].filter(Boolean).join(": ");
    const tooShort = reason.length < MIN_REASON;
    const paidOnline = order.paymentMethod !== "COD" && order.paymentStatus === "SUCCESS";

    const handleSubmit = (event) => {
        event.preventDefault();
        if (loading || tooShort) return;
        onConfirm(reason.slice(0, MAX_REASON));
    };

    return (
        <Modal open={open} onClose={loading ? undefined : onClose}>
            <div className="flex h-full w-full items-center justify-center p-4 outline-none">
                <form
                    onSubmit={handleSubmit}
                    className="max-h-full w-full max-w-md overflow-y-auto rounded-xl border border-zinc-200 bg-background text-foreground shadow-lg dark:border-zinc-800"
                >
                    <div className="flex items-start justify-between gap-4 border-b border-zinc-200 p-6 dark:border-zinc-800">
                        <div className="space-y-1.5">
                            <h3 className="flex items-center gap-2 text-lg font-semibold leading-none tracking-tight">
                                <Ban className="h-5 w-5 text-red-500" />
                                Cancel order {orderLabel(order)}?
                            </h3>
                            <p className="text-sm text-zinc-500 dark:text-zinc-400">
                                {formatMoney(order.sellerSubtotal)} · {order.itemCount ?? order.items?.length ?? 0} item(s)
                            </p>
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
                        <div className="flex gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-[13px] text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                            <ul className="list-inside list-disc space-y-1">
                                <li>The order is cancelled for the customer and cannot be reopened.</li>
                                <li>Your reason is saved in the order history.</li>
                                {paidOnline && (
                                    <li>
                                        The customer has already paid online. Cancelling does not refund them
                                        automatically, so make sure a refund is issued.
                                    </li>
                                )}
                            </ul>
                        </div>

                        <fieldset className="space-y-2">
                            <legend className="mb-2 text-sm font-medium">Reason</legend>
                            <div className="flex flex-wrap gap-2">
                                {REASONS.map((option) => {
                                    const active = preset === option;
                                    return (
                                        <button
                                            key={option}
                                            type="button"
                                            onClick={() => setPreset(active ? "" : option)}
                                            disabled={loading}
                                            aria-pressed={active}
                                            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500 ${
                                                active
                                                    ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                                                    : "border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                                            }`}
                                        >
                                            {option}
                                        </button>
                                    );
                                })}
                            </div>
                        </fieldset>

                        <label className="block space-y-1.5">
                            <span className="text-sm font-medium">
                                {preset ? "More details" : "Or describe the reason"}{" "}
                                {preset && (
                                    <span className="font-normal text-zinc-500 dark:text-zinc-400">(optional)</span>
                                )}
                            </span>
                            <textarea
                                value={details}
                                onChange={(event) => setDetails(event.target.value.slice(0, MAX_REASON))}
                                disabled={loading}
                                rows={3}
                                placeholder="The customer will see this reason"
                                className="w-full resize-none rounded-md border border-zinc-300 bg-background px-3 py-2 text-sm placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500 disabled:opacity-60 dark:border-zinc-700"
                            />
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
                            Keep order
                        </button>
                        <button
                            type="submit"
                            disabled={loading || tooShort}
                            className="inline-flex h-10 items-center justify-center rounded-md bg-red-600 px-4 text-sm font-medium text-white transition-colors hover:bg-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Cancelling...
                                </>
                            ) : (
                                "Cancel order"
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </Modal>
    );
}
