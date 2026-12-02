"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSesion } from "@/frontend/context/sesion/provider";
import BotonExportarHistoriaPdf, {
    exportarHistoriaClinicaPdf,
} from "@/frontend/components/historias/exportarHistoriaClinicaPdf";

interface DuenioInfo {
    _id?: string;
    nombre?: string;
    apellido?: string;
    email?: string;
}

interface AnimalItem {
    _id: string;
    nombre: string;
    raza?: string;
    especie?: string;
    duenio?: string | DuenioInfo;
}

interface DetalleItem {
    _id: string;
    fechaRevision: string;
    observacion: string;
    tratamiento?: string;
    animalNombre?: string;
}

interface MascotaResumen {
    _id: string;
    nombre: string;
    raza?: string;
    sexo?: string;
    pesoKg?: number;
}

interface HistoriaPorMascotaItem {
    animal: MascotaResumen;
    historia: { _id: string } | null;
    detalles: DetalleItem[];
}

function obtenerIdDuenio(duenio?: string | DuenioInfo): string | null {
    if (!duenio) return null;
    if (typeof duenio === "string") return duenio;
    return duenio._id ?? null;
}

function obtenerNombreDuenio(duenio?: string | DuenioInfo): string {
    if (!duenio || typeof duenio === "string") return "Cliente no especificado";
    const nombreCompleto = `${duenio.nombre ?? ""} ${duenio.apellido ?? ""}`.trim();
    if (nombreCompleto && duenio.email) return `${nombreCompleto} (${duenio.email})`;
    return nombreCompleto || duenio.email || "Cliente sin nombre";
}

function construirSlug(nombre: string, fallback: string): string {
    return nombre.toLowerCase().replace(/[^a-z0-9]+/g, "-") || fallback;
}

