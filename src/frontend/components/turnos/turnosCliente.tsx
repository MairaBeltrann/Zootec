"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSesion } from "@/frontend/context/sesion/provider";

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

interface HorarioRegla {
    diaSemana: number;
    horaInicio: string;
    horaFin: string;
}

interface MedicoDoc {
    _id: string;
    activo?: boolean;
    matricula?: string;
    usuario?: { nombre?: string; apellido?: string };
    tipoProfesion?: { nombre?: string };
}

interface MedicoServicioItem {
    _id: string;
    medico: string | MedicoDoc;
    servicio: string | { _id: string; nombre?: string; duracionMin?: number };
    horarios: HorarioRegla[];
}

interface SucursalItem {
    _id: string;
    nombre: string;
    direccion?: { calle?: string; numero?: string; ciudad?: string };
}

interface TurnoItem {
    _id: string;
    fechaHora: string;
    duracionMin: number;
    estado: string;
    notas?: string;
    medico?: string | { _id: string; usuario?: { nombre?: string; apellido?: string } };
    animal?: { nombre?: string; raza?: string };
    servicio?: { nombre?: string; precio?: number; porcentajeReserva?: number };
    sucursal?: { nombre?: string };
    usuario?: { nombre?: string; apellido?: string };
}

function aMinutos(hhmm: string): number {
    const [h, m] = hhmm.split(":").map(Number);
    return h * 60 + m;
}

