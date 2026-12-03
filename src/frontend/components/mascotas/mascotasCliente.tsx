"use client";

import React, { useEffect, useState } from "react";
import { useSesion } from "@/frontend/context/sesion/provider";
import SelectorEspecie from "./select";
import MascotasListaSkeleton from "./mascotasListaSkeleton";

interface TipoAnimalItem {
    _id: string;
    especie: string;
}

interface UsuarioItem {
    _id: string;
    nombre: string;
    apellido: string;
    email: string;
    rol?: string;
}

interface AnimalRegistro {
    _id: string;
    nombre: string;
    raza?: string;
    sexo: "macho" | "hembra";
    pesoKg?: number;
    tipoAnimal?: { especie?: string };
    duenio?: { nombre?: string; apellido?: string };
}

export default function MascotasCliente() {
    const { rol, usuarioDb, isLoaded } = useSesion();
    const puedeElegirDuenio = isLoaded && (rol === "medico" || rol === "admin");

    const [animales, setAnimales] = useState<AnimalRegistro[]>([]);
    const [tiposAnimal, setTiposAnimal] = useState<TipoAnimalItem[]>([]);
    const [usuarios, setUsuarios] = useState<UsuarioItem[]>([]);
    const [cargandoAnimales, setCargandoAnimales] = useState(true);

    const [nombre, setNombre] = useState("");
    const [tipoAnimal, setTipoAnimal] = useState("");
    const [raza, setRaza] = useState("");
    const [sexo, setSexo] = useState<"macho" | "hembra">("macho");
    const [pesoKg, setPesoKg] = useState("");
    const [duenio, setDuenio] = useState("");
    const [mensaje, setMensaje] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    async function cargarAnimales() {
        setCargandoAnimales(true);
        try {
            const res = await fetch("/api/animales");
            const data = await res.json();
            if (Array.isArray(data?.details)) {
                setAnimales(data.details);
            }
        } catch {
            setError("Error al cargar mascotas.");
        } finally {
            setCargandoAnimales(false);
        }
    }

    async function cargarTiposAnimal() {
        try {
            const res = await fetch("/api/tipos-animal");
            const data = await res.json();
            if (Array.isArray(data?.details)) {
                setTiposAnimal(data.details);
                if (data.details.length > 0 && !tipoAnimal) {
                    setTipoAnimal(data.details[0]._id);
                }
            }
        } catch {
            setError("No se pudieron cargar los tipos de animal.");
        }
    }

    useEffect(() => {
        cargarAnimales();
        cargarTiposAnimal();
    }, []);

    useEffect(() => {
        if (!isLoaded) return;

        if (!puedeElegirDuenio) {
            if (usuarioDb?._id) {
                setDuenio(usuarioDb._id);
            }
            return;
        }

        let cancelado = false;
        async function cargarUsuarios() {
            try {
                const res = await fetch("/api/usuarios");
                const data = await res.json();
                if (!cancelado && Array.isArray(data?.details)) {
                    setUsuarios(data.details);
                    if (data.details.length > 0) {
                        setDuenio((prev) => prev || data.details[0]._id);
                    }
                }
            } catch {
                // Si no puede listar usuarios, conserva vacío
            }
        }

        cargarUsuarios();
        return () => {
            cancelado = true;
        };
    }, [isLoaded, puedeElegirDuenio, usuarioDb?._id]);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setMensaje(null);
        setError(null);

        const duenioFinal = puedeElegirDuenio ? duenio : usuarioDb?._id ?? "";

        if (!tipoAnimal || !duenioFinal) {
            setError("Seleccioná un tipo de animal y un dueño válido.");
            return;
        }

        try {
            const res = await fetch("/api/animales", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    nombre,
                    tipoAnimal,
                    raza: raza || undefined,
                    sexo,
                    pesoKg: pesoKg ? Number(pesoKg) : undefined,
                    duenio: duenioFinal,
                }),
            });
            const data = await res.json();

            if (!res.ok) {
                setError(data?.info?.message || "No se pudo registrar la mascota.");
            } else {
                setMensaje("Mascota registrada.");
                setNombre("");
                setRaza("");
                setPesoKg("");
                await cargarAnimales();
            }
        } catch {
            setError("Error de red al guardar mascota.");
        }
    }

    return (
        <div className="flex min-h-screen flex-col bg-zinc-50 font-sans dark:bg-black">
            <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 gap-4 px-2 pt-14 sm:pt-20 pb-8 sm:px-10">
                <div className="flex flex-col gap-1">
                    <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-sky-700 dark:text-sky-400">
                        Gestión de mascotas
                    </h1>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        Alta y consulta de pacientes registrados en la clínica.
                    </p>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:gap-8 lg:grid-cols-12">
                    <form
                        onSubmit={handleSubmit}
                        className="flex flex-col gap-4 rounded-2xl border border-black/[.08] bg-white p-3 sm:p-6 dark:border-white/[.145] dark:bg-zinc-950/60 lg:col-span-4"
                    >
                        <h2 className="text-base font-semibold text-teal-700 dark:text-teal-300">
                            Registrar mascota
                        </h2>

                        <label className="flex flex-col gap-1 text-xs font-medium">
                            Nombre
                            <input
                                required
                                value={nombre}
                                onChange={(e) => setNombre(e.target.value)}
                                className="h-10 rounded-lg border border-black/[.12] bg-transparent px-3 text-sm dark:border-white/[.16]"
                            />
                        </label>
                        <SelectorEspecie
                            tipos={tiposAnimal}
                            value={tipoAnimal}
                            onChange={(id) => setTipoAnimal(id)}
                            loading={tiposAnimal.length === 0}
                        />
                        {puedeElegirDuenio ? (
                            <label className="flex flex-col gap-1 text-xs font-medium">
                                Dueño
                                <select
                                    required
                                    value={duenio}
                                    onChange={(e) => setDuenio(e.target.value)}
                                    className="h-10 rounded-lg border border-black/[.12] bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 px-3 text-sm dark:border-white/[.16]"
                                >
                                    <option value="">Seleccionar dueño</option>
                                    {usuarios.map((u) => (
                                        <option key={u._id} value={u._id}>
                                            {u.nombre} {u.apellido} ({u.email})
                                        </option>
                                    ))}
                                </select>
                            </label>
                        ) : (
                            <div className="rounded-lg border border-black/[.08] bg-zinc-50 px-3 py-2 text-xs text-zinc-600 dark:border-white/[.145] dark:bg-white/[.04] dark:text-zinc-400">
                                Dueño:{" "}
                                <span className="font-medium text-foreground">
                                    {usuarioDb
                                        ? `${usuarioDb.nombre} ${usuarioDb.apellido}`
                                        : "Cargando sesión..."}
                                </span>
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-3">
                            <label className="flex flex-col gap-1 text-xs font-medium">
                                Sexo
                                <select
                                    value={sexo}
                                    onChange={(e) => setSexo(e.target.value as "macho" | "hembra")}
                                    className="h-10 rounded-lg border border-black/[.12] bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 px-3 text-sm dark:border-white/[.16]"
                                >
                                    <option value="macho">Macho</option>
                                    <option value="hembra">Hembra</option>
                                </select>
                            </label>

                            <label className="flex flex-col gap-1 text-xs font-medium">
                                Peso (kg)
                                <input
                                    type="number"
                                    step="0.1"
                                    value={pesoKg}
                                    onChange={(e) => setPesoKg(e.target.value)}
                                    className="h-10 rounded-lg border border-black/[.12] bg-transparent px-3 text-sm dark:border-white/[.16]"
                                />
                            </label>
                        </div>

                        <label className="flex flex-col gap-1 text-xs font-medium">
                            Raza
                            <input
                                value={raza}
                                onChange={(e) => setRaza(e.target.value)}
                                className="h-10 rounded-lg border border-black/[.12] bg-transparent px-3 text-sm dark:border-white/[.16]"
                            />
                        </label>

                        {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
                        {mensaje && (
                            <p className="text-xs text-teal-700 dark:text-teal-300">{mensaje}</p>
                        )}

                        <button
                            type="submit"
                            className="mt-1 flex h-11 items-center justify-center rounded-full bg-foreground px-6 text-sm font-medium text-background hover:bg-[#383838] dark:hover:bg-[#ccc]"
                        >
                            Guardar mascota
                        </button>
                    </form>

                    <section
                        aria-busy={cargandoAnimales}
                        className="grid grid-cols-1 gap-4 self-start sm:grid-cols-2 lg:col-span-8"
                    >
                        {cargandoAnimales ? (
                            <MascotasListaSkeleton />
                        ) : animales.length === 0 ? (
                            <p className="text-sm text-zinc-500 dark:text-zinc-400">
                                No hay mascotas registradas todavía.
                            </p>
                        ) : (
                            animales.map((animal) => (
                                <div
                                    key={animal._id}
                                    className="flex min-h-[104px] sm:min-h-[120px] flex-col gap-2 rounded-2xl border border-black/[.08] bg-white p-3 sm:p-5 dark:border-white/[.145] dark:bg-zinc-950/60"
                                >
                                    <div className="flex items-center justify-between">
                                        <h2 className="text-base font-semibold text-teal-700 dark:text-teal-300">
                                            {animal.nombre}
                                        </h2>
                                        <span className="rounded-full bg-black/[.05] px-2.5 py-0.5 font-mono text-xs dark:bg-white/[.08]">
                                            {animal.sexo}
                                        </span>
                                    </div>
                                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                        Especie: {animal.tipoAnimal?.especie ?? "—"} · Raza:{" "}
                                        {animal.raza ?? "—"}
                                    </p>
                                    {animal.pesoKg !== undefined && (
                                        <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                            Peso: {animal.pesoKg} kg
                                        </p>
                                    )}
                                </div>
                            ))
                        )}
                    </section>
                </div>
            </main>
        </div>
    );
}