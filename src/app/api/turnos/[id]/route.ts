import { type NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { handleApiRequest } from "@/backend/handlers/request";
import { PropsResponse } from "@/shared/types/response";
import Turno from "@/backend/models/turno";

const ESTADOS_PERMITIDOS = [
    "pendiente",
    "confirmado",
    "completado",
    "cancelado",
    "ausente",
] as const;

export async function PATCH(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
    return handleApiRequest({
        route: "/api/turnos/[id]",
        method: "PATCH",
        requireAuth: true,
        processRequest: async (ctx): Promise<PropsResponse> => {
            const rol = ctx?.usuario?.rol;
            if (!rol || !["medico", "admin", "cliente"].includes(rol)) {
                return {
                    status: 403,
                    info: { message: "No tenés permiso para actualizar turnos." },
                };
            }

            const { id } = await context.params;
            if (!mongoose.Types.ObjectId.isValid(id)) {
                return {
                    status: 400,
                    info: { message: "ID de turno inválido." },
                };
            }

            const body = await req.json();
            const nuevoEstado = String(body?.estado ?? "").trim();

            if (!ESTADOS_PERMITIDOS.includes(nuevoEstado as (typeof ESTADOS_PERMITIDOS)[number])) {
                return {
                    status: 400,
                    info: { message: "Estado de turno no válido." },
                };
            }

            const turnoActualizado = await Turno.findByIdAndUpdate(
                id,
                { $set: { estado: nuevoEstado } },
                { returnDocument: "after", runValidators: true }
            )
                .populate("animal", "nombre raza")
                .populate("servicio", "nombre precio porcentajeReserva")
                .populate("sucursal", "nombre")
                .populate("usuario", "nombre apellido telefono")
                .lean();

            if (!turnoActualizado) {
                return {
                    status: 404,
                    info: { message: "Turno no encontrado." },
                };
            }

            return {
                status: 200,
                details: turnoActualizado,
                info: { message: "Estado del turno actualizado." },
            };
        },
    });
}