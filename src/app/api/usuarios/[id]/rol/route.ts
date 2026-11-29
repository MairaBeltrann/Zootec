import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { handleApiRequest } from "@/backend/handlers/request";
import { PropsResponse } from "@/shared/types/response";
import Usuario from "@/backend/models/usuario";

const ROLES_VALIDOS = ["cliente", "medico", "admin"] as const;
type RolValido = (typeof ROLES_VALIDOS)[number];

export async function PATCH(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
    return handleApiRequest({
        route: "/api/usuarios/[id]/rol",
        method: "PATCH",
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
                    info: { message: "Solo un administrador puede cambiar roles." },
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

            return {
                status: 200,
                details: usuarioActualizado,
                info: { message: "Rol actualizado correctamente." },
            };
        },
    });
}