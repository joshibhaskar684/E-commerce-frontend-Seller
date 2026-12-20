"use client";

import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { Ban, Eye, Loader2, MoreHorizontal, Users } from "lucide-react";
import Link from "next/link";
import { actionFor, splitActions } from "./utils";

/**
 * Row actions for an order: the usual next step as a button, everything else
 * in a menu. Only steps the backend listed in `allowedNextStatuses` appear.
 */
export default function OrderActions({ order, href, busy, onStatus, onCancel, compact = false }) {
    const { primary, secondary } = splitActions(order);
    const primaryAction = primary ? actionFor(order.orderStatus, primary) : null;
    const stop = (event) => event.stopPropagation();

    return (
        <div className="flex items-center justify-end gap-2" onClick={stop}>
            {order.sharedOrder ? (
                <span
                    title="This order includes items from other sellers, so its status is managed by the marketplace."
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-zinc-200 px-2 py-1 text-[11px] font-medium text-zinc-500 dark:border-zinc-800 dark:text-zinc-400"
                >
                    <Users className="h-3.5 w-3.5" />
                    Shared order
                </span>
            ) : primaryAction ? (
                <button
                    type="button"
                    onClick={() => onStatus(order, primary)}
                    disabled={busy}
                    className={`inline-flex h-9 items-center justify-center whitespace-nowrap rounded-md px-3 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 ${
                        primaryAction.tone === "danger"
                            ? "bg-red-600 text-white hover:bg-red-500 focus-visible:ring-red-500"
                            : "bg-yellow-500 text-zinc-950 hover:bg-yellow-400 focus-visible:ring-yellow-500"
                    } ${compact ? "flex-1" : ""}`}
                >
                    {busy && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                    {primaryAction.label}
                </button>
            ) : null}

            <Menu>
                <MenuButton
                    aria-label={`More actions for order ${order.orderNumber ?? ""}`}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-zinc-300 text-zinc-600 transition-colors hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500 data-[open]:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:data-[open]:bg-zinc-800"
                >
                    <MoreHorizontal className="h-4 w-4" />
                </MenuButton>
                <MenuItems
                    anchor="bottom end"
                    className="z-50 mt-1 w-52 rounded-lg border border-zinc-200 bg-background p-1 text-sm text-foreground shadow-lg outline-none [--anchor-gap:4px] dark:border-zinc-800"
                >
                    <MenuItem>
                        <Link
                            href={href}
                            className="flex items-center gap-2 rounded-md px-3 py-2 data-[focus]:bg-zinc-100 dark:data-[focus]:bg-zinc-800"
                        >
                            <Eye className="h-4 w-4 text-zinc-500" />
                            View details
                        </Link>
                    </MenuItem>

                    {!order.sharedOrder &&
                        secondary.map((status) => (
                            <MenuItem key={status} disabled={busy}>
                                <button
                                    type="button"
                                    onClick={() => onStatus(order, status)}
                                    className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left data-[disabled]:opacity-50 data-[focus]:bg-zinc-100 dark:data-[focus]:bg-zinc-800"
                                >
                                    <span className="h-4 w-4" aria-hidden="true" />
                                    {actionFor(order.orderStatus, status).label}
                                </button>
                            </MenuItem>
                        ))}

                    {order.cancellable && !order.sharedOrder && (
                        <>
                            <div className="my-1 h-px bg-zinc-200 dark:bg-zinc-800" />
                            <MenuItem disabled={busy}>
                                <button
                                    type="button"
                                    onClick={() => onCancel(order)}
                                    className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-red-600 data-[disabled]:opacity-50 data-[focus]:bg-red-50 dark:text-red-400 dark:data-[focus]:bg-red-950/30"
                                >
                                    <Ban className="h-4 w-4" />
                                    Cancel order
                                </button>
                            </MenuItem>
                        </>
                    )}
                </MenuItems>
            </Menu>
        </div>
    );
}
