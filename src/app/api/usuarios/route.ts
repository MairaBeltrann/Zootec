import { type NextRequest, NextResponse } from "next/server";
import { handleApiRequest } from "@/backend/handlers/request";
import { PropsResponse } from "@/shared/types/response";
import Usuario from "@/backend/models/usuario";

export async function GET(): Promise<NextResponse> {
    return handleApiRequest({
        route: "/api/usuarios",
        method: "GET",
        processRequest: async (): Promise<PropsResponse> => {
            const usuarios = await Usuario.find().sort({ createdAt: -1 }).lean();
            return {
                status: 200,
                details: usuarios,
                info: { message: "Usuarios obtenidos correctamente." },
            };
        },
    });
}

export async function POST(req: NextRequest): Promise<NextResponse> {
    return handleApiRequest({
        route: "/api/usuarios",
        method: "POST",
        processRequest: async (): Promise<PropsResponse> => {
            const body = await req.json();
            const clerkId = String(body?.clerkId ?? "").trim();
            const email = String(body?.email ?? "").trim().toLowerCase();
            const nombre = String(body?.nombre ?? "").trim() || "Usuario";
            const apellido = String(body?.apellido ?? "").trim() || "Google";

            if (!clerkId || !email) {
                return {
                    status: 400,
                    info: { message: "clerkId y email son obligatorios." },
                };
            }

            const existente = await Usuario.findOne({
                $or: [{ clerkId }, { email }],
            });

            if (existente) {
                existente.clerkId = clerkId;
                existente.email = email;
                existente.nombre = nombre;
                existente.apellido = apellido;
                await existente.save();

                return {
                    status: 200,
                    details: existente.toObject(),
                    info: { message: "Usuario sincronizado correctamente." },
                };
            }

            const nuevoUsuario = await Usuario.create({
                clerkId,
                email,
                nombre,
                apellido,
                rol: "cliente",
                activo: true,
            });

            return {
                status: 201,
                details: nuevoUsuario.toObject(),
                info: { message: "Usuario creado correctamente." },
            };
        },
    });
}