export default function HistoriasCliente() {
    const { rol, usuarioDb, isLoaded } = useSesion();
    const esCliente = rol === "cliente";
    const puedeCargarEvolucion = rol === "medico" || rol === "admin";

    const [animales, setAnimales] = useState<AnimalItem[]>([]);
    const [animalConsulta, setAnimalConsulta] = useState("");
    const [nombreMascotaEncontrada, setNombreMascotaEncontrada] = useState<string | null>(null);
    const [detalles, setDetalles] = useState<DetalleItem[]>([]);
    const [historiasCliente, setHistoriasCliente] = useState<HistoriaPorMascotaItem[]>([]);
    const [filtroMascotaCliente, setFiltroMascotaCliente] = useState<string>("todas");

    const [animalId, setAnimalId] = useState("");
    const [observacion, setObservacion] = useState("");
    const [tratamiento, setTratamiento] = useState("");

    const [cargandoAnimales, setCargandoAnimales] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [buscando, setBuscando] = useState(false);
    const [mensaje, setMensaje] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const animalesDisponibles = useMemo(() => {
        if (!esCliente) return animales;
        if (!usuarioDb?._id) return [];
        return animales.filter((a) => obtenerIdDuenio(a.duenio) === usuarioDb._id);
    }, [animales, esCliente, usuarioDb?._id]);

    const mascotaSeleccionada = useMemo(
        () => animalesDisponibles.find((a) => a._id === animalId) ?? null,
        [animalesDisponibles, animalId]
    );

    const sugerenciasMascotas = useMemo(() => {
        const termino = animalConsulta.trim().toLowerCase();
        if (!termino) return [];
        return animalesDisponibles
            .filter((a) => a.nombre.toLowerCase().includes(termino))
            .slice(0, 6);
    }, [animalesDisponibles, animalConsulta]);

    const nombreMedicoActual = useMemo(() => {
        if (!usuarioDb) return "Médico en sesión";
        const completo = `${usuarioDb.nombre ?? ""} ${usuarioDb.apellido ?? ""}`.trim();
        return completo || usuarioDb.email || "Médico en sesión";
    }, [usuarioDb]);

    const historiasClienteFiltradas = useMemo(() => {
        if (filtroMascotaCliente === "todas") return historiasCliente;
        return historiasCliente.filter((item) => item.animal._id === filtroMascotaCliente);
    }, [historiasCliente, filtroMascotaCliente]);

    async function cargarAnimales() {
        setCargandoAnimales(true);
        try {
            const res = await fetch("/api/animales");
            const data = await res.json();
            if (Array.isArray(data?.details)) {
                setAnimales(data.details);
                if (!esCliente && data.details.length > 0) {
                    setAnimalId((prev) => prev || data.details[0]._id);
                }
            }
        } catch {
            setError("No se pudieron cargar las mascotas.");
        } finally {
            setCargandoAnimales(false);
        }
    }

    async function cargarHistoriasDelCliente() {
        setError(null);
        setBuscando(true);
        try {
            const res = await fetch("/api/historias-clinicas");
            const data = await res.json();
            if (!res.ok) {
                setHistoriasCliente([]);
                setError(data?.info?.message || "No se pudieron cargar tus historias clínicas.");
            } else {
                setHistoriasCliente(
                    Array.isArray(data?.details?.historiasPorMascota)
                        ? data.details.historiasPorMascota
                        : []
                );
            }
        } catch {
            setError("Error de red al cargar tus historias clínicas.");
        } finally {
            setBuscando(false);
        }
    }

    useEffect(() => {
        cargarAnimales();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [esCliente]);

    useEffect(() => {
        if (!isLoaded || !esCliente || !usuarioDb?._id) return;
        cargarHistoriasDelCliente();
    }, [isLoaded, esCliente, usuarioDb?._id]);

    async function consultarHistoriaPorId(idMascota: string, etiquetaNombre?: string) {
        setError(null);
        setMensaje(null);
        setBuscando(true);

        try {
            const res = await fetch(
                `/api/historias-clinicas?animal=${encodeURIComponent(idMascota)}`
            );
            const data = await res.json();
            if (!res.ok) {
                setDetalles([]);
                setNombreMascotaEncontrada(null);
                setError(data?.info?.message || "No se encontró la historia clínica.");
            } else {
                setNombreMascotaEncontrada(etiquetaNombre ?? null);
                setDetalles(Array.isArray(data?.details?.detalles) ? data.details.detalles : []);
            }
        } catch {
            setError("Error al consultar la historia clínica.");
        } finally {
            setBuscando(false);
        }
    }

    async function buscarHistoria(e: React.FormEvent) {
        e.preventDefault();
        const termino = animalConsulta.trim();
        if (!termino) return;

        const coincidenciaExacta = animalesDisponibles.find(
            (a) => a.nombre.toLowerCase() === termino.toLowerCase()
        );
        const coincidenciaParcial = animalesDisponibles.find((a) =>
            a.nombre.toLowerCase().includes(termino.toLowerCase())
        );
        const mascotaObj = coincidenciaExacta || coincidenciaParcial;

        if (mascotaObj) {
            setAnimalId(mascotaObj._id);
            await consultarHistoriaPorId(mascotaObj._id, mascotaObj.nombre);
            return;
        }

        await consultarHistoriaPorId(termino);
    }

    async function registrarEvolucion(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        setMensaje(null);

        if (!puedeCargarEvolucion) {
            setError("No tenés permiso para cargar evoluciones clínicas.");
            return;
        }

        if (!animalId) {
            setError("Seleccioná una mascota.");
            return;
        }

        const medicoResponsableId = usuarioDb?._id;
        if (!medicoResponsableId) {
            setError("No se pudo identificar al médico en sesión.");
            return;
        }

        setGuardando(true);
        try {
            const res = await fetch("/api/historias-clinicas", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    animal: animalId,
                    creadaPor: medicoResponsableId,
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
                await consultarHistoriaPorId(animalId, mascotaSeleccionada?.nombre);
            }
        } catch {
            setError("Error de red al guardar la evolución.");
        } finally {
            setGuardando(false);
        }
    }

    function handleExportarMascotaCliente(item: HistoriaPorMascotaItem) {
        const slug = construirSlug(item.animal.nombre, item.animal._id.slice(-6));
        exportarHistoriaClinicaPdf({
            nombreArchivo: `historia-clinica-${slug}.pdf`,
            subtitulo: "Historia clínica digital",
            etiquetaDerecha: item.animal.nombre,
            tituloDocumento: `Historia clínica - ${item.animal.nombre} - Zootec`,
            registros: [{ animal: item.animal, detalles: item.detalles }],
        });
    }

    function handleExportarTodasCliente() {
        exportarHistoriaClinicaPdf({
            nombreArchivo: "mis-historias-clinicas.pdf",
            subtitulo: "Historias clínicas digitales",
            etiquetaDerecha: `${historiasClienteFiltradas.length} pacientes`,
            tituloDocumento: "Mis historias clínicas - Zootec",
            registros: historiasClienteFiltradas.map((item) => ({
                animal: item.animal,
                detalles: item.detalles,
            })),
        });
    }

    function handleExportarConsultaActual() {
        const base: MascotaResumen = mascotaSeleccionada ?? {
            _id: animalId || "consulta",
            nombre: nombreMascotaEncontrada || animalConsulta || "Mascota",
        };
        const slug = construirSlug(base.nombre, "mascota");
        exportarHistoriaClinicaPdf({
            nombreArchivo: `historia-clinica-${slug}.pdf`,
            subtitulo: "Historia clínica digital",
            etiquetaDerecha: base.nombre,
            tituloDocumento: `Historia clínica - ${base.nombre} - Zootec`,
            registros: [{ animal: base, detalles }],
        });
    }

    return (
        <div className="flex min-h-screen flex-col bg-zinc-50 font-sans dark:bg-black">
            <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 sm:gap-8 px-2 pt-14 sm:pt-20 pb-8 sm:px-10">
                <div className="flex flex-col gap-1 sm:gap-2">
                    <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-sky-700 dark:text-sky-400">
                        Historias clínicas digitales
                    </h1>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        {esCliente
                            ? "Revisiones, diagnósticos y tratamientos registrados para tus mascotas."
                            : "Consulta de revisiones y carga de diagnósticos o tratamientos médicos."}
                    </p>
                </div>

                {esCliente ? (
                    <section className="flex flex-col gap-4 rounded-2xl border border-black/[.08] bg-white p-4 sm:p-6 dark:border-white/[.145] dark:bg-zinc-950/60">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <h2 className="text-base font-semibold text-teal-700 dark:text-teal-300">
                                Mis historias clínicas
                            </h2>

                            <div className="flex flex-wrap items-center gap-2">
                                {historiasCliente.length > 1 && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => setFiltroMascotaCliente("todas")}
                                            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                                                filtroMascotaCliente === "todas"
                                                    ? "border-sky-600 bg-sky-700 text-white dark:border-sky-400 dark:bg-sky-500 dark:text-black"
                                                    : "border-black/[.1] bg-zinc-50 text-zinc-800 hover:bg-black/[.04] dark:border-white/[.15] dark:bg-white/[.03] dark:text-zinc-200 dark:hover:bg-white/[.06]"
                                            }`}
                                        >
                                            Todas ({historiasCliente.length})
                                        </button>
                                        {historiasCliente.map((item) => (
                                            <button
                                                key={item.animal._id}
                                                type="button"
                                                onClick={() =>
                                                    setFiltroMascotaCliente(item.animal._id)
                                                }
                                                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                                                    filtroMascotaCliente === item.animal._id
                                                        ? "border-sky-600 bg-sky-700 text-white dark:border-sky-400 dark:bg-sky-500 dark:text-black"
                                                        : "border-black/[.1] bg-zinc-50 text-zinc-800 hover:bg-black/[.04] dark:border-white/[.15] dark:bg-white/[.03] dark:text-zinc-200 dark:hover:bg-white/[.06]"
                                                }`}
                                            >
                                                {item.animal.nombre}
                                            </button>
                                        ))}
                                    </>
                                )}

                                {historiasClienteFiltradas.length > 0 && (
                                    <BotonExportarHistoriaPdf
                                        onClick={handleExportarTodasCliente}
                                        label="Exportar PDF"
                                    />
                                )}
                            </div>
                        </div>

                        {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}

                        {buscando && historiasCliente.length === 0 ? (
                            <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                Cargando tus historias clínicas...
                            </p>
                        ) : historiasClienteFiltradas.length === 0 ? (
                            <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                Todavía no tenés mascotas o registros en tu historia clínica.
                            </p>
                        ) : (
                            <div className="flex flex-col gap-5">
                                {historiasClienteFiltradas.map((item) => (
                                    <div
                                        key={item.animal._id}
                                        className="flex flex-col gap-3 rounded-xl border border-black/[.08] p-4 dark:border-white/[.145]"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[.06] pb-2 dark:border-white/[.08]">
                                            <div>
                                                <h3 className="text-sm font-semibold text-sky-700 dark:text-sky-400">
                                                    {item.animal.nombre}
                                                </h3>
                                                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                                    {[
                                                        item.animal.raza,
                                                        item.animal.sexo,
                                                        item.animal.pesoKg
                                                            ? `${item.animal.pesoKg} kg`
                                                            : null,
                                                    ]
                                                        .filter(Boolean)
                                                        .join(" · ") || "Mascota registrada"}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                                                    {item.detalles.length}{" "}
                                                    {item.detalles.length === 1
                                                        ? "atención"
                                                        : "atenciones"}
                                                </span>
                                                <BotonExportarHistoriaPdf
                                                    onClick={() => handleExportarMascotaCliente(item)}
                                                />
                                            </div>
                                        </div>

                                        {item.detalles.length === 0 ? (
                                            <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                                Sin revisiones clínicas cargadas todavía.
                                            </p>
                                        ) : (
                                            <div className="flex flex-col gap-2.5">
                                                {item.detalles.map((d) => (
                                                    <div
                                                        key={d._id}
                                                        className="rounded-lg bg-zinc-50 p-3 dark:bg-white/[.03]"
                                                    >
                                                        <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                                                            {new Date(
                                                                d.fechaRevision
                                                            ).toLocaleDateString("es-AR")}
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
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                ) : (
                    <div className="grid grid-cols-1 gap-4 sm:gap-8 lg:grid-cols-12">
                        {puedeCargarEvolucion && (
                            <form
                                onSubmit={registrarEvolucion}
                                className="order-2 sm:order-1 flex flex-col gap-4 rounded-2xl border border-black/[.08] bg-white p-3 sm:p-6 dark:border-white/[.145] dark:bg-zinc-950/60 lg:col-span-5"
                            >
                                <h2 className="text-base font-semibold text-teal-700 dark:text-teal-300">
                                    Cargar atención médica
                                </h2>

                                <div className="rounded-xl border border-black/[.08] bg-zinc-50 px-3.5 py-2.5 text-xs dark:border-white/[.145] dark:bg-white/[.03]">
                                    <span className="text-zinc-500 dark:text-zinc-400">
                                        Profesional a cargo:{" "}
                                    </span>
                                    <strong className="text-zinc-800 dark:text-zinc-200">
                                        {nombreMedicoActual}
                                    </strong>
                                </div>

                                <label className="flex flex-col gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                                    Mascota
                                    <select
                                        required
                                        disabled={cargandoAnimales || animalesDisponibles.length === 0}
                                        value={animalId}
                                        onChange={(e) => setAnimalId(e.target.value)}
                                        className="h-10 rounded-lg border border-black/[.12] bg-transparent px-3 text-sm disabled:opacity-50 dark:border-white/[.16]"
                                    >
                                        <option value="">
                                            {cargandoAnimales
                                                ? "Cargando mascotas..."
                                                : animalesDisponibles.length > 0
                                                  ? "Seleccionar mascota..."
                                                  : "No hay mascotas registradas"}
                                        </option>
                                        {animalesDisponibles.map((a) => (
                                            <option key={a._id} value={a._id}>
                                                {a.nombre} {a.raza ? `(${a.raza})` : ""}
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                {mascotaSeleccionada && (
                                    <div className="rounded-xl border border-black/[.08] bg-zinc-50 px-3.5 py-2.5 text-xs dark:border-white/[.145] dark:bg-white/[.03]">
                                        <span className="text-zinc-500 dark:text-zinc-400">
                                            Cliente / Dueño:{" "}
                                        </span>
                                        <strong className="text-sky-700 dark:text-sky-400">
                                            {obtenerNombreDuenio(mascotaSeleccionada.duenio)}
                                        </strong>
                                    </div>
                                )}

                                <label className="flex flex-col gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                                    Observación / Diagnóstico
                                    <textarea
                                        required
                                        rows={3}
                                        value={observacion}
                                        onChange={(e) => setObservacion(e.target.value)}
                                        className="rounded-lg border border-black/[.12] bg-transparent p-3 text-sm dark:border-white/[.16]"
                                    />
                                </label>

                                <label className="flex flex-col gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300">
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
                                    disabled={guardando || !animalId}
                                    className="flex h-11 items-center justify-center rounded-full bg-foreground px-6 text-sm font-medium text-background transition-colors hover:bg-[#383838] disabled:opacity-50 dark:hover:bg-[#ccc]"
                                >
                                    {guardando ? "Guardando..." : "Guardar en historia clínica"}
                                </button>
                            </form>
                        )}

                        <section
                            className={`order-1 sm:order-2 flex flex-col gap-4 rounded-2xl border border-black/[.08] bg-white p-4 sm:p-6 dark:border-white/[.145] dark:bg-zinc-950/60 ${
                                puedeCargarEvolucion ? "lg:col-span-7" : "lg:col-span-12"
                            }`}
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h2 className="text-base font-semibold text-teal-700 dark:text-teal-300">
                                    Consultar historial por nombre de mascota
                                </h2>
                                {detalles.length > 0 && (
                                    <BotonExportarHistoriaPdf
                                        onClick={handleExportarConsultaActual}
                                    />
                                )}
                            </div>

                            <form onSubmit={buscarHistoria} className="flex flex-col gap-3 sm:flex-row">
                                <input
                                    required
                                    value={animalConsulta}
                                    onChange={(e) => setAnimalConsulta(e.target.value)}
                                    placeholder="Escribí el nombre de la mascota (ej. Toby)"
                                    className="min-h-10 flex-1 rounded-lg border border-black/[.12] bg-transparent px-3 text-sm dark:border-white/[.16]"
                                />
                                <button
                                    type="submit"
                                    disabled={buscando}
                                    className="h-10 rounded-full border border-black/[.12] px-5 text-sm font-medium transition-colors hover:bg-black/[.04] disabled:opacity-50 dark:border-white/[.16] dark:hover:bg-white/[.06]"
                                >
                                    {buscando ? "Buscando..." : "Buscar"}
                                </button>
                            </form>

                            {sugerenciasMascotas.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                    {sugerenciasMascotas.map((m) => (
                                        <button
                                            key={m._id}
                                            type="button"
                                            onClick={() => {
                                                setAnimalConsulta(m.nombre);
                                                setAnimalId(m._id);
                                                consultarHistoriaPorId(m._id, m.nombre);
                                            }}
                                            className="rounded-full border border-black/[.1] px-3 py-1 text-xs transition-colors hover:bg-black/[.04] dark:border-white/[.15] dark:hover:bg-white/[.06]"
                                        >
                                            {m.nombre} · {obtenerNombreDuenio(m.duenio)}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {nombreMascotaEncontrada && (
                                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                    Mostrando historial de <strong>{nombreMascotaEncontrada}</strong>
                                </p>
                            )}

                            {error && (
                                <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
                            )}
                            {mensaje && (
                                <p className="text-xs text-teal-700 dark:text-teal-300">
                                    {mensaje}
                                </p>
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
                )}
            </main>
        </div>
    );
}