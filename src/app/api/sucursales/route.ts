import { type NextRequest, NextResponse } from "next/server";
import { handleApiRequest } from "@/backend/handlers/request";
import { PropsResponse } from "@/shared/types/response";
import Sucursal from "@/backend/models/sucursal";

export async function GET(req: NextRequest): Promise<NextResponse> {
    return handleApiRequest({
        route: "/api/sucursales",
        method: "GET",
        requireAuth: true,
        processRequest: async (): Promise<PropsResponse> => {
            void req;

            const sucursales = await Sucursal.find({ activa: { $ne: false } })
                .sort({ nombre: 1 })
                .lean();

            return { status: 200, details: sucursales };
        },
    });
}