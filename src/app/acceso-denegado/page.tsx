import Link from "next/link";

export default function AccesoDenegadoPage() {
    return (
        <div className="flex min-h-screen flex-col bg-zinc-50 font-sans dark:bg-black">
            <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col items-center justify-center gap-4 px-6 pt-24 pb-16 text-center sm:px-10">
                <span className="rounded-full border border-black/8 bg-white px-3 py-1 font-mono text-xs text-teal-700 dark:border-white/[.145] dark:bg-zinc-950/60 dark:text-teal-300">
                    403 · Acceso restringido
                </span>
                <h1 className="text-3xl font-semibold tracking-tight text-sky-700 dark:text-sky-400">
                    No tenés permiso para ver esta sección
                </h1>
                <p className="max-w-md text-sm text-zinc-600 dark:text-zinc-400">
                    Tu cuenta actual no tiene el rol necesario para acceder a esta ruta de Zootec.
                </p>
                <Link
                    href="/"
                    className="mt-2 inline-flex h-10 items-center justify-center rounded-full bg-foreground px-5 text-xs font-medium text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
                >
                    Volver al inicio
                </Link>
            </main>
        </div>
    );
}