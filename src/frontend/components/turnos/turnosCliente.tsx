"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSesion } from "@/frontend/context/sesion/provider";

import ComprobanteTurno from "@/frontend/components/turnos/comprobanteTurno";
import TurnosListaSkeleton from "./turnosListaSkeleton";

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
    usuario?: string | { _id?: string; nombre?: string; apellido?: string };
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
    medico?:
    | string
    | {
        _id: string;
        usuario?: string | { _id?: string; nombre?: string; apellido?: string };
    };
    animal?: { _id?: string; nombre?: string; raza?: string };
    servicio?: { nombre?: string; precio?: number; porcentajeReserva?: number };
    sucursal?: { nombre?: string };
    usuario?: { nombre?: string; apellido?: string; telefono?: string };
}

const NOMBRES_DIA_CORTO: Record<number, string> = {
    1: "Lun",
    2: "Mar",
    3: "Mié",
    4: "Jue",
    5: "Vie",
    6: "Sáb",
};

function aMinutos(hhmm: string): number {
    const [h, m] = hhmm.split(":").map(Number);
    return h * 60 + m;
}

function aHoraTexto(minutos: number): string {
    const h = Math.floor(minutos / 60);
    const m = minutos % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function formatearFechaLocalISO(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function calcularSlotsParaFecha(params: {
    fechaStr: string;
    reglasDia: HorarioRegla[];
    duracion: number;
    medicoId: string;
    turnos: TurnoItem[];
}): string[] {
    const { fechaStr, reglasDia, duracion, medicoId, turnos } = params;
    if (!fechaStr || reglasDia.length === 0) return [];

    const diaInicio = new Date(`${fechaStr}T00:00:00`).getTime();
    const diaFin = new Date(`${fechaStr}T23:59:59`).getTime();

    const ocupados = turnos
        .filter((t) => {
            const tMedicoId = typeof t.medico === "string" ? t.medico : t.medico?._id;
            if (tMedicoId !== medicoId || t.estado === "cancelado") return false;
            const inicio = new Date(t.fechaHora).getTime();
            const fin = inicio + (t.duracionMin || duracion) * 60_000;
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
}

function etiquetaEstado(estado: string): string {
    switch (estado) {
        case "confirmado":
            return "Llamado / En atención";
        case "completado":
            return "Atendido";
        case "cancelado":
            return "Cancelado";
        case "ausente":
            return "Ausente";
        default:
            return "Pendiente";
    }
}

export default function TurnosCliente() {
    const { rol, usuarioDb } = useSesion();
    const esMedico = rol === "medico";

    const [cargando, setCargando] = useState(true);
    const [fechaMinima, setFechaMinima] = useState("");

    const [servicios, setServicios] = useState<ServicioItem[]>([]);
    const [animales, setAnimales] = useState<AnimalItem[]>([]);
    const [medicoServicios, setMedicoServicios] = useState<MedicoServicioItem[]>([]);
    const [sucursales, setSucursales] = useState<SucursalItem[]>([]);
    const [turnos, setTurnos] = useState<TurnoItem[]>([]);
    const [miMedicoId, setMiMedicoId] = useState<string | null>(null);

    const [animalId, setAnimalId] = useState("");
    const [servicioId, setServicioId] = useState("");
    const [medicoId, setMedicoId] = useState("");
    const [sucursalId, setSucursalId] = useState("");
    const [fecha, setFecha] = useState("");
    const [horaSlot, setHoraSlot] = useState("");
    const [notas, setNotas] = useState("");

    const [filtroEstadoMedico, setFiltroEstadoMedico] = useState<
        "activos" | "todos" | "atendidos"
    >("activos");
    const [actualizandoTurnoId, setActualizandoTurnoId] = useState<string | null>(null);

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

    const vinculoActivo = useMemo(() => {
        if (!medicoId || !servicioId) return null;
        return (
            medicoServicios.find((ms) => {
                const msMedicoId =
                    typeof ms.medico === "string" ? ms.medico : ms.medico?._id;
                const msServId =
                    typeof ms.servicio === "string" ? ms.servicio : ms.servicio?._id;
                return msMedicoId === medicoId && msServId === servicioId;
            }) ?? null
        );
    }, [medicoId, servicioId, medicoServicios]);

    const diasAtencionMedico = useMemo(() => {
        if (!vinculoActivo) return [];
        const ordenados = [...vinculoActivo.horarios]
            .filter((h) => h.diaSemana >= 1 && h.diaSemana <= 6)
            .sort((a, b) => a.diaSemana - b.diaSemana);

        const porDia = new Map<number, string[]>();
        for (const regla of ordenados) {
            const rangos = porDia.get(regla.diaSemana) ?? [];
            rangos.push(`${regla.horaInicio}–${regla.horaFin}`);
            porDia.set(regla.diaSemana, rangos);
        }

        return Array.from(porDia.entries()).map(([diaSemana, rangos]) => ({
            diaSemana,
            etiqueta: NOMBRES_DIA_CORTO[diaSemana] ?? "",
            rangos,
        }));
    }, [vinculoActivo]);

    const horariosDisponibles = useMemo(() => {
        if (!fecha || !medicoId || !servicioSeleccionado || !vinculoActivo) return [];

        const fechaBase = new Date(`${fecha}T00:00:00`);
        if (Number.isNaN(fechaBase.getTime())) return [];

        const diaSemana = fechaBase.getDay();
        if (diaSemana === 0) return [];

        const reglasDia = vinculoActivo.horarios.filter((h) => h.diaSemana === diaSemana);
        const duracion = servicioSeleccionado.duracionMin || 30;

        let slots = calcularSlotsParaFecha({
            fechaStr: fecha,
            reglasDia,
            duracion,
            medicoId,
            turnos,
        });

        const hoyStr = formatearFechaLocalISO(new Date());
        if (fecha === hoyStr) {
            const ahoraMinutos = new Date().getHours() * 60 + new Date().getMinutes();
            slots = slots.filter((hora) => aMinutos(hora) > ahoraMinutos);
        }

        return slots;
    }, [fecha, medicoId, servicioSeleccionado, vinculoActivo, turnos]);

    const proximasFechasDisponibles = useMemo(() => {
        if (!medicoId || !servicioSeleccionado || !vinculoActivo) return [];

        const duracion = servicioSeleccionado.duracionMin || 30;
        const hoyStr = formatearFechaLocalISO(new Date());
        const ahoraMinutos = new Date().getHours() * 60 + new Date().getMinutes();
        const opciones: {
            iso: string;
            diaCorto: string;
            diaNumero: string;
            mesCorto: string;
            slotsCount: number;
        }[] = [];

        const cursorFecha = new Date();
        cursorFecha.setHours(0, 0, 0, 0);

        for (let i = 0; i < 30 && opciones.length < 8; i++) {
            const diaSemana = cursorFecha.getDay();
            const iso = formatearFechaLocalISO(cursorFecha);
            const reglasDia =
                diaSemana === 0
                    ? []
                    : vinculoActivo.horarios.filter((h) => h.diaSemana === diaSemana);

            if (reglasDia.length > 0) {
                let slots = calcularSlotsParaFecha({
                    fechaStr: iso,
                    reglasDia,
                    duracion,
                    medicoId,
                    turnos,
                });

                if (iso === hoyStr) {
                    slots = slots.filter((hora) => aMinutos(hora) > ahoraMinutos);
                }

                if (slots.length > 0) {
                    opciones.push({
                        iso,
                        diaCorto: NOMBRES_DIA_CORTO[diaSemana] ?? "",
                        diaNumero: String(cursorFecha.getDate()).padStart(2, "0"),
                        mesCorto: cursorFecha.toLocaleDateString("es-AR", {
                            month: "short",
                        }),
                        slotsCount: slots.length,
                    });
                }
            }

            cursorFecha.setDate(cursorFecha.getDate() + 1);
        }

        return opciones;
    }, [medicoId, servicioSeleccionado, vinculoActivo, turnos]);

    const turnosDelMedico = useMemo(() => {
        if (!esMedico) return turnos;

        const filtrados = turnos.filter((t) => {
            if (!t.medico) return true;
            if (typeof t.medico === "string") {
                return miMedicoId ? t.medico === miMedicoId : true;
            }
            const coincidePerfilMedico = miMedicoId ? t.medico._id === miMedicoId : false;
            const usuarioDelTurno =
                typeof t.medico.usuario === "string"
                    ? t.medico.usuario
                    : t.medico.usuario?._id;
            const coincideUsuario = usuarioDb?._id
                ? usuarioDelTurno === usuarioDb._id
                : false;

            if (!miMedicoId && !usuarioDb?._id) return true;
            return coincidePerfilMedico || coincideUsuario;
        });

        return [...filtrados].sort(
            (a, b) => new Date(a.fechaHora).getTime() - new Date(b.fechaHora).getTime()
        );
    }, [esMedico, turnos, miMedicoId, usuarioDb?._id]);

    const turnoEnAtencion = useMemo(
        () => turnosDelMedico.find((t) => t.estado === "confirmado") ?? null,
        [turnosDelMedico]
    );

    const siguienteTurnoPendiente = useMemo(
        () => turnosDelMedico.find((t) => t.estado === "pendiente") ?? null,
        [turnosDelMedico]
    );

    const turnosVisiblesMedico = useMemo(() => {
        if (filtroEstadoMedico === "todos") return turnosDelMedico;
        if (filtroEstadoMedico === "atendidos") {
            return turnosDelMedico.filter((t) => t.estado === "completado");
        }
        return turnosDelMedico.filter(
            (t) => t.estado === "pendiente" || t.estado === "confirmado"
        );
    }, [turnosDelMedico, filtroEstadoMedico]);

    async function cargarDatos() {
        setCargando(true);
        setError(null);

        const leerJsonSeguro = async (res: Response) => {
            if (!res.ok) return null;
            try {
                return await res.json();
            } catch {
                return null;
            }
        };

        try {
            if (esMedico) {
                const [rTurn, rMiMed] = await Promise.allSettled([
                    fetch("/api/turnos"),
                    fetch("/api/mi-medico"),
                ]);

                const dataTurn =
                    rTurn.status === "fulfilled" ? await leerJsonSeguro(rTurn.value) : null;
                const dataMiMed =
                    rMiMed.status === "fulfilled" ? await leerJsonSeguro(rMiMed.value) : null;

                if (Array.isArray(dataTurn?.details)) {
                    setTurnos(dataTurn.details);
                }
                if (dataMiMed?.details?._id) {
                    setMiMedicoId(dataMiMed.details._id);
                }
                if (!dataTurn && !dataMiMed) {
                    setError("No se pudieron cargar los datos de turnos.");
                }
                return;
            }

            const [rServ, rAnim, rTurn, rSuc, rMs] = await Promise.allSettled([
                fetch("/api/servicios"),
                fetch("/api/animales"),
                fetch("/api/turnos"),
                fetch("/api/sucursales"),
                fetch("/api/medico-servicios"),
            ]);

            const [dataServ, dataAnim, dataTurn, dataSuc, dataMs] = await Promise.all([
                rServ.status === "fulfilled" ? leerJsonSeguro(rServ.value) : null,
                rAnim.status === "fulfilled" ? leerJsonSeguro(rAnim.value) : null,
                rTurn.status === "fulfilled" ? leerJsonSeguro(rTurn.value) : null,
                rSuc.status === "fulfilled" ? leerJsonSeguro(rSuc.value) : null,
                rMs.status === "fulfilled" ? leerJsonSeguro(rMs.value) : null,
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
                            return (
                                msServId === s._id &&
                                typeof ms.medico !== "string" &&
                                Boolean(ms.medico?._id)
                            );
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
        } finally {
            setCargando(false); // <-- 3. ACÁ siempre se apaga la carga al terminar
        }
    }

    useEffect(() => {
        setFechaMinima(formatearFechaLocalISO(new Date()));
    }, []);

    useEffect(() => {
        cargarDatos();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [esMedico]);

    useEffect(() => {
        if (esMedico) return;
        if (medicosDisponibles.length === 0) {
            setMedicoId("");
            return;
        }
        const sigueDisponible = medicosDisponibles.some((m) => m._id === medicoId);
        if (!sigueDisponible) {
            setMedicoId(medicosDisponibles[0]._id);
        }
    }, [esMedico, medicosDisponibles, medicoId]);

    useEffect(() => {
        if (esMedico) return;
        if (proximasFechasDisponibles.length === 0) {
            setFecha("");
            return;
        }
        const sigueValida = proximasFechasDisponibles.some((f) => f.iso === fecha);
        if (!sigueValida) {
            setFecha(proximasFechasDisponibles[0].iso);
        }
    }, [esMedico, proximasFechasDisponibles, fecha]);

    useEffect(() => {
        if (esMedico) return;
        setHoraSlot((prev) =>
            prev && horariosDisponibles.includes(prev) ? prev : horariosDisponibles[0] ?? ""
        );
    }, [esMedico, horariosDisponibles]);

    async function cambiarEstadoTurno(turnoId: string, nuevoEstado: string, textoExito: string) {
        setMensaje(null);
        setError(null);
        setActualizandoTurnoId(turnoId);

        try {
            const res = await fetch(`/api/turnos/${turnoId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ estado: nuevoEstado }),
            });
            const data = await res.json();

            if (!res.ok) {
                setError(data?.info?.message || "No se pudo actualizar el estado del turno.");
            } else {
                setMensaje(data?.info?.message || textoExito);
                await cargarDatos();
            }
        } catch {
            setError("Error de red al actualizar el turno.");
        } finally {
            setActualizandoTurnoId(null);
        }
    }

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

    if (esMedico) {
        return (
            <div className="flex min-h-screen flex-col bg-zinc-50 font-sans dark:bg-black">
                <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 sm:gap-8 px-2 pt-14 sm:pt-20 pb-8 sm:px-10">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div className="flex flex-col gap-1 sm:gap-2">
                            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-sky-700 dark:text-sky-400">
                                Sala de atención y llamado de turnos
                            </h1>
                            <p className="text-sm text-zinc-600 dark:text-zinc-400">
                                Llamá al siguiente paciente en espera, marcá consultas atendidas y
                                registrá evoluciones clínicas.
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-1 sm:gap-2">
                            <button
                                type="button"
                                onClick={() => setFiltroEstadoMedico("activos")}
                                className={`rounded-full px-4 py-1.5 text-xs font-medium ${filtroEstadoMedico === "activos"
                                    ? "bg-sky-700 text-white dark:bg-sky-500"
                                    : "border border-black/[.12] bg-white text-zinc-700 dark:border-white/[.16] dark:bg-zinc-950 dark:text-zinc-300"
                                    }`}
                            >
                                En espera / Llamados
                            </button>
                            <button
                                type="button"
                                onClick={() => setFiltroEstadoMedico("atendidos")}
                                className={`rounded-full px-4 py-1.5 text-xs font-medium ${filtroEstadoMedico === "atendidos"
                                    ? "bg-sky-700 text-white dark:bg-sky-500"
                                    : "border border-black/[.12] bg-white text-zinc-700 dark:border-white/[.16] dark:bg-zinc-950 dark:text-zinc-300"
                                    }`}
                            >
                                Atendidos
                            </button>
                            <button
                                type="button"
                                onClick={() => setFiltroEstadoMedico("todos")}
                                className={`rounded-full px-4 py-1.5 text-xs font-medium ${filtroEstadoMedico === "todos"
                                    ? "bg-sky-700 text-white dark:bg-sky-500"
                                    : "border border-black/[.12] bg-white text-zinc-700 dark:border-white/[.16] dark:bg-zinc-950 dark:text-zinc-300"
                                    }`}
                            >
                                Todos ({turnosDelMedico.length})
                            </button>
                        </div>
                    </div>

                    {error && (
                        <p className="rounded-xl bg-red-500/10 px-4 py-3 text-xs text-red-600 dark:text-red-400">
                            {error}
                        </p>
                    )}
                    {mensaje && (
                        <p className="rounded-xl bg-teal-500/10 px-4 py-3 text-xs text-teal-700 dark:text-teal-300">
                            {mensaje}
                        </p>
                    )}

                    <section className="grid grid-cols-1 gap-3 sm:gap-6 lg:grid-cols-2">
                        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-sky-500/30 bg-white p-3 sm:p-6 dark:border-sky-400/30 dark:bg-zinc-950/70">
                            <div className="flex flex-col gap-2">
                                <span className="w-fit rounded-full bg-sky-500/15 px-3 py-1 font-mono text-xs font-medium text-sky-700 dark:text-sky-300">
                                    Llamando ahora
                                </span>
                                {turnoEnAtencion ? (
                                    <>
                                        <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
                                            {turnoEnAtencion.animal?.nombre ?? "Mascota"} —{" "}
                                            {turnoEnAtencion.servicio?.nombre ?? "Consulta"}
                                        </h2>
                                        <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                            Tutor:{" "}
                                            <strong>
                                                {turnoEnAtencion.usuario?.nombre ?? ""}{" "}
                                                {turnoEnAtencion.usuario?.apellido ?? ""}
                                            </strong>{" "}
                                            {turnoEnAtencion.sucursal?.nombre
                                                ? `· ${turnoEnAtencion.sucursal.nombre}`
                                                : ""}
                                        </p>
                                        <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                                            {new Date(turnoEnAtencion.fechaHora).toLocaleString("es-AR")}
                                        </p>
                                        {turnoEnAtencion.notas && (
                                            <p className="mt-1 rounded-lg bg-zinc-100 px-3 py-2 text-xs text-zinc-700 dark:bg-white/[.05] dark:text-zinc-300">
                                                {turnoEnAtencion.notas}
                                            </p>
                                        )}
                                    </>
                                ) : (
                                    <p className="text-sm text-zinc-500 dark:text-zinc-400">
                                        No hay ningún turno llamado en este momento.
                                    </p>
                                )}
                            </div>

                            {turnoEnAtencion && (
                                <div className="flex flex-wrap gap-2 sm:gap-3 pt-1 sm:pt-2">
                                    <button
                                        type="button"
                                        disabled={actualizandoTurnoId === turnoEnAtencion._id}
                                        onClick={() =>
                                            cambiarEstadoTurno(
                                                turnoEnAtencion._id,
                                                "completado",
                                                "Turno marcado como atendido."
                                            )
                                        }
                                        className="rounded-full bg-teal-700 px-5 py-2 text-xs font-medium text-white hover:bg-teal-800 disabled:opacity-50 dark:bg-teal-500 dark:text-black"
                                    >
                                        Marcar como atendido
                                    </button>
                                    <Link
                                        href="/historias-clinicas"
                                        className="rounded-full border border-black/[.14] px-5 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-100 dark:border-white/[.18] dark:text-zinc-200 dark:hover:bg-white/[.06]"
                                    >
                                        Cargar historia clínica
                                    </Link>
                                </div>
                            )}
                        </div>

                        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-black/[.08] bg-white p-3 sm:p-6 dark:border-white/[.145] dark:bg-zinc-950/60">
                            <div className="flex flex-col gap-2">
                                <span className="w-fit rounded-full bg-amber-500/15 px-3 py-1 font-mono text-xs font-medium text-amber-700 dark:text-amber-300">
                                    Próximo en cola
                                </span>
                                {siguienteTurnoPendiente ? (
                                    <>
                                        <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
                                            {siguienteTurnoPendiente.animal?.nombre ?? "Mascota"} —{" "}
                                            {siguienteTurnoPendiente.servicio?.nombre ?? "Servicio"}
                                        </h2>
                                        <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                            Tutor:{" "}
                                            <strong>
                                                {siguienteTurnoPendiente.usuario?.nombre ?? ""}{" "}
                                                {siguienteTurnoPendiente.usuario?.apellido ?? ""}
                                            </strong>
                                        </p>
                                        <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                                            {new Date(
                                                siguienteTurnoPendiente.fechaHora
                                            ).toLocaleString("es-AR")}
                                        </p>
                                    </>
                                ) : (
                                    <p className="text-sm text-zinc-500 dark:text-zinc-400">
                                        No hay más turnos pendientes en la fila.
                                    </p>
                                )}
                            </div>

                            {siguienteTurnoPendiente && (
                                <div className="flex flex-wrap gap-2 sm:gap-3 pt-1 sm:pt-2">
                                    <button
                                        type="button"
                                        disabled={actualizandoTurnoId === siguienteTurnoPendiente._id}
                                        onClick={() =>
                                            cambiarEstadoTurno(
                                                siguienteTurnoPendiente._id,
                                                "confirmado",
                                                `Llamando al turno de ${siguienteTurnoPendiente.animal?.nombre ?? "la mascota"}.`
                                            )
                                        }
                                        className="rounded-full bg-foreground px-5 py-2 text-xs font-medium text-background hover:bg-[#383838] disabled:opacity-50 dark:hover:bg-[#ccc]"
                                    >
                                        {actualizandoTurnoId === siguienteTurnoPendiente._id
                                            ? "Llamando..."
                                            : "Llamar siguiente turno"}
                                    </button>
                                </div>
                            )}
                        </div>
                    </section>

                    <section className="flex flex-col gap-4 rounded-2xl border border-black/[.08] bg-white p-3 sm:p-6 dark:border-white/[.145] dark:bg-zinc-950/60">
                        <h2 className="text-base font-semibold text-teal-700 dark:text-teal-300">
                            Fila de turnos ({turnosVisiblesMedico.length})
                        </h2>

                        <div className="grid grid-cols-1 gap-2 sm:gap-3 md:grid-cols-2 xl:grid-cols-3">
                            {turnosVisiblesMedico.map((turno) => {
                                const estaActivo = turno.estado === "confirmado";
                                const estaAtendido = turno.estado === "completado";
                                const estaCancelado = turno.estado === "cancelado";
                                const cargandoEstaFila = actualizandoTurnoId === turno._id;

                                return (
                                    <div
                                        key={turno._id}
                                        className={`flex flex-col justify-between gap-3 rounded-xl border p-4 ${estaActivo
                                            ? "border-sky-500/40 bg-sky-500/[.04] dark:border-sky-400/40"
                                            : "border-black/[.08] dark:border-white/[.145]"
                                            }`}
                                    >
                                        <div className="flex flex-col gap-1.5">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-sm font-semibold text-sky-700 dark:text-sky-400">
                                                    {turno.animal?.nombre ?? "Mascota"}
                                                    {turno.animal?.raza ? ` (${turno.animal.raza})` : ""}
                                                </span>
                                                <span className="rounded-full bg-black/[.06] px-2.5 py-0.5 font-mono text-[11px] dark:bg-white/[.1]">
                                                    {etiquetaEstado(turno.estado)}
                                                </span>
                                            </div>

                                            <p className="text-xs text-zinc-700 dark:text-zinc-300">
                                                Servicio: <strong>{turno.servicio?.nombre ?? "—"}</strong>
                                            </p>
                                            <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                                Tutor: {turno.usuario?.nombre ?? ""}{" "}
                                                {turno.usuario?.apellido ?? ""}
                                            </p>
                                            {turno.sucursal?.nombre && (
                                                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                                    Sucursal: {turno.sucursal.nombre}
                                                </p>
                                            )}
                                            <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                                                {new Date(turno.fechaHora).toLocaleString("es-AR")}
                                            </p>
                                            {turno.notas && (
                                                <p className="text-xs italic text-zinc-500 dark:text-zinc-400">
                                                    “{turno.notas}”
                                                </p>
                                            )}
                                        </div>

                                        {!estaAtendido && !estaCancelado && (
                                            <div className="flex flex-wrap gap-2 pt-1">
                                                {!estaActivo && (
                                                    <button
                                                        type="button"
                                                        disabled={cargandoEstaFila}
                                                        onClick={() =>
                                                            cambiarEstadoTurno(
                                                                turno._id,
                                                                "confirmado",
                                                                `Llamando a ${turno.animal?.nombre ?? "turno"}.`
                                                            )
                                                        }
                                                        className="rounded-full bg-sky-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-sky-800 disabled:opacity-50 dark:bg-sky-500 dark:text-black"
                                                    >
                                                        Llamar
                                                    </button>
                                                )}

                                                <button
                                                    type="button"
                                                    disabled={cargandoEstaFila}
                                                    onClick={() =>
                                                        cambiarEstadoTurno(
                                                            turno._id,
                                                            "completado",
                                                            "Turno marcado como atendido."
                                                        )
                                                    }
                                                    className="rounded-full bg-teal-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-teal-800 disabled:opacity-50 dark:bg-teal-500 dark:text-black"
                                                >
                                                    Atendido
                                                </button>

                                                <button
                                                    type="button"
                                                    disabled={cargandoEstaFila}
                                                    onClick={() =>
                                                        cambiarEstadoTurno(
                                                            turno._id,
                                                            "cancelado",
                                                            "Turno cancelado."
                                                        )
                                                    }
                                                    className="rounded-full border border-red-500/30 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-500/10 disabled:opacity-50 dark:text-red-400"
                                                >
                                                    Cancelar
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}

                            {turnosVisiblesMedico.length === 0 && (
                                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                                    No hay turnos en este filtro.
                                </p>
                            )}
                        </div>
                    </section>
                </main>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen flex-col bg-zinc-50 font-sans dark:bg-black">
            <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 px-2 pt-14 sm:pt-20 pb-8 sm:px-10">
                <div className="flex flex-col gap-1">
                    <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-sky-700 dark:text-sky-400">
                        Reserva y control de turnos
                    </h1>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        Selección de mascota, servicio, médico y horario disponible con cálculo
                        automático de seña no reembolsable del 10%.
                    </p>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:gap-8 lg:grid-cols-12">
                    <form
                        onSubmit={handleSubmit}
                        className="flex flex-col gap-4 rounded-2xl border border-black/[.08] bg-white p-3 sm:p-6 dark:border-white/[.145] dark:bg-zinc-950/60 lg:col-span-5"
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
                                className="h-10 rounded-lg border border-black/[.12] bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 px-3 text-sm dark:border-white/[.16]"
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
                                className="h-10 rounded-lg border border-black/[.12] bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 px-3 text-sm dark:border-white/[.16]"
                            >
                                <option value="">Seleccionar servicio...</option>
                                {servicios.map((s) => (
                                    <option key={s._id} value={s._id}>
                                        {s.nombre} — ${s.precio} ({s.duracionMin} min)
                                    </option>
                                ))}
                            </select>
                        </label>

                        <div className="grid grid-cols-1 gap-4">
                            <label className="flex flex-col gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                                Médico
                                <select
                                    required
                                    value={medicoId}
                                    onChange={(e) => setMedicoId(e.target.value)}
                                    className="h-10 rounded-lg border border-black/[.12] bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 px-3 text-sm dark:border-white/[.16]"
                                >
                                    <option value="">Seleccionar médico...</option>
                                    {medicosDisponibles.map((m) => (
                                        <option key={m._id} value={m._id}>
                                            {typeof m.usuario === "object"
                                                ? `${m.usuario?.nombre ?? ""} ${m.usuario?.apellido ?? ""}`
                                                : "Médico"}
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
                                    className="h-10 rounded-lg border border-black/[.12] bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 px-3 text-sm dark:border-white/[.16]"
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

                        <div className="flex flex-col gap-2 rounded-xl border border-black/[.08] bg-zinc-50/80 p-3.5 dark:border-white/[.12] dark:bg-white/[.02]">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                                    Días que atiende el médico
                                </span>
                                {diasAtencionMedico.length > 0 ? (
                                    <div className="flex flex-wrap gap-1.5">
                                        {diasAtencionMedico.map((d) => (
                                            <span
                                                key={d.diaSemana}
                                                title={d.rangos.join(", ")}
                                                className="rounded-full bg-sky-500/15 px-2.5 py-0.5 font-mono text-[11px] font-medium text-sky-700 dark:text-sky-300"
                                            >
                                                {d.etiqueta} ({d.rangos.join(" / ")})
                                            </span>
                                        ))}
                                    </div>
                                ) : (
                                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                                        Sin días configurados para este servicio
                                    </span>
                                )}
                            </div>

                            {proximasFechasDisponibles.length > 0 && (
                                <div className="flex flex-col gap-1.5 pt-1">
                                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                                        Selección rápida de próximas fechas con turnos libres:
                                    </span>
                                    <div className="flex gap-2 overflow-x-auto pb-1">
                                        {proximasFechasDisponibles.map((op) => {
                                            const activa = fecha === op.iso;
                                            return (
                                                <button
                                                    key={op.iso}
                                                    type="button"
                                                    onClick={() => setFecha(op.iso)}
                                                    className={`flex shrink-0 flex-col items-center rounded-xl border px-3 py-2 text-left ${activa
                                                        ? "border-sky-600 bg-sky-700 text-white dark:border-sky-400 dark:bg-sky-500 dark:text-black"
                                                        : "border-black/[.1] bg-white text-zinc-800 hover:border-sky-500/50 dark:border-white/[.14] dark:bg-zinc-950 dark:text-zinc-200"
                                                        }`}
                                                >
                                                    <span className="text-[10px] uppercase opacity-80">
                                                        {op.diaCorto}
                                                    </span>
                                                    <span className="font-mono text-sm font-semibold">
                                                        {op.diaNumero} {op.mesCorto}
                                                    </span>
                                                    <span
                                                        className={`text-[10px] ${activa
                                                            ? "text-white/90 dark:text-black/80"
                                                            : "text-teal-700 dark:text-teal-300"
                                                            }`}
                                                    >
                                                        {op.slotsCount}{" "}
                                                        {op.slotsCount === 1 ? "cupo" : "cupos"}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <label className="flex flex-col gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                                Fecha (lunes a sábado)
                                <input
                                    type="date"
                                    required
                                    min={fechaMinima || undefined}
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
                                    className="h-10 rounded-lg border border-black/[.12] bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 px-3 text-sm disabled:opacity-50 dark:border-white/[.16]"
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
                            className="mt-1 flex h-11 items-center justify-center rounded-full bg-foreground px-6 text-sm font-medium text-background hover:bg-[#383838] disabled:opacity-50 dark:hover:bg-[#ccc]"
                        >
                            {enviando ? "Reservando..." : "Confirmar reserva"}
                        </button>
                    </form>
                    <section className="flex flex-col gap-4 rounded-2xl border border-black/[.08] bg-white p-3 sm:p-6 dark:border-white/[.145] dark:bg-zinc-950/60 lg:col-span-7">
                        <h2 className="text-base font-semibold text-teal-700 dark:text-teal-300">
                            Agenda de turnos ({turnos.length})
                        </h2>
                        {cargando ?
                            <TurnosListaSkeleton />
                            :
                            turnos.length === 0 ? (
                                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                                    No hay turnos cargados todavía.
                                </p>
                            ) :
                                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                    {
                                        turnos.map((turno) => (
                                            <div
                                                key={turno._id}
                                                className="flex flex-col justify-between gap-3 rounded-xl border border-black/[.08] p-4 dark:border-white/[.145]"
                                            >
                                                <div className="flex flex-col gap-2">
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

                                                <div className="flex justify-end pt-1">
                                                    <ComprobanteTurno turno={turno} />
                                                </div>
                                            </div>
                                        ))}
                                </div>
                        }
                    </section>
                </div>
            </main>
        </div>
    );
}