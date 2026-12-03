"use client";

import React from "react";

interface SelectorEspecieSkeletonProps {
    cantidad?: number;
}

export default function SelectorEspecieSkeleton({
    cantidad = 6,
}: SelectorEspecieSkeletonProps) {
    return (
        <div
            aria-busy="true"
            aria-label="Cargando tipos de animal"
            className="flex flex-col gap-1.5"
        >
            <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Tipo de animal
            </span>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {Array.from({ length: cantidad }).map((_, idx) => (
                    <div
                        key={idx}
                        className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-black/[.08] bg-zinc-100/80 px-2.5 py-3 dark:border-white/[.1] dark:bg-white/[.04]"
                    >
                        <div className="h-7 w-7 rounded-lg bg-zinc-200 dark:bg-white/[.08]" />
                        <div className="h-3 w-12 rounded bg-zinc-200 dark:bg-white/[.08]" />
                    </div>
                ))}
            </div>
        </div>
    );
}