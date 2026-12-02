import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import type { RolUsuario } from "@/backend/types/global";

const PROTECTED_PREFIXES = [
    "/panel",
    "/turnos",
    "/mascotas",
    "/mi-perfil-medico",
    "/historias-clinicas",
    "/api/turnos",
    "/api/mascotas",
    "/api/sucursales",
    "/api/mi-medico",
    "/api/tipos-animal",
    "/api/historias-clinicas",
];

const ROUTE_ROLES: {
    prefixes: string[];
    roles: RolUsuario[];
}[] = [
    { prefixes: ["/panel"], roles: ["admin"] },
    { prefixes: ["/api/usuarios"], roles: ["admin"] },
    {
        prefixes: ["/historias-clinicas", "/api/historias-clinicas"],
        roles: ["cliente", "medico", "admin"],
    },
];

function matchesAnyPrefix(pathname: string, prefixes: string[]): boolean {
    return prefixes.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
}

export default clerkMiddleware(async (auth, req) => {
    const pathname = req.nextUrl.pathname;
    const isApiRoute = pathname.startsWith("/api") || pathname.startsWith("/trpc");
    const isProtectedRoute = matchesAnyPrefix(pathname, PROTECTED_PREFIXES);

    if (!isProtectedRoute && !matchesAnyPrefix(pathname, ["/api/usuarios"])) {
        return NextResponse.next();
    }

    const { userId, sessionClaims } = await auth.protect();

    if (!userId) {
        return NextResponse.next();
    }

    const metadata = (sessionClaims?.publicMetadata ?? {}) as { role?: RolUsuario };
    const rol = metadata.role;

    const esRutaSyncUsuario = pathname === "/api/usuarios/sync";

    if (!esRutaSyncUsuario && rol) {
        for (const regla of ROUTE_ROLES) {
            if (matchesAnyPrefix(pathname, regla.prefixes) && !regla.roles.includes(rol)) {
                if (isApiRoute) {
                    return NextResponse.json(
                        {
                            info: {
                                message: "No tenés permiso para realizar esta acción.",
                            },
                        },
                        { status: 403 }
                    );
                }

                return NextResponse.redirect(new URL("/acceso-denegado", req.url));
            }
        }
    }

    return NextResponse.next();
});

export const config = {
    matcher: [
        "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
        "/(api|trpc)(.*)",
    ],
};