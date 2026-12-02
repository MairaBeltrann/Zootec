import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import sendApiResponse from "@/backend/handlers/reponse";
import { PropsResponse } from "@/shared/types/response";
import { conectDatabase } from "@/backend/utils/db";
import Usuario from "@/backend/models/usuario";

export type RolUsuario = "cliente" | "medico" | "admin";

export interface UsuarioAutenticado {
    _id: unknown;
    clerkId: string;
    email: string;
    nombre: string;
    apellido: string;
    rol: RolUsuario;
    activo?: boolean;
}

interface IApiRequest {
    processRequest: (context?: { usuario?: UsuarioAutenticado }) => Promise<PropsResponse>;
    route?: string;
    method?: string;
    requireAuth?: boolean;
    allowedRoles?: RolUsuario[];
}

export async function handleApiRequest(props: IApiRequest): Promise<NextResponse> {
    const {
        processRequest,
        route,
        method = "GET",
        requireAuth = false,
        allowedRoles,
    } = props;

    try {
        await conectDatabase();

        let usuarioAutenticado: UsuarioAutenticado | undefined;
        const debeValidarAuth = requireAuth || Boolean(allowedRoles && allowedRoles.length > 0);

        if (debeValidarAuth) {
            const { userId } = await auth();

            if (!userId) {
                return sendApiResponse({
                    status: 401,
                    info: { message: "No autenticado. Iniciá sesión con Google." },
                });
            }

            const usuarioDoc = await Usuario.findOne({ clerkId: userId }).lean<UsuarioAutenticado | null>();

            if (!usuarioDoc) {
                return sendApiResponse({
                    status: 403,
                    info: { message: "Usuario no registrado en el sistema." },
                });
            }

            if (usuarioDoc.activo === false) {
                return sendApiResponse({
                    status: 403,
                    info: { message: "Tu cuenta se encuentra desactivada." },
                });
            }

            if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(usuarioDoc.rol)) {
                return sendApiResponse({
                    status: 403,
                    info: { message: "No tenés permisos suficientes para esta acción." },
                });
            }

            usuarioAutenticado = usuarioDoc;
        }

        const result = await processRequest({ usuario: usuarioAutenticado });
        return sendApiResponse(result);
    } catch (error: unknown) {
        const err = error as { code?: number; name?: string; digest?: string; message?: string };

        if (
            err?.digest === "HANGING_PROMISE_REJECTION" ||
            err?.digest?.startsWith("NEXT_") ||
            err?.message?.includes("During prerendering")
        ) {
            throw error;
        }

        if (err?.code === 11000) {
            return sendApiResponse({
                status: 400,
                info: { message: "Registro duplicado" },
            });
        }

        if (err?.name === "ValidationError") {
            return sendApiResponse({
                status: 400,
                info: { message: err.message ?? "Error de validación" },
            });
        }

        console.error(`Error en ${method ?? ""} ${route ?? ""}:`, error);
        return sendApiResponse({
            status: 500,
            info: { message: "Error interno del servidor" },
        });
    }
}