function aHoraTexto(minutos: number): string {
    const h = Math.floor(minutos / 60);
    const m = minutos % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export default function TurnosCliente() {
    const { usuarioDb } = useSesion();

    const [servicios, setServicios] = useState<ServicioItem[]>([]);
    const [animales, setAnimales] = useState<AnimalItem[]>([]);
    const [medicoServicios, setMedicoServicios] = useState<MedicoServicioItem[]>([]);
    const [sucursales, setSucursales] = useState<SucursalItem[]>([]);
    const [turnos, setTurnos] = useState<TurnoItem[]>([]);

    const [animalId, setAnimalId] = useState("");
    const [servicioId, setServicioId] = useState("");
    const [medicoId, setMedicoId] = useState("");
    const [sucursalId, setSucursalId] = useState("");
    const [fecha, setFecha] = useState("");
    const [horaSlot, setHoraSlot] = useState("");
    const [notas, setNotas] = useState("");

    const [mensaje, setMensaje] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);

    const servicioSeleccionado = servicios.find((s) => s._id === servicioId);
    const montoSenaEstimado = servicioSeleccionado
        ? ((servicioSeleccionado.precio * servicioSeleccionado.porcentajeReserva) / 100).toFixed(2)
        : "0.00";

    const medicosDisponibles = useMemo(() => {
        const filtrados = medicoServicios.filter((ms) => {
            const msServId =
                typeof ms.servicio === "string" ? ms.servicio : ms.servicio?._id;
            const medObj = typeof ms.medico === "string" ? null : ms.medico;
            return (!servicioId || msServId === servicioId) && Boolean(medObj?._id);
        });

        const mapa = new Map<string, MedicoDoc>();
        for (const item of filtrados) {
            const medObj = typeof item.medico === "string" ? null : item.medico;
            if (medObj?._id) {
                mapa.set(medObj._id, medObj);
            }
        }
        return Array.from(mapa.values());
    }, [medicoServicios, servicioId]);

    const horariosDisponibles = useMemo(() => {
        if (!fecha || !medicoId || !servicioSeleccionado) return [];

        const fechaBase = new Date(`${fecha}T00:00:00`);
        if (Number.isNaN(fechaBase.getTime())) return [];

        const diaSemana = fechaBase.getDay();
        if (diaSemana === 0) return [];

        const vinculo = medicoServicios.find((ms) => {
            const msMedicoId = typeof ms.medico === "string" ? ms.medico : ms.medico?._id;
            const msServId =
                typeof ms.servicio === "string" ? ms.servicio : ms.servicio?._id;
            return msMedicoId === medicoId && msServId === servicioId;
        });
        if (!vinculo) return [];

        const reglasDia = vinculo.horarios.filter((h) => h.diaSemana === diaSemana);
        const duracion = servicioSeleccionado.duracionMin || 30;

        const ocupados = turnos
            .filter((t) => {
                const tMedicoId = typeof t.medico === "string" ? t.medico : t.medico?._id;
                if (tMedicoId !== medicoId || t.estado === "cancelado") return false;
                const inicio = new Date(t.fechaHora).getTime();
                const fin = inicio + (t.duracionMin || duracion) * 60_000;
                const diaInicio = new Date(`${fecha}T00:00:00`).getTime();
                const diaFin = new Date(`${fecha}T23:59:59`).getTime();
                return fin > diaInicio && inicio < diaFin;
            })
            .map((t) => {
                const inicioDate = new Date(t.fechaHora);
                const startMin = inicioDate.getHours() * 60 + inicioDate.getMinutes();
                const endMin = startMin + (t.duracionMin || duracion);
                return { startMin, endMin };
            });

        const slots: string[] = [];
        for (const regla of reglasDia) {
            const inicioRango = aMinutos(regla.horaInicio);
            const finRango = aMinutos(regla.horaFin);

            for (let cursor = inicioRango; cursor + duracion <= finRango; cursor += duracion) {
                const slotFin = cursor + duracion;
                const choca = ocupados.some(
                    (o) => cursor < o.endMin && slotFin > o.startMin
                );
                if (!choca) {
                    slots.push(aHoraTexto(cursor));
                }
            }
        }

        return slots;
    }, [fecha, medicoId, servicioSeleccionado, servicioId, medicoServicios, turnos]);

    async function cargarDatos() {
        try {
            const [resServ, resAnim, resTurn, resSuc, resMs] = await Promise.all([
                fetch("/api/servicios"),
                fetch("/api/animales"),
                fetch("/api/turnos"),
                fetch("/api/sucursales"),
                fetch("/api/medico-servicios"),
            ]);

            const [dataServ, dataAnim, dataTurn, dataSuc, dataMs] = await Promise.all([
                resServ.json(),
                resAnim.json(),
                resTurn.json(),
                resSuc.json(),
                resMs.json(),
            ]);

            const listaServicios: ServicioItem[] = Array.isArray(dataServ?.details)
                ? dataServ.details
                : [];
            const listaMs: MedicoServicioItem[] = Array.isArray(dataMs?.details)
                ? dataMs.details
                : [];

            setServicios(listaServicios);
            setMedicoServicios(listaMs);

            if (listaServicios.length > 0) {
                setServicioId((prev) => {
                    if (prev) return prev;
                    const servicioConMedico = listaServicios.find((s) =>
                        listaMs.some((ms) => {
                            const msServId =
                                typeof ms.servicio === "string"
                                    ? ms.servicio
                                    : ms.servicio?._id;
                            return msServId === s._id && typeof ms.medico !== "string" && Boolean(ms.medico?._id);
                        })
                    );
                    return servicioConMedico?._id ?? listaServicios[0]._id;
                });
            }

            if (Array.isArray(dataAnim?.details)) {
                setAnimales(dataAnim.details);
                if (dataAnim.details.length > 0) {
                    setAnimalId((prev) => prev || dataAnim.details[0]._id);
                }
            }

            if (Array.isArray(dataTurn?.details)) {
                setTurnos(dataTurn.details);
            }

            if (Array.isArray(dataSuc?.details)) {
                setSucursales(dataSuc.details);
                if (dataSuc.details.length > 0) {
                    setSucursalId((prev) => prev || dataSuc.details[0]._id);
                }
            }
        } catch {
            setError("No se pudieron cargar los datos iniciales de turnos.");
        }
    }

    useEffect(() => {
        cargarDatos();
    }, []);

    useEffect(() => {
        if (medicosDisponibles.length === 0) {
            setMedicoId("");
            return;
        }
        const sigueDisponible = medicosDisponibles.some((m) => m._id === medicoId);
        if (!sigueDisponible) {
            setMedicoId(medicosDisponibles[0]._id);
        }
    }, [medicosDisponibles, medicoId]);

    useEffect(() => {
        setHoraSlot(horariosDisponibles[0] ?? "");
    }, [horariosDisponibles]);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setMensaje(null);
        setError(null);

        if (!fecha || !horaSlot) {
            setError("Seleccioná una fecha y un horario disponible.");
            return;
        }

        const fechaHoraCompleta = `${fecha}T${horaSlot}:00`;
        const fechaObj = new Date(fechaHoraCompleta);
        if (!Number.isNaN(fechaObj.getTime()) && fechaObj.getDay() === 0) {
            setError("No se pueden reservar turnos los domingos.");
            return;
        }

        const animalObj = animales.find((a) => a._id === animalId);
        const duenioId =
            (typeof animalObj?.duenio === "string"
                ? animalObj.duenio
                : animalObj?.duenio?._id) || usuarioDb?._id;

        if (!animalId || !servicioId || !medicoId || !sucursalId || !duenioId) {
            setError("Completá mascota, servicio, médico, sucursal y horario.");
            return;
        }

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
                    fechaHora: fechaHoraCompleta,
                    notas,
                }),
            });
            const data = await res.json();

            if (!res.ok) {
                setError(data?.info?.message || "No se pudo registrar el turno.");
            } else {
                setMensaje(data?.info?.message || "Turno reservado correctamente.");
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
                        Selección de mascota, servicio, médico y horario disponible con cálculo
                        automático de seña no reembolsable del 10%.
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
                                Médico
                                <select
                                    required
                                    value={medicoId}
                                    onChange={(e) => setMedicoId(e.target.value)}
                                    className="h-10 rounded-lg border border-black/[.12] bg-transparent px-3 text-sm dark:border-white/[.16]"
                                >
                                    <option value="">Seleccionar médico...</option>
                                    {medicosDisponibles.map((m) => (
                                        <option key={m._id} value={m._id}>
                                            {m.usuario?.nombre} {m.usuario?.apellido}
                                            {m.tipoProfesion?.nombre
                                                ? ` (${m.tipoProfesion.nombre})`
                                                : ""}
                                        </option>
                                    ))}
                                </select>
                            </label>

                            <label className="flex flex-col gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                                Sucursal
                                <select
                                    required
                                    value={sucursalId}
                                    onChange={(e) => setSucursalId(e.target.value)}
                                    className="h-10 rounded-lg border border-black/[.12] bg-transparent px-3 text-sm dark:border-white/[.16]"
                                >
                                    <option value="">Seleccionar sucursal...</option>
                                    {sucursales.map((suc) => (
                                        <option key={suc._id} value={suc._id}>
                                            {suc.nombre}
                                            {suc.direccion?.calle
                                                ? ` — ${suc.direccion.calle} ${suc.direccion.numero ?? ""}`
                                                : ""}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <label className="flex flex-col gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                                Fecha (lunes a sábado)
                                <input
                                    type="date"
                                    required
                                    value={fecha}
                                    onChange={(e) => setFecha(e.target.value)}
                                    className="h-10 rounded-lg border border-black/[.12] bg-transparent px-3 text-sm dark:border-white/[.16]"
                                />
                            </label>

                            <label className="flex flex-col gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                                Horario disponible
                                <select
                                    required
                                    value={horaSlot}
                                    onChange={(e) => setHoraSlot(e.target.value)}
                                    disabled={!fecha || horariosDisponibles.length === 0}
                                    className="h-10 rounded-lg border border-black/[.12] bg-transparent px-3 text-sm disabled:opacity-50 dark:border-white/[.16]"
                                >
                                    <option value="">
                                        {!fecha
                                            ? "Elegí una fecha..."
                                            : horariosDisponibles.length > 0
                                              ? "Seleccionar hora..."
                                              : "Sin horarios libres"}
                                    </option>
                                    {horariosDisponibles.map((slot) => (
                                        <option key={slot} value={slot}>
                                            {slot} hs
                                        </option>
                                    ))}
                                </select>
                            </label>
                        </div>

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
                            disabled={enviando || !horaSlot}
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
                                    {turno.sucursal?.nombre && (
                                        <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                            Sucursal: {turno.sucursal.nombre}
                                        </p>
                                    )}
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