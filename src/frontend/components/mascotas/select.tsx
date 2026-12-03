"use client";

import SelectorEspecieSkeleton from "./selectorEspecieSkeleton";

export interface OpcionTipoAnimal {
    _id: string;
    especie: string;
}

interface SelectorEspecieProps {
    tipos: OpcionTipoAnimal[];
    value: string;
    onChange: (id: string) => void;
    disabled?: boolean;
    loading?: boolean;
}

function normalizarEspecie(especie: string): string {
    return especie
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

function SvgEspecie({ especie }: { especie: string }) {
    const clave = normalizarEspecie(especie);

    switch (clave) {
        case "perro":
            return (
                <svg viewBox="0 0 36 36" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M8 10l4 4h12l4-4v9a9 9 0 0 1-9 9h-2a9 9 0 0 1-9-9v-9z" />
                    <circle cx="14.5" cy="18.5" r="1.2" fill="currentColor" stroke="none" />
                    <circle cx="21.5" cy="18.5" r="1.2" fill="currentColor" stroke="none" />
                    <path d="M16 22.5h4l-2 2.2-2-2.2z" fill="currentColor" stroke="none" />
                </svg>
            );
        case "gato":
            return (
                <svg viewBox="0 0 36 36" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 9l5.5 4.2h7L27 9v10a9 9 0 0 1-9 9 9 9 0 0 1-9-9V9z" />
                    <circle cx="14.5" cy="18.5" r="1.2" fill="currentColor" stroke="none" />
                    <circle cx="21.5" cy="18.5" r="1.2" fill="currentColor" stroke="none" />
                    <path d="M18 21.5v2.2m-2.2.3c.7.7 1.5.7 2.2 0 .7.7 1.5.7 2.2 0" />
                    <path d="M6 18h4M26 18h4" />
                </svg>
            );
        case "conejo":
            return (
                <svg viewBox="0 0 36 36" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <ellipse cx="14" cy="10" rx="2.5" ry="6.5" />
                    <ellipse cx="22" cy="10" rx="2.5" ry="6.5" />
                    <circle cx="18" cy="22.5" r="7.5" />
                    <circle cx="15.5" cy="21.5" r="1.1" fill="currentColor" stroke="none" />
                    <circle cx="20.5" cy="21.5" r="1.1" fill="currentColor" stroke="none" />
                    <circle cx="18" cy="24.5" r="1.2" fill="currentColor" stroke="none" />
                </svg>
            );
        case "hamster":
            return (
                <svg viewBox="0 0 36 36" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="13" r="3" />
                    <circle cx="25" cy="13" r="3" />
                    <ellipse cx="18" cy="20.5" rx="9.5" ry="8" />
                    <circle cx="14.5" cy="19" r="1.2" fill="currentColor" stroke="none" />
                    <circle cx="21.5" cy="19" r="1.2" fill="currentColor" stroke="none" />
                    <path d="M16.5 23.5h3" />
                </svg>
            );
        case "ave":
            return (
                <svg viewBox="0 0 36 36" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 10a5 5 0 0 1 5 5c0 6.5-5.5 11-12.5 11H8l4.5-5.5A11 11 0 0 1 22 10z" />
                    <path d="M27 14l4 1.5-4 1.5" />
                    <circle cx="23.5" cy="13.5" r="1.1" fill="currentColor" stroke="none" />
                    <path d="M14 26v4m4-4v4" />
                </svg>
            );
        case "tortuga":
            return (
                <svg viewBox="0 0 36 36" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M8 22a10 10 0 0 1 20 0H8z" />
                    <path d="M18 12v10M12.5 15l11 7M23.5 15l-11 7" />
                    <path d="M28 19.5h3.5a2.5 2.5 0 0 1 0 5H28" />
                    <path d="M11 22v4m14-4v4" />
                </svg>
            );
        case "reptil":
            return (
                <svg viewBox="0 0 36 36" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M7 23c3-6 7-9 12-9 4 0 7 2 12 4-3 2-5 3-8 3-4 0-7 2-9 5" />
                    <circle cx="24.5" cy="17.5" r="1.1" fill="currentColor" stroke="none" />
                    <path d="M31 18l3-1m-3 1l3 1" />
                </svg>
            );
        default:
            return (
                <svg viewBox="0 0 36 36" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="13" r="2.3" />
                    <circle cx="18" cy="10.5" r="2.3" />
                    <circle cx="25" cy="13" r="2.3" />
                    <path d="M18 16.5c-4.5 0-7.5 3-7.5 6.5 0 2.5 2 4 4.5 4h6c2.5 0 4.5-1.5 4.5-4 0-3.5-3-6.5-7.5-6.5z" />
                </svg>
            );
    }
}

export default function SelectorEspecie({
    tipos,
    value,
    onChange,
    disabled = false,
    loading
}: SelectorEspecieProps) {

    if (loading) {
        return <SelectorEspecieSkeleton />;
    }

    return (
        <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Tipo de animal
            </span>

            <input
                type="text"
                tabIndex={-1}
                aria-hidden="true"
                required
                value={value}
                onChange={() => { }}
                className="sr-only"
            />

            <div
                role="radiogroup"
                aria-label="Tipo de animal"
                className="grid grid-cols-2 gap-2 sm:grid-cols-3"
            >
                {tipos.map((tipo) => {
                    const seleccionada = value === tipo._id;
                    return (
                        <button
                            key={tipo._id}
                            type="button"
                            role="radio"
                            aria-checked={seleccionada}
                            disabled={disabled}
                            onClick={() => onChange(tipo._id)}
                            className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border px-2.5 py-3 text-center disabled:opacity-50 ${seleccionada
                                ? "border-sky-600 bg-sky-500/15 text-sky-800 ring-1 ring-sky-600 dark:border-sky-400 dark:bg-sky-500/20 dark:text-sky-200 dark:ring-sky-400"
                                : "border-black/[.1] bg-zinc-50/70 text-zinc-700 hover:border-sky-500/40 hover:bg-white dark:border-white/[.14] dark:bg-white/[.02] dark:text-zinc-300 dark:hover:bg-white/[.06]"
                                }`}
                        >
                            <SvgEspecie especie={tipo.especie} />
                            <span className="text-xs font-medium capitalize">
                                {tipo.especie}
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}