import { type NextRequest, NextResponse } from "next/server";
import { handleApiRequest } from "@/backend/handlers/request";
import { PropsResponse } from "@/shared/types/response";
import Usuario from "@/backend/models/usuario";

export async function DELETE(
    _req: NextRequest,
    context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
    return handleApiRequest({
        route: "/api/usuarios/[id]",
        method: "DELETE",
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

            if (String(solicitante._id) === String(id)) {
                return {
                    status: 400,
                    info: { message: "No podés eliminar tu propia cuenta de administrador." },
                };
            }

            const eliminado = await Usuario.findByIdAndDelete(id).lean();
            if (!eliminado) {
                return {
                    status: 404,
                    info: { message: "Usuario no encontrado." },
                };
            }

            return {
                status: 200,
                details: eliminado,
                info: { message: "Usuario eliminado correctamente." },
            };
        },
    });
}