"use client";

import React from "react";

interface ServiciosListaSkeletonProps {
    cantidad?: number;
}

export default function ServiciosListaSkeleton({
    cantidad = 4,
}: ServiciosListaSkeletonProps) {
    return (
        <>
            {Array.from({ length: cantidad }).map((_, idx) => (
                <div
                    key={idx}
                    aria-hidden="true"
                    className="flex min-h-[116px] sm:min-h-[136px] flex-col justify-between gap-2 sm:gap-3 rounded-2xl border border-black/[.08] bg-white p-3 sm:p-5 dark:border-white/[.145] dark:bg-zinc-950/60"
                >
                    <div>
                        <div className="h-5 w-40 rounded bg-zinc-200 dark:bg-white/[.08]" />
                        <div className="mt-2 flex flex-col gap-1">
                            <div className="h-3.5 w-full rounded bg-zinc-100 dark:bg-white/[.05]" />
                            <div className="h-3.5 w-3/4 rounded bg-zinc-100 dark:bg-white/[.05]" />
                        </div>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                        <div className="h-4 w-20 rounded bg-zinc-200 dark:bg-white/[.08]" />
                        <div className="h-4 w-28 rounded bg-zinc-100 dark:bg-white/[.05]" />
                    </div>
                </div>
            ))}
        </>
    );
}