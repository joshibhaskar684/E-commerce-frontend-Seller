/**
 * Loading shapes for the seller order screens. No hooks, so they can also be
 * used from route-level loading files.
 */

export function Skeleton({ className = "" }) {
    return <div className={`animate-pulse rounded bg-zinc-200 dark:bg-zinc-800 ${className}`} />;
}

export function SummaryCardsSkeleton() {
    return (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="mt-3 h-7 w-16" />
                    <Skeleton className="mt-2 h-3 w-28" />
                </div>
            ))}
        </div>
    );
}

export function OrderRowsSkeleton({ count = 6 }) {
    return (
        <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {Array.from({ length: count }).map((_, index) => (
                <div key={index} className="flex items-center gap-4 px-4 py-4">
                    <Skeleton className="h-11 w-11 shrink-0 rounded-lg" />
                    <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-40" />
                        <Skeleton className="h-3 w-56" />
                    </div>
                    <Skeleton className="hidden h-4 w-20 md:block" />
                    <Skeleton className="hidden h-6 w-24 rounded-full md:block" />
                    <Skeleton className="h-9 w-28 rounded-md" />
                </div>
            ))}
        </div>
    );
}

export function OrderDetailsSkeleton() {
    return (
        <div className="space-y-6">
            <div className="space-y-3 border-b border-zinc-200 pb-6 dark:border-zinc-800">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-4 w-48" />
            </div>
            <Skeleton className="h-20 w-full rounded-xl" />
            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    <Skeleton className="h-64 w-full rounded-xl" />
                    <Skeleton className="h-48 w-full rounded-xl" />
                </div>
                <div className="space-y-6">
                    <Skeleton className="h-48 w-full rounded-xl" />
                    <Skeleton className="h-32 w-full rounded-xl" />
                </div>
            </div>
        </div>
    );
}
