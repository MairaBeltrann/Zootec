import { type NextRequest, NextResponse } from "next/server";
import { handleApiRequest } from "@/backend/handlers/request";
import { PropsResponse } from "@/shared/types/response";
import Servicio from "@/backend/models/servicio";

export async function GET(req: NextRequest): Promise<NextResponse> {
    return handleApiRequest({
        route: "/api/servicios",
        method: "GET",
        processRequest: async (): Promise<PropsResponse> => {
            const soloActivos = req.nextUrl.searchParams.get("activos") !== "false";
            const filtro = soloActivos ? { activo: true } : {};

            const servicios = await Servicio.find(filtro).lean();
            return { status: 200, details: servicios };
        },
    });
}

export async function POST(req: NextRequest): Promise<NextResponse> {
    return handleApiRequest({
        route: "/api/servicios",
        method: "POST",
        requireAuth: true,
        allowedRoles: ["admin"],
        processRequest: async (): Promise<PropsResponse> => {
            const body = await req.json();
            const servicio = await Servicio.create(body);
            return {
                status: 201,
                details: servicio,
                info: { message: "Servicio creado" },
            };
        },
    });
}