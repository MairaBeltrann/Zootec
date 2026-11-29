"use client";

import React, { useEffect, useState } from "react";

interface ServicioItem {
    _id: string;
    nombre: string;
    precio: number;
    porcentajeReserva: number;
    duracionMin: number;
}

interface AnimalItem {
    _id: string;
    nombre: string;
    raza?: string;
    duenio?: string | { _id: string; nombre?: string; apellido?: string };
}

interface TurnoItem {
    _id: string;
    fechaHora: string;
    duracionMin: number;
    estado: string;
    notas?: string;
    animal?: { nombre?: string; raza?: string };
    servicio?: { nombre?: string; precio?: number; porcentajeReserva?: number };
    usuario?: { nombre?: string; apellido?: string };
}

export default function TurnosCliente() {
    const [servicios, setServicios] = useState<ServicioItem[]>([]);
    const [animales, setAnimales] = useState<AnimalItem[]>([]);
    const [turnos, setTurnos] = useState<TurnoItem[]>([]);

    const [animalId, setAnimalId] = useState("");
    const [servicioId, setServicioId] = useState("");
    const [medicoId, setMedicoId] = useState("");
    const [sucursalId, setSucursalId] = useState("");
    const [fechaHora, setFechaHora] = useState("");
    const [notas, setNotas] = useState("");

    const [mensaje, setMensaje] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);

    const servicioSeleccionado = servicios.find((s) => s._id === servicioId);
    const montoSenaEstimado = servicioSeleccionado
        ? ((servicioSeleccionado.precio * servicioSeleccionado.porcentajeReserva) / 100).toFixed(2)
        : "0.00";

    async function cargarDatos() {
        try {
            const [resServ, resAnim, resTurn] = await Promise.all([
                fetch("/api/servicios"),
                fetch("/api/animales"),
                fetch("/api/turnos"),
            ]);

            const [dataServ, dataAnim, dataTurn] = await Promise.all([
                resServ.json(),
                resAnim.json(),
                resTurn.json(),
            ]);

            if (Array.isArray(dataServ?.details)) setServicios(dataServ.details);
            if (Array.isArray(dataAnim?.details)) setAnimales(dataAnim.details);
            if (Array.isArray(dataTurn?.details)) setTurnos(dataTurn.details);
        } catch {
            setError("No se pudieron cargar los datos iniciales de turnos.");
        }
    }

    useEffect(() => {
        cargarDatos();
    }, []);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setMensaje(null);
        setError(null);

        const fechaObj = new Date(fechaHora);
        if (!Number.isNaN(fechaObj.getTime()) && fechaObj.getDay() === 0) {
            setError("No se pueden reservar turnos los domingos.");
            return;
        }

        const animalObj = animales.find((a) => a._id === animalId);
        const duenioId =
            typeof animalObj?.duenio === "string"
                ? animalObj.duenio
                : animalObj?.duenio?._id;

        setEnviando(true);
        try {
            const res = await fetch("/api/turnos", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    animal: animalId,
                    usuario: duenioId,
                    medico: medicoId,
                    servicio: servicioId,
                    sucursal: sucursalId,
                    fechaHora,
                    notas,
                }),
            });
            const data = await res.json();

            if (!res.ok) {
                setError(data?.info?.message || "No se pudo registrar el turno.");
            } else {
                setMensaje(data?.info?.message || "Turno reservado correctamente.");
                setFechaHora("");
                setNotas("");
                await cargarDatos();
            }
        } catch {
            setError("Error de red al crear el turno.");
        } finally {
            setEnviando(false);
        }
    }

    return (
        <div className="flex min-h-screen flex-col bg-zinc-50 font-sans dark:bg-black">
            <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-8 px-6 pt-28 pb-16 sm:px-10">
                <div className="flex flex-col gap-2">
                    <h1 className="text-3xl font-semibold tracking-tight text-sky-700 dark:text-sky-400">
                        Reserva y control de turnos
                    </h1>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        Selección de mascota, servicio y día hábil con cálculo automático de seña no
                        reembolsable del 10%.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                    <form
                        onSubmit={handleSubmit}
                        className="flex flex-col gap-4 rounded-2xl border border-black/[.08] bg-white p-6 dark:border-white/[.145] dark:bg-zinc-950/60 lg:col-span-5"
                    >
                        <h2 className="text-base font-semibold text-teal-700 dark:text-teal-300">
                            Nuevo turno
                        </h2>

                        <label className="flex flex-col gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                            Mascota
                            <select
                                required
                                value={animalId}
                                onChange={(e) => setAnimalId(e.target.value)}
                                className="h-10 rounded-lg border border-black/[.12] bg-transparent px-3 text-sm dark:border-white/[.16]"
                            >
                                <option value="">Seleccionar mascota...</option>
                                {animales.map((a) => (
                                    <option key={a._id} value={a._id}>
                                        {a.nombre} {a.raza ? `(${a.raza})` : ""}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="flex flex-col gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                            Servicio
                            <select
                                required
                                value={servicioId}
                                onChange={(e) => setServicioId(e.target.value)}
                                className="h-10 rounded-lg border border-black/[.12] bg-transparent px-3 text-sm dark:border-white/[.16]"
                            >
                                <option value="">Seleccionar servicio...</option>
                                {servicios.map((s) => (
                                    <option key={s._id} value={s._id}>
                                        {s.nombre} — ${s.precio} ({s.duracionMin} min)
                                    </option>
                                ))}
                            </select>
                        </label>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <label className="flex flex-col gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                                ID Médico
                                <input
                                    required
                                    value={medicoId}
                                    onChange={(e) => setMedicoId(e.target.value)}
                                    placeholder="ObjectId del médico"
                                    className="h-10 rounded-lg border border-black/[.12] bg-transparent px-3 text-sm dark:border-white/[.16]"
                                />
                            </label>

                            <label className="flex flex-col gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                                ID Sucursal
                                <input
                                    required
                                    value={sucursalId}
                                    onChange={(e) => setSucursalId(e.target.value)}
                                    placeholder="ObjectId de sucursal"
                                    className="h-10 rounded-lg border border-black/[.12] bg-transparent px-3 text-sm dark:border-white/[.16]"
                                />
                            </label>
                        </div>

                        <label className="flex flex-col gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                            Fecha y hora (lunes a sábado)
                            <input
                                type="datetime-local"
                                required
                                value={fechaHora}
                                onChange={(e) => setFechaHora(e.target.value)}
                                className="h-10 rounded-lg border border-black/[.12] bg-transparent px-3 text-sm dark:border-white/[.16]"
                            />
                        </label>

                        <label className="flex flex-col gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                            Notas
                            <input
                                value={notas}
                                onChange={(e) => setNotas(e.target.value)}
                                placeholder="Motivo o aclaraciones"
                                className="h-10 rounded-lg border border-black/[.12] bg-transparent px-3 text-sm dark:border-white/[.16]"
                            />
                        </label>

                        <div className="rounded-xl border border-black/[.08] bg-zinc-50 p-4 dark:border-white/[.145] dark:bg-white/[.03]">
                            <div className="flex items-center justify-between text-xs">
                                <span className="text-zinc-600 dark:text-zinc-400">
                                    Seña requerida ({servicioSeleccionado?.porcentajeReserva ?? 10}%):
                                </span>
                                <span className="font-mono text-sm font-semibold text-teal-700 dark:text-teal-300">
                                    ${montoSenaEstimado} ARS
                                </span>
                            </div>
                            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                                Seña no reembolsable ante inasistencia.
                            </p>
                        </div>

                        {error && (
                            <p className="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
                                {error}
                            </p>
                        )}
                        {mensaje && (
                            <p className="rounded-lg bg-teal-500/10 px-3 py-2 text-xs text-teal-700 dark:text-teal-300">
                                {mensaje}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={enviando}
                            className="mt-1 flex h-11 items-center justify-center rounded-full bg-foreground px-6 text-sm font-medium text-background transition-colors hover:bg-[#383838] disabled:opacity-50 dark:hover:bg-[#ccc]"
                        >
                            {enviando ? "Reservando..." : "Confirmar reserva"}
                        </button>
                    </form>

                    <section className="flex flex-col gap-4 rounded-2xl border border-black/[.08] bg-white p-6 dark:border-white/[.145] dark:bg-zinc-950/60 lg:col-span-7">
                        <h2 className="text-base font-semibold text-teal-700 dark:text-teal-300">
                            Agenda de turnos ({turnos.length})
                        </h2>

                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                            {turnos.map((turno) => (
                                <div
                                    key={turno._id}
                                    className="flex flex-col justify-between gap-2 rounded-xl border border-black/[.08] p-4 dark:border-white/[.145]"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-sm font-semibold text-sky-700 dark:text-sky-400">
                                            {turno.servicio?.nombre ?? "Servicio"}
                                        </span>
                                        <span className="rounded-full bg-black/[.05] px-2.5 py-0.5 font-mono text-[11px] dark:bg-white/[.08]">
                                            {turno.estado}
                                        </span>
                                    </div>
                                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                        Mascota: <strong>{turno.animal?.nombre ?? "—"}</strong>
                                    </p>
                                    <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                                        {new Date(turno.fechaHora).toLocaleString("es-AR")}
                                    </p>
                                </div>
                            ))}
                            {turnos.length === 0 && (
                                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                                    No hay turnos cargados todavía.
                                </p>
                            )}
                        </div>
                    </section>
                </div>
            </main>
        </div>
    );
}