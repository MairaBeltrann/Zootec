import { Metadata } from "next";
import Link from "next/link";
import ServiciosHome from "@/frontend/components/servicios/serviciosHome";

export async function generateMetadata(): Promise<Metadata> {
    const title = "Inicio";
    const description = "Administración de prestaciones veterinarias, gestión de mascotas, reserva de turnos con seña digital del 10% y seguimiento de historias clínicas.";

    return {
        title,
        description,
        openGraph: {
            title: `${title} | Zootec`,
            description,
        },
    };
}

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

export default function Home() {
    return (
        <div className="flex min-h-screen flex-col bg-zinc-50 font-sans dark:bg-black">
            <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col justify-between gap-10 sm:gap-8 px-2 pt-14 sm:pt-20 pb-8 sm:px-10">
                <section className="grid grid-cols-1 items-center gap-10 rounded-2xl border border-black/[.08] bg-white p-4 sm:p-8 dark:border-white/[.145] dark:bg-zinc-950/60 lg:grid-cols-12 lg:p-12">
                    <div className="flex flex-col gap-5 lg:col-span-7">
                        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-black/[.08] bg-zinc-50 px-3 py-1 text-xs font-medium text-teal-700 dark:border-white/[.145] dark:bg-white/[.04] dark:text-teal-300">
                            <IconHuella className="h-3.5 w-3.5" />
                            Sistema de Gestión Veterinaria
                        </span>

                        <h1 className="text-2xl font-semibold leading-tight tracking-tight text-sky-700 dark:text-sky-400 sm:text-4xl lg:text-5xl">
                            Atención clínica, turnos con seña digital e historias médicas en{" "}
                            <code className="rounded bg-black/[.06] px-2 py-0.5 font-mono text-[0.80rem] sm:text-[0.85em] text-teal-700 dark:bg-white/[.08] dark:text-teal-300">
                                Zootec
                            </code>
                        </h1>

                        <p className="max-w-2xl text-base leading-6 sm:leading-7 text-zinc-600 dark:text-zinc-400">
                            Gestioná mascotas, reservá turnos en días hábiles con cálculo automático de
                            seña no reembolsable del 10% y consultá fichas clínicas actualizadas por el
                            equipo médico.
                        </p>

                        <div className="flex flex-col gap-3 pt-1 sm:pt-2 text-sm font-medium sm:flex-row">
                            <Link
                                href="/mascotas"
                                className="flex h-10 sm:h-11 items-center justify-center rounded-full bg-foreground px-6 text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
                            >
                                Agrega tu mascota
                            </Link>
                            <Link
                                href="/turnos"
                                className="flex h-10 sm:h-11 items-center justify-center rounded-full border border-black/[.08] px-6 transition-colors hover:border-transparent hover:bg-black/[.04] dark:border-white/[.145] dark:hover:bg-[#1a1a1a]"
                            >
                                Reservar turno
                            </Link>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:gap-4 sm:grid-cols-2 lg:col-span-5">
                        <div className="rounded-xl border border-black/[.08] bg-zinc-50/70 p-3 sm:p-5 dark:border-white/[.145] dark:bg-black/40">
                            <h2 className="text-sm font-semibold text-teal-700 dark:text-teal-300">
                                Reserva con seña del 10%
                            </h2>
                            <p className="mt-1 sm:mt-1.5 text-xs leading-4.5 sm:leading-5 text-zinc-600 dark:text-zinc-400">
                                Cálculo automático sobre tarifa fija del servicio. Bloqueo de domingos y
                                franjas ya ocupadas.
                            </p>
                        </div>

                        <div className="rounded-xl border border-black/[.08] bg-zinc-50/70 p-3 sm:p-5 dark:border-white/[.145] dark:bg-black/40">
                            <h2 className="text-sm font-semibold text-teal-700 dark:text-teal-300">
                                Historia clínica digital
                            </h2>
                            <p className="mt-1 sm:mt-1.5  text-xs leading-5 text-zinc-600 dark:text-zinc-400">
                                Lectura para dueños y registro de diagnósticos y tratamientos exclusivo
                                para médicos.
                            </p>
                        </div>

                        <div className="rounded-xl border border-black/[.08] bg-zinc-50/70 p-3 sm:p-5 sm:col-span-2 dark:border-white/[.145] dark:bg-black/40">
                            <h2 className="text-sm font-semibold text-teal-700 dark:text-teal-300">
                                Control por roles
                            </h2>
                            <p className="mt-1 sm:mt-1.5  text-xs leading-5 text-zinc-600 dark:text-zinc-400">
                                Accesos diferenciados para Clientes, Médicos de atención y Administrador
                                de sucursal.
                            </p>
                        </div>
                    </div>
                </section>
                <section className="flex flex-col gap-3 sm:gap-5">
                    <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-end">
                        <div>
                            <h2 className="text-xl font-semibold tracking-tight text-sky-700 dark:text-sky-400">
                                Servicios de la clínica
                            </h2>
                            <p className="text-sm text-zinc-600 dark:text-zinc-400">
                                Prestaciones disponibles para reserva online con confirmación por seña.
                            </p>
                        </div>
                    </div>

                    <ServiciosHome />
                </section>
            </main>
        </div>
    );
}