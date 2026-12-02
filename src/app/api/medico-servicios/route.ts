import { type NextRequest, NextResponse } from "next/server";
import { handleApiRequest } from "@/backend/handlers/request";
import { PropsResponse } from "@/shared/types/response";
import "@/backend/models/medico";
import "@/backend/models/usuario";
import "@/backend/models/tipoProfesion";
import "@/backend/models/servicio";
import MedicoServicio from "@/backend/models/medicoServicio";

export async function GET(req: NextRequest): Promise<NextResponse> {
    return handleApiRequest({
        route: "/api/medico-servicios",
        method: "GET",
        requireAuth: true,
        processRequest: async (): Promise<PropsResponse> => {
            const servicioId = req.nextUrl.searchParams.get("servicio");
            const medicoId = req.nextUrl.searchParams.get("medico");

            const filtro: Record<string, unknown> = { activo: true };
            if (servicioId) filtro.servicio = servicioId;
            if (medicoId) filtro.medico = medicoId;

            const registros = await MedicoServicio.find(filtro)
                .populate({
                    path: "medico",
                    populate: [
                        { path: "usuario", select: "nombre apellido" },
                        { path: "tipoProfesion", select: "nombre" },
                    ],
                })
                .populate("servicio", "nombre duracionMin")
                .lean();

            return { status: 200, details: registros };
        },
    });
}