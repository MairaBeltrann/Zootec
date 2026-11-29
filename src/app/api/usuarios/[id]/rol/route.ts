import { type NextRequest, NextResponse } from "next/server";
import { handleApiRequest } from "@/backend/handlers/request";
import { PropsResponse } from "@/shared/types/response";
import Usuario from "@/backend/models/usuario";
import { sincronizarRolEnClerk } from "@/backend/utils/clerk-rol";
import { RolUsuario } from "@/backend/types/global";

const ROLES_VALIDOS = ["cliente", "medico", "admin"] as const;
type RolValido = (typeof ROLES_VALIDOS)[number];

export async function PATCH(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
    return handleApiRequest({
        route: "/api/usuarios/[id]/rol",
        method: "PATCH",
        requireAuth: true,
        allowedRoles: ["admin"],
        processRequest: async (ctx): Promise<PropsResponse> => {
            const solicitante = ctx?.usuario;
            if (!solicitante) {
                return {
                    status: 401,
                    info: { message: "No autenticado." },
                };
            }

            const { id } = await context.params;
            const body = await req.json();
            const nuevoRol = body?.rol as RolValido;

            if (!ROLES_VALIDOS.includes(nuevoRol)) {
                return {
                    status: 400,
                    info: { message: "Rol inválido. Use cliente, medico o admin." },
                };
            }

            if (String(solicitante._id) === String(id) && nuevoRol !== "admin") {
                return {
                    status: 400,
                    info: { message: "No podés quitarte tu propio rol de administrador." },
                };
            }

            const usuarioActualizado = await Usuario.findByIdAndUpdate(
                id,
                { $set: { rol: nuevoRol } },
                { new: true, runValidators: true }
            ).lean();

            if (!usuarioActualizado) {
                return {
                    status: 404,
                    info: { message: "Usuario no encontrado." },
                };
            }

            if (usuarioActualizado.clerkId) {
                await sincronizarRolEnClerk(
                    usuarioActualizado.clerkId,
                    usuarioActualizado.rol as RolUsuario
                );
            }

            return {
                status: 200,
                details: usuarioActualizado,
                info: { message: "Rol actualizado correctamente." },
            };
        },
    });
}