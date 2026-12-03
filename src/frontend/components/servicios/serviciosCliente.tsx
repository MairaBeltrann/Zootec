"use client";

import React, { useEffect, useState } from "react";
import { useSesion } from "@/frontend/context/sesion/provider";
import ServiciosListaSkeleton from "./serviciosListaSkeleton";

interface ServicioDoc {
    _id: string;
    nombre: string;
    descripcion?: string;
    precio: number;
    porcentajeReserva: number;
    duracionMin: number;
}

export default function ServiciosCliente() {
    const { rol, isLoaded } = useSesion();
    const esAdmin = isLoaded && rol === "admin";

    const [cargando, setCargando] = useState<boolean>(true);
    const [servicios, setServicios] = useState<ServicioDoc[]>([]);
    const [nombre, setNombre] = useState("");
    const [descripcion, setDescripcion] = useState("");
    const [precio, setPrecio] = useState("");
    const [duracionMin, setDuracionMin] = useState("30");
    const [error, setError] = useState<string | null>(null);

    async function cargarServicios() {
        setCargando(true);
        try {
            const res = await fetch("/api/servicios");
            const data = await res.json();
            if (Array.isArray(data?.details)) {
                setServicios(data.details);
            }
        } catch {
            setError("No se pudieron cargar los servicios.");
        } finally {
            setCargando(false);
        }
    }

    useEffect(() => {
        cargarServicios();
    }, []);

    async function crearServicio(e: React.FormEvent) {
        e.preventDefault();
        if (!esAdmin) return;
        setError(null);
        try {
            const res = await fetch("/api/servicios", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    nombre,
                    descripcion: descripcion || undefined,
                    precio: Number(precio),
                    porcentajeReserva: 10,
                    duracionMin: Number(duracionMin),
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data?.info?.message || "No se pudo crear el servicio.");
            } else {
                setNombre("");
                setDescripcion("");
                setPrecio("");
                await cargarServicios();
            }
        } catch {
            setError("Error de red al crear el servicio.");
        }
    }

    return (
        <div className="flex min-h-screen flex-col bg-zinc-50 font-sans dark:bg-black">
            <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 sm:gap-8 px-2 pt-14 sm:pt-20 pb-8 sm:px-10">
                <div className="flex flex-col gap-1 sm:gap-2">
                    <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-sky-700 dark:text-sky-400">
                        Servicios y tarifas
                    </h1>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        Prestaciones de la clínica con seña predeterminada del 10%.
                    </p>
                </div>

                {error && !esAdmin && (
                    <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
                )}

                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                    {esAdmin && (
                        <form
                            onSubmit={crearServicio}
                            className="flex flex-col gap-4 rounded-2xl border border-black/[.08] bg-white p-6 dark:border-white/[.145] dark:bg-zinc-950/60 lg:col-span-4"
                        >
                            <h2 className="text-base font-semibold text-teal-700 dark:text-teal-300">
                                Agregar servicio
                            </h2>

                            <label className="flex flex-col gap-1 text-xs font-medium">
                                Nombre
                                <input
                                    required
                                    value={nombre}
                                    onChange={(e) => setNombre(e.target.value)}
                                    placeholder="Ej. Peluquería y Baño"
                                    className="h-10 rounded-lg border border-black/[.12] bg-transparent px-3 text-sm dark:border-white/[.16]"
                                />
                            </label>

                            <label className="flex flex-col gap-1 text-xs font-medium">
                                Precio total (ARS)
                                <input
                                    type="number"
                                    required
                                    min={0}
                                    value={precio}
                                    onChange={(e) => setPrecio(e.target.value)}
                                    className="h-10 rounded-lg border border-black/[.12] bg-transparent px-3 text-sm dark:border-white/[.16]"
                                />
                            </label>

                            <label className="flex flex-col gap-1 text-xs font-medium">
                                Duración (minutos)
                                <input
                                    type="number"
                                    required
                                    min={5}
                                    value={duracionMin}
                                    onChange={(e) => setDuracionMin(e.target.value)}
                                    className="h-10 rounded-lg border border-black/[.12] bg-transparent px-3 text-sm dark:border-white/[.16]"
                                />
                            </label>

                            <label className="flex flex-col gap-1 text-xs font-medium">
                                Descripción
                                <input
                                    value={descripcion}
                                    onChange={(e) => setDescripcion(e.target.value)}
                                    className="h-10 rounded-lg border border-black/[.12] bg-transparent px-3 text-sm dark:border-white/[.16]"
                                />
                            </label>

                            {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}

                            <button
                                type="submit"
                                className="flex h-11 items-center justify-center rounded-full bg-foreground px-6 text-sm font-medium text-background hover:bg-[#383838] dark:hover:bg-[#ccc]"
                            >
                                Guardar servicio
                            </button>
                        </form>
                    )}

                    <section
                        aria-busy={cargando}
                        className={`grid grid-cols-1 gap-2 sm:gap-4 self-start sm:grid-cols-2 ${
                            esAdmin ? "lg:col-span-8" : "lg:col-span-12 xl:grid-cols-3"
                        }`}
                    >
                        {cargando ? (
                            <ServiciosListaSkeleton />
                        ) : servicios.length === 0 ? (
                            <p className="text-sm text-zinc-500 dark:text-zinc-400">
                                No hay servicios cargados todavía.
                            </p>
                        ) : (
                            servicios.map((s) => (
                                <div
                                    key={s._id}
                                    className="flex min-h-[116px] sm:min-h-[136px] flex-col justify-between gap-2 sm:gap-3 rounded-2xl border border-black/[.08] bg-white p-3 sm:p-5 dark:border-white/[.145] dark:bg-zinc-950/60"
                                >
                                    <div>
                                        <h2 className="text-base font-semibold text-teal-700 dark:text-teal-300">
                                            {s.nombre}
                                        </h2>
                                        {s.descripcion && (
                                            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                                                {s.descripcion}
                                            </p>
                                        )}
                                    </div>
                                    <div className="flex items-center justify-between font-mono text-xs">
                                        <span>${s.precio} ARS</span>
                                        <span className="text-sky-700 dark:text-sky-400">
                                            Seña {s.porcentajeReserva}%: $
                                            {((s.precio * s.porcentajeReserva) / 100).toFixed(2)}
                                        </span>
                                    </div>
                                </div>
                            ))
                        )}
                    </section>
                </div>
            </main>
        </div>
    );
}