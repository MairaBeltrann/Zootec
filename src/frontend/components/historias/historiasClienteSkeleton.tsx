"use client";

import React from "react";

interface HistoriasClienteSkeletonProps {
    cantidad?: number;
}

export default function HistoriasClienteSkeleton({
    cantidad = 2,
}: HistoriasClienteSkeletonProps) {
    return (
        <div
            aria-busy="true"
            aria-label="Cargando historias clínicas"
            className="flex flex-col gap-5"
        >
            {Array.from({ length: cantidad }).map((_, idx) => (
                <div
                    key={idx}
                    className="flex min-h-[190px] flex-col gap-3 rounded-xl border border-black/[.08] p-4 dark:border-white/[.145]"
                >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[.06] pb-2 dark:border-white/[.08]">
                        <div className="flex flex-col gap-1.5">
                            <div className="h-4 w-32 rounded bg-zinc-200 dark:bg-white/[.08]" />
                            <div className="h-3.5 w-44 rounded bg-zinc-100 dark:bg-white/[.05]" />
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="h-3.5 w-20 rounded bg-zinc-100 dark:bg-white/[.05]" />
                            <div className="h-7 w-24 rounded-full bg-zinc-200 dark:bg-white/[.08]" />
                        </div>
                    </div>

                    <div className="flex flex-col gap-2.5">
                        <div className="rounded-lg bg-zinc-50 p-3 dark:bg-white/[.03]">
                            <div className="h-3.5 w-24 rounded bg-zinc-200/80 dark:bg-white/[.07]" />
                            <div className="mt-2 h-4 w-full rounded bg-zinc-100 dark:bg-white/[.05]" />
                            <div className="mt-1.5 h-3.5 w-2/3 rounded bg-zinc-100 dark:bg-white/[.05]" />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}