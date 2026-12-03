"use client";

import React from "react";

interface ServiciosHomeSkeletonProps {
    cantidad?: number;
}

export default function ServiciosHomeSkeleton({
    cantidad = 4,
}: ServiciosHomeSkeletonProps) {
    return (
        <div
            aria-busy="true"
            aria-label="Cargando servicios"
            className="grid grid-cols-1 gap-3 sm:gap-5 md:grid-cols-2 lg:grid-cols-3"
        >
            {Array.from({ length: cantidad }).map((_, idx) => (
                <div
                    key={idx}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-black/[.08] bg-white p-3 sm:p-6 dark:border-white/[.145] dark:bg-zinc-950/60"
                >
                    <div className="flex flex-col gap-2.5">
                        <div className="flex items-center justify-between">
                            <div className="h-10 w-10 rounded-xl border border-black/[.08] bg-zinc-100 dark:border-white/[.145] dark:bg-white/[.04]" />
                            <div className="h-6 w-20 rounded-full bg-zinc-100 dark:bg-white/[.08]" />
                        </div>
                        <div className="h-6 w-36 rounded bg-zinc-200 dark:bg-white/[.08]" />
                        <div className="flex flex-col gap-1.5 pt-0.5">
                            <div className="h-4 w-full rounded bg-zinc-100 dark:bg-white/[.05]" />
                            <div className="h-4 w-5/6 rounded bg-zinc-100 dark:bg-white/[.05]" />
                        </div>
                    </div>
                    <div className="h-4 w-28 rounded bg-zinc-100 dark:bg-white/[.05]" />
                </div>
            ))}
        </div>
    );
}