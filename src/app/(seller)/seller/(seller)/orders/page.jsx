import { Suspense } from "react";
import SellerOrdersList from "@/seller-components/Orders/SellerOrdersList";
import { OrderRowsSkeleton, SummaryCardsSkeleton } from "@/seller-components/Orders/Skeletons";

export const metadata = {
    title: "Orders · Quick for Business",
};

export default function Page() {
    return (
        // SellerOrdersList reads the URL's search params, which needs a Suspense boundary
        <Suspense
            fallback={
                <div className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6 md:p-10">
                    <SummaryCardsSkeleton />
                    <div className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
                        <OrderRowsSkeleton />
                    </div>
                </div>
            }
        >
            <SellerOrdersList />
        </Suspense>
    );
}
