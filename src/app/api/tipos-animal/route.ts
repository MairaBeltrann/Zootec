import { type NextRequest, NextResponse } from "next/server";
import { handleApiRequest } from "@/backend/handlers/request";
import { PropsResponse } from "@/shared/types/response";

import TipoAnimal from "@/backend/models/tipoAnimal";

export async function GET(req: NextRequest): Promise<NextResponse> {
    return handleApiRequest({
        route: "/api/tipos-animal",
        method: "GET",
        requireAuth: true,
        processRequest: async (): Promise<PropsResponse> => {
            const _ = req.nextUrl.searchParams;

            const tipos = await TipoAnimal.find({})
                .sort({ especie: 1 })
                .lean();

            return { status: 200, details: tipos };
        },
    });
}