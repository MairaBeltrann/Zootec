import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import type { RolUsuario } from "@/backend/types/global";

const isProtectedRoute = createRouteMatcher([
    "/panel(.*)",
    "/turnos(.*)",
    "/mascotas(.*)",
    "/mi-perfil-medico(.*)",
    "/historias-clinicas(.*)",
    "/api/turnos(.*)",
    "/api/mascotas(.*)",
    "/api/sucursales(.*)",
    "/api/mi-medico(.*)",
    "/api/tipos-animal(.*)",
    "/api/historias-clinicas(.*)"
]);

const isApiRoute = createRouteMatcher(["/api(.*)", "/trpc(.*)"]);

const ROUTE_ROLES: {
    matcher: ReturnType<typeof createRouteMatcher>;
    roles: RolUsuario[];
}[] = [
        { matcher: createRouteMatcher(["/panel(.*)"]), roles: ["admin"] },
        { matcher: createRouteMatcher(["/api/usuarios(.*)"]), roles: ["admin"] },
        {
            matcher: createRouteMatcher([
                "/historias-clinicas(.*)",
                "/api/historias-clinicas(.*)",
            ]),
            roles: ["medico", "admin"],
        },
    ];

export default clerkMiddleware(async (auth, req) => {
    if (!isProtectedRoute(req)) {
        return NextResponse.next();
    }

    const { userId, sessionClaims } = await auth.protect();

    if (!userId) {
        return NextResponse.next();
    }

    const metadata = (sessionClaims?.publicMetadata ?? {}) as { role?: RolUsuario };
    const rol = metadata.role;

    if (rol) {
        for (const regla of ROUTE_ROLES) {
            if (regla.matcher(req) && !regla.roles.includes(rol)) {
                if (isApiRoute(req)) {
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