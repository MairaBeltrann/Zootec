"use client";

import { useEffect, useState } from "react";
import { useSesion, type RolUsuario } from "@/frontend/context/sesion/provider";

interface UsuarioItem {
    _id: string;
    clerkId: string;
    nombre: string;
    apellido: string;
    email: string;
    rol: RolUsuario;
}

const ROLES: RolUsuario[] = ["cliente", "medico", "admin"];

export default function PanelCliente() {
    const { isLoaded, isSignedIn, rol: rolActual, usuarioDb } = useSesion();

    const [usuarios, setUsuarios] = useState<UsuarioItem[]>([]);
    const [busqueda, setBusqueda] = useState("");
    const [cargando, setCargando] = useState(true);
    const [actualizandoId, setActualizandoId] = useState<string | null>(null);
    const [mensaje, setMensaje] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const esAdmin = rolActual === "admin";

    async function cargarUsuarios() {
        setCargando(true);
        setError(null);
        try {
            const res = await fetch("/api/usuarios", { cache: "no-store" });
            const data = await res.json();
            if (!res.ok) {
                setError(data?.info?.message || "No se pudieron cargar los usuarios.");
            } else if (Array.isArray(data?.details)) {
                setUsuarios(data.details);
            }
        } catch {
            setError("Error de red al cargar los usuarios.");
        } finally {
            setCargando(false);
        }
    }

    useEffect(() => {
        cargarUsuarios();
    }, []);

    async function eliminarUsuario(usuarioId: string) {
        setError(null);
        setMensaje(null);
        setActualizandoId(usuarioId);

        try {
            const res = await fetch(`/api/usuarios/${usuarioId}`, {
                method: "DELETE",
            });
            const data = await res.json();

            if (!res.ok) {
                setError(data?.info?.message || "No se pudo eliminar el usuario.");
            } else {
                setUsuarios((prev) => prev.filter((u) => u._id !== usuarioId));
                setMensaje("Usuario eliminado correctamente.");
            }
        } catch {
            setError("Error de red al eliminar el usuario.");
        } finally {
            setActualizandoId(null);
        }
    }

    async function cambiarRol(usuarioId: string, nuevoRol: RolUsuario) {
        setError(null);
        setMensaje(null);
        setActualizandoId(usuarioId);

        try {
            const res = await fetch(`/api/usuarios/${usuarioId}/rol`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ rol: nuevoRol }),
            });
            const data = await res.json();

            if (!res.ok) {
                setError(data?.info?.message || "No se pudo actualizar el rol.");
            } else {
                setUsuarios((prev) =>
                    prev.map((u) => (u._id === usuarioId ? { ...u, rol: nuevoRol } : u))
                );
                setMensaje("Rol actualizado correctamente.");
            }
        } catch {
            setError("Error de red al actualizar el rol.");
        } finally {
            setActualizandoId(null);
        }
    }

    const usuariosFiltrados = usuarios.filter((u) => {
        const q = busqueda.trim().toLowerCase();
        if (!q) return true;
        return (
            `${u.nombre} ${u.apellido}`.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q) ||
            u.rol.toLowerCase().includes(q)
        );
    });

    return (
        <div className="flex min-h-screen flex-col bg-zinc-50 font-sans dark:bg-black">
            <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-8 px-6 pt-28 pb-16 sm:px-10">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div className="flex flex-col gap-2">
                        <h1 className="text-3xl font-semibold tracking-tight text-sky-700 dark:text-sky-400">
                            Panel de administración y usuarios
                        </h1>
                        <p className="text-sm text-zinc-600 dark:text-zinc-400">
                            Los clientes se registran automáticamente al ingresar con Google. Desde acá el administrador asigna roles de médico o administrador.
                        </p>
                    </div>

                    <input
                        type="search"
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        placeholder="Buscar por nombre, email o rol..."
                        className="h-10 w-full rounded-lg border border-black/[.12] bg-white px-3.5 text-sm dark:border-white/[.16] dark:bg-zinc-950/60 sm:w-72"
                    />
                </div>

                {isLoaded && !isSignedIn && (
                    <div className="rounded-2xl border border-black/[.08] bg-white p-6 text-sm text-zinc-600 dark:border-white/[.145] dark:bg-zinc-950/60 dark:text-zinc-400">
                        Iniciá sesión con tu cuenta de Google para ver tu sesión y administrar roles.
                    </div>
                )}

                {isLoaded && isSignedIn && !esAdmin && (
                    <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 text-sm text-amber-800 dark:text-amber-300">
                        Tu cuenta actual tiene rol <span className="font-mono font-semibold">{rolActual ?? "cliente"}</span>. Solo un usuario con rol <span className="font-mono font-semibold">admin</span> puede modificar roles de otros usuarios.
                    </div>
                )}

                {error && (
                    <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-700 dark:text-red-300">
                        {error}
                    </p>
                )}

                {mensaje && (
                    <p className="rounded-xl border border-teal-500/30 bg-teal-500/10 px-4 py-3 text-xs text-teal-700 dark:text-teal-300">
                        {mensaje}
                    </p>
                )}

                {cargando ? (
                    <p className="text-sm text-zinc-500">Cargando usuarios registrados...</p>
                ) : (
                    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {usuariosFiltrados.map((u) => {
                            const esMismoAdmin = Boolean(usuarioDb?._id && usuarioDb._id === u._id);

                            return (
                                <div
                                    key={u._id}
                                    className="flex flex-col justify-between gap-4 rounded-2xl border border-black/[.08] bg-white p-5 dark:border-white/[.145] dark:bg-zinc-950/60"
                                >
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <h2 className="text-base font-semibold text-teal-700 dark:text-teal-300">
                                                {u.nombre} {u.apellido}
                                            </h2>
                                            <span className="rounded-full bg-black/[.05] px-2.5 py-0.5 font-mono text-xs dark:bg-white/[.08]">
                                                {u.rol}
                                            </span>
                                        </div>
                                        <p className="text-xs text-zinc-600 dark:text-zinc-400">{u.email}</p>
                                    </div>

                                    {esAdmin && !esMismoAdmin && (
                                        <button
                                            type="button"
                                            disabled={actualizandoId === u._id}
                                            onClick={() => eliminarUsuario(u._id)}
                                            className="h-9 rounded-lg border border-red-500/30 px-3 text-xs font-medium text-red-700 transition-colors hover:bg-red-500/10 disabled:opacity-50 dark:text-red-300"
                                        >
                                            Eliminar usuario
                                        </button>
                                    )}

                                    {esAdmin && (
                                        <label className="flex flex-col gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                                            Cambiar rol
                                            <select
                                                value={u.rol}
                                                disabled={actualizandoId === u._id}
                                                onChange={(e) =>
                                                    cambiarRol(u._id, e.target.value as RolUsuario)
                                                }
                                                className="h-9 rounded-lg border border-black/[.12] bg-transparent px-2.5 text-xs font-medium text-foreground dark:border-white/[.16]"
                                            >
                                                {ROLES.map((r) => (
                                                    <option
                                                        key={r}
                                                        value={r}
                                                        disabled={esMismoAdmin && r !== "admin"}
                                                        className="bg-white text-black dark:bg-zinc-900 dark:text-white"
                                                    >
                                                        {r === "cliente"
                                                            ? "Cliente"
                                                            : r === "medico"
                                                                ? "Médico"
                                                                : "Administrador"}
                                                    </option>
                                                ))}
                                            </select>
                                        </label>
                                    )}
                                </div>
                            );
                        })}
                    </section>
                )}
            </main>
        </div>
    );
}