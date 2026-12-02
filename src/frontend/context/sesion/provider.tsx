"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { SignInButton, UserButton, useAuth, useUser } from "@clerk/nextjs";

export type RolUsuario = "cliente" | "medico" | "admin";

export interface UsuarioDb {
    _id: string;
    clerkId: string;
    nombre: string;
    apellido: string;
    email: string;
    rol: RolUsuario;
    activo?: boolean;
}

interface SesionContextType {
    isLoaded: boolean;
    isSignedIn: boolean;
    userId: string | null;
    email: string | null;
    fullName: string | null;
    rol: RolUsuario | null;
    usuarioDb: UsuarioDb | null;
    sincronizando: boolean;
}

const SesionContext = createContext<SesionContextType>({
    isLoaded: false,
    isSignedIn: false,
    userId: null,
    email: null,
    fullName: null,
    rol: null,
    usuarioDb: null,
    sincronizando: false,
});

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

interface AccesoRapido {
    href: string;
    label: string;
    publico?: boolean;
    roles?: RolUsuario[];
}

const ACCESOS_RAPIDOS: AccesoRapido[] = [
    { href: "/", label: "Inicio", publico: true },
    { href: "/servicios", label: "Servicios", publico: true },
    { href: "/turnos", label: "Turnos", roles: ["cliente", "medico", "admin"] },
    { href: "/mascotas", label: "Mascotas", roles: ["cliente", "medico", "admin"] },
    { href: "/historias-clinicas", label: "Historias Clínicas", roles: ["medico", "admin"] },
    { href: "/panel", label: "Panel", roles: ["admin"] },
    { href: "/mi-perfil-medico", label: "Mi Perfil Médico", roles: ["medico", "admin"] },
];

export function SesionProvider({ children }: { children: React.ReactNode }) {
    const { isLoaded: authLoaded, isSignedIn, userId } = useAuth();
    const { isLoaded: userLoaded, user } = useUser();

    const [usuarioDb, setUsuarioDb] = useState<UsuarioDb | null>(null);
    const [sincronizando, setSincronizando] = useState(false);

    const email = user?.primaryEmailAddress?.emailAddress ?? null;
    const fullName = user?.fullName ?? null;
    const rol = usuarioDb?.rol ?? null;
    const isLoaded = authLoaded && userLoaded;

    const enlacesVisibles = ACCESOS_RAPIDOS.filter((item) => {
        if (item.publico) return true;
        if (!isSignedIn || !rol) return false;
        return item.roles ? item.roles.includes(rol) : true;
    });

    useEffect(() => {
        if (!isLoaded) return;

        if (!isSignedIn || !userId || !email) {
            setUsuarioDb(null);
            return;
        }

        let cancelado = false;

        async function guardarUsuarioEnDb() {
            setSincronizando(true);
            try {
                const nombre =
                    user?.firstName?.trim() ||
                    user?.fullName?.trim().split(" ")[0] ||
                    "Usuario";
                const apellido =
                    user?.lastName?.trim() ||
                    user?.fullName?.trim().split(" ").slice(1).join(" ") ||
                    "Google";

                const res = await fetch("/api/usuarios/sync", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        clerkId: userId,
                        email,
                        nombre,
                        apellido,
                    }),
                });

                const data = await res.json();
                if (!cancelado && res.ok && data?.details) {
                    setUsuarioDb(data.details);
                }
            } catch (err) {
                console.error("Error sincronizando usuario de Clerk con MongoDB:", err);
            } finally {
                if (!cancelado) {
                    setSincronizando(false);
                }
            }
        }

        guardarUsuarioEnDb();

        return () => {
            cancelado = true;
        };
    }, [isLoaded, isSignedIn, userId, email, user?.firstName, user?.lastName, user?.fullName]);

    const value: SesionContextType = {
        isLoaded,
        isSignedIn: Boolean(isSignedIn),
        userId: userId ?? null,
        email,
        fullName,
        rol: usuarioDb?.rol ?? null,
        usuarioDb,
        sincronizando,
    };

    return (
        <SesionContext.Provider value={value}>
            <header className="fixed inset-x-0 top-0 z-50 border-b border-black/8 bg-white/85 backdrop-blur-md dark:border-white/[.145] dark:bg-black/85">
                <div className="mx-auto flex h-16 w-full max-w-[1600px] items-center justify-between gap-4 px-6 sm:px-10">
                    <Link
                        href="/"
                        className="flex items-center gap-2.5 text-lg font-semibold tracking-tight text-sky-700 dark:text-sky-400"
                    >
                        <IconHuella className="h-5 w-5 text-teal-700 dark:text-teal-300" />
                        <span>Zootec</span>
                    </Link>

                    <div className="flex items-center gap-5">
                        <nav className="flex items-center gap-4 overflow-x-auto text-sm font-medium text-zinc-600 dark:text-zinc-400 sm:gap-7">
                            {enlacesVisibles.map((item) => (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className="whitespace-nowrap transition-colors hover:text-sky-700 dark:hover:text-sky-400"
                                >
                                    {item.label}
                                </Link>
                            ))}
                        </nav>

                        <div className="flex items-center gap-3">
                            {isLoaded && !isSignedIn && (
                                <SignInButton mode="modal">
                                    <button
                                        type="button"
                                        className="whitespace-nowrap rounded-full bg-foreground px-4 py-1.5 text-xs font-medium text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
                                    >
                                        Ingresar con Google
                                    </button>
                                </SignInButton>
                            )}

                            {isLoaded && isSignedIn && (
                                <div className="flex items-center gap-2.5">
                                    {usuarioDb?.rol && (
                                        <span className="hidden rounded-full border border-black/8 bg-zinc-50 px-2.5 py-0.5 font-mono text-[11px] text-teal-700 dark:border-white/[.145] dark:bg-white/4 dark:text-teal-300 sm:inline-block">
                                            {usuarioDb.rol}
                                        </span>
                                    )}
                                    <UserButton />
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </header>

            {children}
        </SesionContext.Provider>
    );
}

export function useSesion() {
    return useContext(SesionContext);
}

export default SesionProvider;