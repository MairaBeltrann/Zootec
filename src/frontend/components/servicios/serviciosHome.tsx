"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import ServiciosHomeSkeleton from "./serviciosHomeSkeleton";

interface ServicioApi {
    _id: string;
    nombre: string;
    descripcion?: string;
    porcentajeReserva?: number;
}

function IconHuella({ className = "h-5 w-5" }: { className?: string }) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
            aria-hidden="true"
        >
            <circle cx="11" cy="4" r="1.5" />
            <circle cx="18" cy="8" r="1.5" />
            <circle cx="4" cy="8" r="1.5" />
            <circle cx="15" cy="4" r="1.5" />
            <path d="M9 14.5c.8-1.5 2-2.5 3-2.5s2.2 1 3 2.5c1.1 2 .5 4.5-1.5 4.5-.8 0-1.2-.3-1.5-.3s-.7.3-1.5.3c-2 0-2.6-2.5-1.5-4.5Z" />
        </svg>
    );
}

function IconPerro({ className = "h-5 w-5" }: { className?: string }) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
            aria-hidden="true"
        >
            <path d="M10 5 8 2 4 6l2 4" />
            <path d="M14 5l2-3 4 4-2 4" />
            <path d="M6 10a6 6 0 0 0 12 0" />
            <path d="M9 13v.01" />
            <path d="M15 13v.01" />
            <path d="M10 17c.6.6 1.3 1 2 1s1.4-.4 2-1" />
            <path d="M12 15v3" />
        </svg>
    );
}

function IconGato({ className = "h-5 w-5" }: { className?: string }) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
            aria-hidden="true"
        >
            <path d="M12 5c.67 0 1.35.09 2 .26 1.78-2 5.03-2.84 6.42-2.26 1.4.58-.42 7-.42 7 .57 1.07 1 2.24 1 3.44C21 17.9 16.97 21 12 21s-9-3.1-9-7.56c0-1.25.5-2.4 1-3.44 0 0-1.89-6.42-.5-7 1.39-.58 4.72.23 6.5 2.23A9.04 9.04 0 0 1 12 5Z" />
            <path d="M8 14v.5" />
            <path d="M16 14v.5" />
            <path d="M11.25 16.25h1.5L12 17l-.75-.75Z" />
        </svg>
    );
}

function obtenerIcono(nombre: string) {
    const n = nombre.toLowerCase();
    if (n.includes("peluquer") || n.includes("baño")) return IconPerro;
    if (n.includes("vacun")) return IconGato;
    return IconHuella;
}

export default function ServiciosHome() {
    const [cargando, setCargando] = useState<boolean>(true);
    const [servicios, setServicios] = useState<ServicioApi[]>([]);

    useEffect(() => {
        let cancelado = false;

        async function cargar() {
            setCargando(true)
            try {
                const res = await fetch("/api/servicios");
                const data = await res.json();
                if (!cancelado && Array.isArray(data?.details)) {
                    setServicios(data.details);
                }
            } catch {
                // Mantiene vacío si falla la consulta
            } finally{
                if (!cancelado) setCargando(false);
            }
        }

        cargar();

        return () => {
            cancelado = true;
        };
    }, []);

    if (cargando) {
        return <ServiciosHomeSkeleton />;
    }

    return (
        <div className="grid grid-cols-1 gap-3 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
            {servicios.map(({ _id, nombre, descripcion, porcentajeReserva }) => {
                const Icono = obtenerIcono(nombre);
                const sena = `Seña ${porcentajeReserva ?? 10}%`;

                return (
                    <div
                        key={_id}
                        className="flex flex-col justify-between gap-4 rounded-2xl border border-black/[.08] bg-white p-3 sm:p-6 hover:border-sky-700/40 dark:border-white/[.145] dark:bg-zinc-950/60 dark:hover:border-sky-400/40"
                    >
                        <div className="flex flex-col gap-2 sm:gap-3">
                            <div className="flex items-center justify-between">
                                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-black/[.08] bg-zinc-50 text-teal-700 dark:border-white/[.145] dark:bg-white/[.04] dark:text-teal-300">
                                    <Icono className="h-5 w-5" />
                                </span>
                                <span className="rounded-full bg-black/[.05] px-2.5 py-1 font-mono text-xs text-zinc-600 dark:bg-white/[.08] dark:text-zinc-300">
                                    {sena}
                                </span>
                            </div>
                            <h3 className="text-base font-semibold text-teal-700 dark:text-teal-300">
                                {nombre}
                            </h3>
                            {descripcion && (
                                <p className="text-sm leading-5 sm:leading-6 text-zinc-600 dark:text-zinc-400">
                                    {descripcion}
                                </p>
                            )}
                        </div>
                        <Link
                            href="/turnos"
                            className="text-xs font-medium text-sky-700 hover:underline dark:text-sky-400"
                        >
                            Solicitar turno →
                        </Link>
                    </div>
                );
            })}
        </div>
    );
}