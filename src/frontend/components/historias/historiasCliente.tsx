"use client";

import React, { useState } from "react";

interface DetalleItem {
    _id: string;
    fechaRevision: string;
    observacion: string;
    tratamiento?: string;
}

export default function HistoriasCliente() {
    const [animalConsulta, setAnimalConsulta] = useState("");
    const [detalles, setDetalles] = useState<DetalleItem[]>([]);
    const [animalId, setAnimalId] = useState("");
    const [creadaPor, setCreadaPor] = useState("");
    const [observacion, setObservacion] = useState("");
    const [tratamiento, setTratamiento] = useState("");
    const [mensaje, setMensaje] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    async function buscarHistoria(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        setMensaje(null);

        try {
            const res = await fetch(
                `/api/historias-clinicas?animal=${encodeURIComponent(animalConsulta.trim())}`
            );
            const data = await res.json();
            if (!res.ok) {
                setDetalles([]);
                setError(data?.info?.message || "No se encontró la historia clínica.");
            } else {
                setDetalles(Array.isArray(data?.details?.detalles) ? data.details.detalles : []);
            }
        } catch {
            setError("Error al consultar la historia clínica.");
        }
    }

    async function registrarEvolucion(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        setMensaje(null);

        try {
            const res = await fetch("/api/historias-clinicas", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    animal: animalId,
                    creadaPor,
                    observacion,
                    tratamiento: tratamiento || undefined,
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data?.info?.message || "No se pudo guardar el registro clínico.");
            } else {
                setMensaje("Evolución clínica registrada.");
                setObservacion("");
                setTratamiento("");
            }
        } catch {
            setError("Error de red al guardar la evolución.");
        }
    }

    return (
        <div className="flex min-h-screen flex-col bg-zinc-50 font-sans dark:bg-black">
            <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-8 px-6 pt-28 pb-16 sm:px-10">
                <div className="flex flex-col gap-2">
                    <h1 className="text-3xl font-semibold tracking-tight text-sky-700 dark:text-sky-400">
                        Historias clínicas digitales
                    </h1>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        Consulta de revisiones y carga de diagnósticos o tratamientos médicos.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                    <form
                        onSubmit={registrarEvolucion}
                        className="flex flex-col gap-4 rounded-2xl border border-black/[.08] bg-white p-6 dark:border-white/[.145] dark:bg-zinc-950/60 lg:col-span-5"
                    >
                        <h2 className="text-base font-semibold text-teal-700 dark:text-teal-300">
                            Cargar atención médica
                        </h2>

                        <label className="flex flex-col gap-1 text-xs font-medium">
                            ID Mascota
                            <input
                                required
                                value={animalId}
                                onChange={(e) => setAnimalId(e.target.value)}
                                placeholder="ObjectId del animal"
                                className="h-10 rounded-lg border border-black/[.12] bg-transparent px-3 text-sm dark:border-white/[.16]"
                            />
                        </label>

                        <label className="flex flex-col gap-1 text-xs font-medium">
                            ID Médico
                            <input
                                required
                                value={creadaPor}
                                onChange={(e) => setCreadaPor(e.target.value)}
                                placeholder="ObjectId del médico"
                                className="h-10 rounded-lg border border-black/[.12] bg-transparent px-3 text-sm dark:border-white/[.16]"
                            />
                        </label>

                        <label className="flex flex-col gap-1 text-xs font-medium">
                            Observación / Diagnóstico
                            <textarea
                                required
                                rows={3}
                                value={observacion}
                                onChange={(e) => setObservacion(e.target.value)}
                                className="rounded-lg border border-black/[.12] bg-transparent p-3 text-sm dark:border-white/[.16]"
                            />
                        </label>

                        <label className="flex flex-col gap-1 text-xs font-medium">
                            Tratamiento indicado
                            <textarea
                                rows={2}
                                value={tratamiento}
                                onChange={(e) => setTratamiento(e.target.value)}
                                className="rounded-lg border border-black/[.12] bg-transparent p-3 text-sm dark:border-white/[.16]"
                            />
                        </label>

                        <button
                            type="submit"
                            className="flex h-11 items-center justify-center rounded-full bg-foreground px-6 text-sm font-medium text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
                        >
                            Guardar en historia clínica
                        </button>
                    </form>

                    <section className="flex flex-col gap-4 rounded-2xl border border-black/[.08] bg-white p-6 dark:border-white/[.145] dark:bg-zinc-950/60 lg:col-span-7">
                        <h2 className="text-base font-semibold text-teal-700 dark:text-teal-300">
                            Consultar historial por mascota
                        </h2>

                        <form onSubmit={buscarHistoria} className="flex flex-col gap-3 sm:flex-row">
                            <input
                                required
                                value={animalConsulta}
                                onChange={(e) => setAnimalConsulta(e.target.value)}
                                placeholder="Ingresá ObjectId de la mascota"
                                className="h-10 flex-1 rounded-lg border border-black/[.12] bg-transparent px-3 text-sm dark:border-white/[.16]"
                            />
                            <button
                                type="submit"
                                className="h-10 rounded-full border border-black/[.12] px-5 text-sm font-medium transition-colors hover:bg-black/[.04] dark:border-white/[.16] dark:hover:bg-white/[.06]"
                            >
                                Buscar
                            </button>
                        </form>

                        {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
                        {mensaje && (
                            <p className="text-xs text-teal-700 dark:text-teal-300">{mensaje}</p>
                        )}

                        <div className="flex flex-col gap-3">
                            {detalles.map((d) => (
                                <div
                                    key={d._id}
                                    className="rounded-xl border border-black/[.08] p-4 dark:border-white/[.145]"
                                >
                                    <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                                        {new Date(d.fechaRevision).toLocaleDateString("es-AR")}
                                    </p>
                                    <p className="mt-1 text-sm text-zinc-800 dark:text-zinc-200">
                                        {d.observacion}
                                    </p>
                                    {d.tratamiento && (
                                        <p className="mt-1 text-xs text-teal-700 dark:text-teal-300">
                                            Tratamiento: {d.tratamiento}
                                        </p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </section>
                </div>
            </main>
        </div>
    );
}