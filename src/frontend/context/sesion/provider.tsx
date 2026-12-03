"use client";

import React, { createContext, Suspense, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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

function IconoRuta({ href, className = "h-5 w-5" }: { href: string; className?: string }) {
    switch (href) {
        case "/":
            return (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
                    <path d="M3 10.5L12 3l9 7.5" />
                    <path d="M5 9.5V20h14V9.5" />
                </svg>
            );
        case "/servicios":
            return (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
                    <path d="M12 3v18M3 12h18" />
                    <circle cx="12" cy="12" r="7" />
                </svg>
            );
        case "/turnos":
            return (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
                    <rect x="3" y="4" width="18" height="17" rx="2" />
                    <path d="M16 2v4M8 2v4M3 10h18" />
                </svg>
            );
        case "/mascotas":
            return <IconHuella className={className} />;
        case "/historias-clinicas":
            return (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
                    <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
                    <path d="M14 3v6h6M9 14h6M12 11v6" />
                </svg>
            );
        case "/panel":
            return (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
                    <rect x="3" y="3" width="8" height="8" rx="1.5" />
                    <rect x="13" y="3" width="8" height="5" rx="1.5" />
                    <rect x="13" y="10" width="8" height="11" rx="1.5" />
                    <rect x="3" y="13" width="8" height="8" rx="1.5" />
                </svg>
            );
        case "/mi-perfil-medico":
            return (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6" />
                </svg>
            );
        default:
            return (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
                    <circle cx="12" cy="12" r="8" />
                </svg>
            );
    }
}

interface AccesoRapido {
    href: string;
    label: string;
    publico?: boolean;
    mobileLabel?: string;
    roles?: RolUsuario[];
}

const ACCESOS_RAPIDOS: AccesoRapido[] = [
    { href: "/", label: "Inicio", publico: true },
    { href: "/servicios", label: "Servicios", roles: ["cliente", "admin"] },
    { href: "/turnos", label: "Turnos", roles: ["cliente", "medico", "admin"] },
    { href: "/mascotas", label: "Mascotas", roles: ["cliente", "admin"] },
    { href: "/historias-clinicas", label: "Historias Clínicas", mobileLabel: "Historias", roles: ["cliente", "medico", "admin"] },
    { href: "/panel", label: "Panel", roles: ["admin"] },
    { href: "/mi-perfil-medico", label: "Perfil Médico", roles: ["medico", "admin"] },
];

function esRutaActiva(pathname: string | null, href: string): boolean {
    if (!pathname) return false;
    return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

function NavegacionConRuta({
    enlacesVisibles,
    isLoaded,
    isSignedIn,
    rolDb,
}: {
    enlacesVisibles: AccesoRapido[];
    isLoaded: boolean;
    isSignedIn: boolean;
    rolDb: RolUsuario | undefined;
}) {
    const pathname = usePathname();

    return (
        <>
            <header className="fixed inset-x-0 top-0 z-50 border-b border-black/8 bg-white/85 dark:border-white/[.145] dark:bg-black/85">
                <div className="mx-auto flex h-10 sm:h-14 w-full max-w-[1600px] items-center justify-between gap-4 px-2 sm:px-10">
                    <Link
                        href="/"
                        className="flex items-center gap-2.5 text-lg font-semibold tracking-tight text-sky-700 dark:text-sky-400"
                    >
                        <IconHuella className="h-5 w-5 text-teal-700 dark:text-teal-300" />
                        <span>Zootec</span>
                    </Link>

                    <div className="flex items-center gap-5">
                        <nav className="hidden items-center gap-4 overflow-x-auto text-sm font-medium text-zinc-600 dark:text-zinc-400 md:flex lg:gap-7">
                            {enlacesVisibles.map((item) => {
                                const activa = esRutaActiva(pathname, item.href);
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className={`whitespace-nowrap ${activa
                                            ? "text-sky-700 dark:text-sky-400"
                                            : "hover:text-sky-700 dark:hover:text-sky-400"
                                            }`}
                                    >
                                        {item.label}
                                    </Link>
                                );
                            })}
                        </nav>

                        <div className="flex items-center gap-3">
                            {isLoaded && !isSignedIn && (
                                <SignInButton mode="modal">
                                    <button
                                        type="button"
                                        className="whitespace-nowrap rounded-full bg-foreground px-4 py-1.5 text-xs font-medium text-background hover:bg-[#383838] dark:hover:bg-[#ccc]"
                                    >
                                        Ingresar con Google
                                    </button>
                                </SignInButton>
                            )}

                            {isLoaded && isSignedIn && (
                                <div className="flex items-center gap-2.5">
                                    {rolDb && (
                                        <span className="hidden items-center gap-1.5 rounded-full border border-black/[.08] bg-zinc-50 px-2.5 py-0.5 font-mono text-[11px] text-teal-700 dark:border-white/[.145] dark:bg-white/[.04] dark:text-teal-300 sm:inline-flex">
                                            <svg
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="1.8"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                className="h-3.5 w-3.5"
                                                aria-hidden="true"
                                            >
                                                <circle cx="12" cy="8" r="4" />
                                                <path d="M4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5" />
                                            </svg>
                                            {rolDb}
                                        </span>
                                    )}
                                    <UserButton />
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </header>

            <nav
                aria-label="Navegación móvil"
                className="fixed inset-x-0 bottom-0 z-50 border-t border-black/8 bg-white/95 dark:border-white/[.145] dark:bg-black/95 md:hidden"
            >
                <div className="mx-auto flex h-14 max-w-full items-center justify-around gap-1 overflow-x-auto px-2">
                    {enlacesVisibles.map((item) => {
                        const activa = esRutaActiva(pathname, item.href);
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`flex min-w-[56px] flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[10px] font-medium ${activa
                                    ? "bg-sky-500/12 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300"
                                    : "text-zinc-600 hover:text-sky-700 dark:text-zinc-400 dark:hover:text-sky-400"
                                    }`}
                            >
                                <IconoRuta href={item.href} className="h-5 w-5 shrink-0" />
                                <span className="whitespace-nowrap leading-none">
                                    {item.mobileLabel ?? item.label}
                                </span>
                            </Link>
                        );
                    })}
                </div>
            </nav>
        </>
    );
}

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
            <Suspense fallback={null}>
                <NavegacionConRuta
                    enlacesVisibles={enlacesVisibles}
                    isLoaded={isLoaded}
                    isSignedIn={Boolean(isSignedIn)}
                    rolDb={usuarioDb?.rol}
                />
            </Suspense>

            <div className="pb-20 md:pb-0">{children}</div>
        </SesionContext.Provider>
    );
}

export function useSesion() {
    return useContext(SesionContext);
}

export default SesionProvider;