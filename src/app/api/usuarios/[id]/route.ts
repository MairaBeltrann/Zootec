import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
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
        processRequest: async (): Promise<PropsResponse> => {
            const { userId } = await auth();
            if (!userId) {
                return {
                    status: 401,
                    info: { message: "No autenticado." },
                };
            }

            const solicitante = await Usuario.findOne({ clerkId: userId }).lean();
            if (!solicitante || solicitante.rol !== "admin") {
                return {
                    status: 403,
                    info: { message: "Solo un administrador puede eliminar usuarios." },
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