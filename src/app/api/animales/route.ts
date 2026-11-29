import { type NextRequest, NextResponse } from "next/server";
import { handleApiRequest } from "@/backend/handlers/request";
import { PropsResponse } from "@/shared/types/response";
import Animal from "@/backend/models/animal";

export async function GET(req: NextRequest): Promise<NextResponse> {
    return handleApiRequest({
        route: "/api/animales",
        method: "GET",
        requireAuth: true,
        processRequest: async (ctx): Promise<PropsResponse> => {
            const usuario = ctx?.usuario;
            if (!usuario) {
                return { status: 401, info: { message: "No autenticado." } };
            }

            const duenioParam = req.nextUrl.searchParams.get("duenio");
            const filtro: Record<string, unknown> = { activo: true };

            if (usuario.rol === "cliente") {
                filtro.duenio = usuario._id;
            } else if (duenioParam) {
                filtro.duenio = duenioParam;
            }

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
        requireAuth: true,
        processRequest: async (ctx): Promise<PropsResponse> => {
            const usuario = ctx?.usuario;
            if (!usuario) {
                return { status: 401, info: { message: "No autenticado." } };
            }

            const body = await req.json();
            const duenioAsignado =
                usuario.rol === "cliente"
                    ? usuario._id
                    : body?.duenio || usuario._id;

            const animal = await Animal.create({
                ...body,
                duenio: duenioAsignado,
            });

            return {
                status: 201,
                details: animal,
                info: { message: "Mascota registrada" },
            };
        },
    });
}