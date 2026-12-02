"use client";

import React, { useEffect, useState } from "react";
import { useSesion } from "@/frontend/context/sesion/provider";

interface ProfesionItem {
    _id: string;
    nombre: string;
}

interface ServicioItem {
    _id: string;
    nombre: string;
    duracionMin: number;
}

interface HorarioRow {
    diaSemana: number;
    horaInicio: string;
    horaFin: string;
}

interface ServicioConfigState {
    habilitado: boolean;
    horarios: HorarioRow[];
}

const DIAS_SEMANA = [
    { value: 1, label: "Lunes" },
    { value: 2, label: "Martes" },
    { value: 3, label: "Miércoles" },
    { value: 4, label: "Jueves" },
    { value: 5, label: "Viernes" },
    { value: 6, label: "Sábado" },
];

export default function MiPerfilMedicoPage() {
    const { usuarioDb } = useSesion();

    const [profesiones, setProfesiones] = useState<ProfesionItem[]>([]);
    const [servicios, setServicios] = useState<ServicioItem[]>([]);
    const [matricula, setMatricula] = useState("");
    const [tipoProfesionId, setTipoProfesionId] = useState("");
    const [configPorServicio, setConfigPorServicio] = useState<
        Record<string, ServicioConfigState>
    >({});

    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [mensaje, setMensaje] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        async function cargar() {
            setCargando(true);
            setError(null);
            try {
                const res = await fetch("/api/mi-medico");
                const data = await res.json();

                if (!res.ok) {
                    setError(data?.info?.message || "No se pudo cargar tu perfil médico.");
                    return;
                }

                const profs: ProfesionItem[] = Array.isArray(data?.details?.profesiones)
                    ? data.details.profesiones
                    : [];
                const servs: ServicioItem[] = Array.isArray(data?.details?.servicios)
                    ? data.details.servicios
                    : [];
                const med = data?.details?.medico;
                const vinculos = Array.isArray(data?.details?.medicoServicios)
                    ? data.details.medicoServicios
                    : [];

                setProfesiones(profs);
                setServicios(servs);

                if (med?.matricula) setMatricula(med.matricula);
                const profIdInicial =
                    (typeof med?.tipoProfesion === "string"
                        ? med.tipoProfesion
                        : med?.tipoProfesion?._id) ||
                    profs[0]?._id ||
                    "";
                setTipoProfesionId(profIdInicial);

                const mapaInicial: Record<string, ServicioConfigState> = {};
                for (const s of servs) {
                    const existente = vinculos.find(
                        (v: { servicio?: string | { _id: string } }) =>
                            (typeof v.servicio === "string" ? v.servicio : v.servicio?._id) ===
                            s._id
                    );
                    mapaInicial[s._id] = {
                        habilitado: Boolean(existente),
                        horarios:
                            Array.isArray(existente?.horarios) && existente.horarios.length > 0
                                ? existente.horarios
                                : [{ diaSemana: 1, horaInicio: "09:00", horaFin: "17:00" }],
                    };
                }
                setConfigPorServicio(mapaInicial);
            } catch {
                setError("Error de red al cargar los datos.");
            } finally {
                setCargando(false);
            }
        }

        cargar();
    }, []);

    function toggleServicio(servicioId: string) {
        setConfigPorServicio((prev) => {
            const actual = prev[servicioId] ?? {
                habilitado: false,
                horarios: [{ diaSemana: 1, horaInicio: "09:00", horaFin: "17:00" }],
            };
            return {
                ...prev,
                [servicioId]: { ...actual, habilitado: !actual.habilitado },
            };
        });
    }

    function agregarHorario(servicioId: string) {
        setConfigPorServicio((prev) => {
            const actual = prev[servicioId] ?? { habilitado: true, horarios: [] };
            return {
                ...prev,
                [servicioId]: {
                    ...actual,
                    habilitado: true,
                    horarios: [
                        ...actual.horarios,
                        { diaSemana: 2, horaInicio: "09:00", horaFin: "13:00" },
                    ],
                },
            };
        });
    }

    function actualizarHorario(
        servicioId: string,
        index: number,
        campo: keyof HorarioRow,
        valor: string | number
    ) {
        setConfigPorServicio((prev) => {
            const actual = prev[servicioId];
            if (!actual) return prev;
            const nuevos = actual.horarios.map((h, i) =>
                i === index ? { ...h, [campo]: valor } : h
            );
            return {
                ...prev,
                [servicioId]: { ...actual, horarios: nuevos },
            };
        });
    }

    function quitarHorario(servicioId: string, index: number) {
        setConfigPorServicio((prev) => {
            const actual = prev[servicioId];
            if (!actual) return prev;
            const nuevos = actual.horarios.filter((_, i) => i !== index);
            return {
                ...prev,
                [servicioId]: {
                    ...actual,
                    horarios:
                        nuevos.length > 0
                            ? nuevos
                            : [{ diaSemana: 1, horaInicio: "09:00", horaFin: "17:00" }],
                },
            };
        });
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setMensaje(null);
        setError(null);

        const serviciosAsignados = Object.entries(configPorServicio)
            .filter(([, cfg]) => cfg.habilitado)
            .map(([servicioId, cfg]) => ({
                servicioId,
                horarios: cfg.horarios,
            }));

        setGuardando(true);
        try {
            const res = await fetch("/api/mi-medico", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    matricula,
                    tipoProfesionId,
                    serviciosAsignados,
                }),
            });
            const data = await res.json();

            if (!res.ok) {
                setError(data?.info?.message || "No se pudieron guardar los cambios.");
            } else {
                setMensaje(data?.info?.message || "Perfil médico actualizado.");
            }
        } catch {
            setError("Error de red al guardar.");
        } finally {
            setGuardando(false);
        }
    }

    return (
        <div className="flex min-h-screen flex-col bg-zinc-50 font-sans dark:bg-black">
            <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 sm:gap-8 px-2 pt-14 sm:pt-20 pb-8 sm:px-10">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-sky-700 dark:text-sky-400">
                        Mi perfil médico y horarios
                    </h1>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        {usuarioDb
                            ? `${usuarioDb.nombre ?? ""} ${usuarioDb.apellido ?? ""} (${usuarioDb.email ?? ""})`
                            : "Completá tu matrícula, profesión y franjas horarias por servicio."}
                    </p>
                </div>

                {cargando ? (
                    <p className="text-sm text-zinc-500">Cargando...</p>
                ) : (
                    <form
                        onSubmit={handleSubmit}
                        className="flex flex-col gap-6 rounded-2xl border border-black/[.08] bg-white p-3 sm:p-6 dark:border-white/[.145] dark:bg-zinc-950/60"
                    >
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <label className="flex flex-col gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                                Matrícula profesional
                                <input
                                    required
                                    value={matricula}
                                    onChange={(e) => setMatricula(e.target.value)}
                                    placeholder="Ej. MP-1234"
                                    className="h-10 rounded-lg border border-black/[.12] bg-transparent px-3 text-sm dark:border-white/[.16]"
                                />
                            </label>

                            <label className="flex flex-col gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                                Profesión
                                <select
                                    required
                                    value={tipoProfesionId}
                                    onChange={(e) => setTipoProfesionId(e.target.value)}
                                    className="h-10 rounded-lg border border-black/[.12] bg-transparent px-3 text-sm dark:border-white/[.16]"
                                >
                                    <option value="">Seleccionar profesión...</option>
                                    {profesiones.map((p) => (
                                        <option key={p._id} value={p._id}>
                                            {p.nombre}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        </div>

                        <div className="flex flex-col gap-3">
                            <h2 className="text-sm font-semibold text-teal-700 dark:text-teal-300">
                                Servicios que brindás y horarios (lunes a sábado)
                            </h2>

                            {servicios.map((srv) => {
                                const cfg = configPorServicio[srv._id] ?? {
                                    habilitado: false,
                                    horarios: [
                                        { diaSemana: 1, horaInicio: "09:00", horaFin: "17:00" },
                                    ],
                                };

                                return (
                                    <div
                                        key={srv._id}
                                        className="flex flex-col gap-2 sm:gap-3 rounded-xl border border-black/[.08] p-3 sm:p-4 dark:border-white/[.145]"
                                    >
                                        <div className="flex items-center justify-between gap-1 sm:gap-2">
                                            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                                                <input
                                                    type="checkbox"
                                                    checked={cfg.habilitado}
                                                    onChange={() => toggleServicio(srv._id)}
                                                />
                                                <span>
                                                    {srv.nombre} ({srv.duracionMin} min)
                                                </span>
                                            </label>

                                            {cfg.habilitado && (
                                                <button
                                                    type="button"
                                                    onClick={() => agregarHorario(srv._id)}
                                                    className="rounded-lg border border-black/[.12] px-2.5 py-1 text-xs dark:border-white/[.16]"
                                                >
                                                    + Agregar día
                                                </button>
                                            )}
                                        </div>

                                        {cfg.habilitado && (
                                            <div className="flex flex-col gap-2 pl-0 sm:pl-5">
                                                {cfg.horarios.map((h, idx) => (
                                                    <div
                                                        key={idx}
                                                        className="flex flex-wrap items-center gap-2 text-xs"
                                                    >
                                                        <select
                                                            value={h.diaSemana}
                                                            onChange={(e) =>
                                                                actualizarHorario(
                                                                    srv._id,
                                                                    idx,
                                                                    "diaSemana",
                                                                    Number(e.target.value)
                                                                )
                                                            }
                                                            className="h-9 rounded-lg border border-black/[.12] bg-transparent px-2 dark:border-white/[.16]"
                                                        >
                                                            {DIAS_SEMANA.map((d) => (
                                                                <option key={d.value} value={d.value}>
                                                                    {d.label}
                                                                </option>
                                                            ))}
                                                        </select>

                                                        <input
                                                            type="time"
                                                            value={h.horaInicio}
                                                            onChange={(e) =>
                                                                actualizarHorario(
                                                                    srv._id,
                                                                    idx,
                                                                    "horaInicio",
                                                                    e.target.value
                                                                )
                                                            }
                                                            className="h-9 rounded-lg border border-black/[.12] bg-transparent px-2 dark:border-white/[.16]"
                                                        />

                                                        <span>a</span>

                                                        <input
                                                            type="time"
                                                            value={h.horaFin}
                                                            onChange={(e) =>
                                                                actualizarHorario(
                                                                    srv._id,
                                                                    idx,
                                                                    "horaFin",
                                                                    e.target.value
                                                                )
                                                            }
                                                            className="h-9 rounded-lg border border-black/[.12] bg-transparent px-2 dark:border-white/[.16]"
                                                        />

                                                        {cfg.horarios.length > 1 && (
                                                            <button
                                                                type="button"
                                                                onClick={() => quitarHorario(srv._id, idx)}
                                                                className="text-red-600 dark:text-red-400"
                                                            >
                                                                Quitar
                                                            </button>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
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
                            disabled={guardando}
                            className="flex h-11 items-center justify-center rounded-full bg-foreground px-6 text-sm font-medium text-background transition-colors hover:bg-[#383838] disabled:opacity-50 dark:hover:bg-[#ccc]"
                        >
                            {guardando ? "Guardando..." : "Guardar perfil y horarios"}
                        </button>
                    </form>
                )}
            </main>
        </div>
    );
}