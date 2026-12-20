"use client";

import { ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { clearSellerSession } from "@/lib/sellerSession";

export default function AccessDenied({ message }) {
    const router = useRouter();
    const [signingOut, setSigningOut] = useState(false);

    // Signed in, but not as a seller: the login page would bounce straight back, so sign out first
    const switchAccount = async () => {
        setSigningOut(true);
        await clearSellerSession();
        router.replace("/seller-login");
    };

    return (
        <div className="flex min-h-[60vh] w-full items-center justify-center p-6 text-foreground">
            <div className="max-w-md space-y-3 text-center">
                <div className="mx-auto w-fit rounded-full border border-zinc-200 p-3 dark:border-zinc-800">
                    <ShieldAlert className="h-6 w-6 text-red-500" />
                </div>
                <h1 className="text-lg font-semibold">Seller access required</h1>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    {message || "Only seller accounts can manage orders."} Sign in with your seller account to continue.
                </p>
                <button
                    type="button"
                    onClick={switchAccount}
                    disabled={signingOut}
                    className="inline-flex h-9 items-center justify-center rounded-md bg-yellow-500 px-4 text-sm font-medium text-zinc-950 transition-colors hover:bg-yellow-400 disabled:opacity-60"
                >
                    {signingOut ? "Signing out..." : "Sign in as a seller"}
                </button>
            </div>
        </div>
    );
}
