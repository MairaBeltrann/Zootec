"use client";

import React from "react";

interface TurnosListaSkeletonProps {
    cantidad?: number;
}

export default function TurnosListaSkeleton({
    cantidad = 4,
}: TurnosListaSkeletonProps) {
    return (
        <div
            aria-busy="true"
            aria-label="Cargando turnos"
            className="grid grid-cols-1 gap-3 md:grid-cols-2"
        >
            {Array.from({ length: cantidad }).map((_, idx) => (
                <div
                    key={idx}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-black/[.08] p-4 dark:border-white/[.145]"
                >
                    <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2">
                            <div className="h-4 w-32 rounded bg-zinc-200 dark:bg-white/[.08]" />
                            <div className="h-5 w-16 rounded-full bg-zinc-200 dark:bg-white/[.08]" />
                        </div>
                        <div className="h-3.5 w-28 rounded bg-zinc-100 dark:bg-white/[.05]" />
                        <div className="h-3.5 w-36 rounded bg-zinc-100 dark:bg-white/[.05]" />
                        <div className="h-3.5 w-40 rounded bg-zinc-100 dark:bg-white/[.05]" />
                    </div>

                    <div className="flex justify-end pt-1">
                        <div className="h-8 w-28 rounded-lg bg-zinc-200 dark:bg-white/[.08]" />
                    </div>
                </div>
            ))}
        </div>
    );
}