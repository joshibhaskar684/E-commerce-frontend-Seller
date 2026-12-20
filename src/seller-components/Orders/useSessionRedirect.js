"use client";

import { useRouter } from "next/navigation";
import { useCallback, useRef } from "react";
import { toast } from "react-toastify";
import { clearSellerSession } from "@/lib/sellerSession";

/**
 * Returns a handler for thunk errors: when the session has ended it clears the
 * cookie and sends the seller to log in (once), and reports whether it did.
 */
export default function useSessionRedirect() {
    const router = useRouter();
    const redirecting = useRef(false);

    return useCallback(
        (error) => {
            if (!error?.sessionExpired) return false;
            if (!redirecting.current) {
                redirecting.current = true;
                toast.info(error.message || "Please sign in again.");
                clearSellerSession().finally(() => router.replace("/seller-login"));
            }
            return true;
        },
        [router],
    );
}
