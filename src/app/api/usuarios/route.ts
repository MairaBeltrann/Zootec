import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { handleApiRequest } from "@/backend/handlers/request";
import { PropsResponse } from "@/shared/types/response";
import Usuario from "@/backend/models/usuario";
import { sincronizarRolEnClerk } from "@/backend/utils/clerk-rol";
import { RolUsuario } from "@/backend/types/global";

export async function GET(): Promise<NextResponse> {
    return handleApiRequest({
        route: "/api/usuarios",
        method: "GET",
        requireAuth: true,
        processRequest: async (ctx): Promise<PropsResponse> => {
            const solicitante = ctx?.usuario;
            if (!solicitante) {
                return { status: 401, info: { message: "No autenticado." } };
            }

            const filtro =
                solicitante.rol === "admin" ? {} : { _id: solicitante._id };

            const usuarios = await Usuario.find(filtro).sort({ createdAt: -1 }).lean();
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
            const { userId } = await auth();
            if (!userId) {
                return {
                    status: 401,
                    info: { message: "No autenticado." },
                };
            }

            const body = await req.json();
            const clerkId = userId;
            const email = String(body?.email ?? "").trim().toLowerCase();
            const nombre = String(body?.nombre ?? "").trim() || "Usuario";
            const apellido = String(body?.apellido ?? "").trim() || "Google";

            if (!email) {
                return {
                    status: 400,
                    info: { message: "El email es obligatorio." },
                };
            }

            const existente = await Usuario.findOne({
                $or: [{ clerkId }, { email }],
            });

            if (existente) {
                if (existente.activo === false) {
                    return {
                        status: 403,
                        info: { message: "Usuario inactivo." },
                    };
                }

                existente.clerkId = clerkId;
                existente.email = email;
                existente.nombre = nombre;
                existente.apellido = apellido;
                await existente.save();

                const rolActual = (existente.rol || "cliente") as RolUsuario;
                await sincronizarRolEnClerk(clerkId, rolActual);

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

            await sincronizarRolEnClerk(clerkId, "cliente");

            return {
                status: 201,
                details: nuevoUsuario.toObject(),
                info: { message: "Usuario creado correctamente." },
            };
        },
    });
}