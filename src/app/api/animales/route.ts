import { type NextRequest, NextResponse } from "next/server";
import { handleApiRequest } from "@/backend/handlers/request";
import { PropsResponse } from "@/shared/types/response";
import Animal from "@/backend/models/animal";

export async function GET(req: NextRequest): Promise<NextResponse> {
    return handleApiRequest({
        route: "/api/animales",
        method: "GET",
        processRequest: async (): Promise<PropsResponse> => {
            const duenio = req.nextUrl.searchParams.get("duenio");
            const filtro: Record<string, unknown> = { activo: true };
            if (duenio) filtro.duenio = duenio;

            const animales = await Animal.find(filtro)
                .populate("tipoAnimal")
                .populate("duenio", "nombre apellido email")
                .lean();

            return { status: 200, details: animales };
        },
    });
}

export async function POST(req: NextRequest): Promise<NextResponse> {
    return handleApiRequest({
        route: "/api/animales",
        method: "POST",
        processRequest: async (): Promise<PropsResponse> => {
            const body = await req.json();
            const animal = await Animal.create(body);
            return {
                status: 201,
                details: animal,
                info: { message: "Mascota registrada" },
            };
        },
    });
}