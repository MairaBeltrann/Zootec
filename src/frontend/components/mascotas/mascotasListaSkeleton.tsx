"use client";

import React from "react";

interface MascotasListaSkeletonProps {
    cantidad?: number;
}

export default function MascotasListaSkeleton({
    cantidad = 4,
}: MascotasListaSkeletonProps) {
    return (
        <>
            {Array.from({ length: cantidad }).map((_, idx) => (
                <div
                    key={idx}
                    aria-hidden="true"
                    className="flex min-h-[104px] sm:min-h-[120px] flex-col gap-2 rounded-2xl border border-black/[.08] bg-white p-3 sm:p-5 dark:border-white/[.145] dark:bg-zinc-950/60"
                >
                    <div className="flex items-center justify-between">
                        <div className="h-5 w-32 rounded bg-zinc-200 dark:bg-white/[.08]" />
                        <div className="h-5 w-14 rounded-full bg-zinc-200 dark:bg-white/[.08]" />
                    </div>
                    <div className="h-4 w-44 rounded bg-zinc-100 dark:bg-white/[.05]" />
                    <div className="h-4 w-24 rounded bg-zinc-100 dark:bg-white/[.05]" />
                </div>
            ))}
        </>
    );
}