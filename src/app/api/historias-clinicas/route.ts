import { type NextRequest, NextResponse } from "next/server";
import { handleApiRequest } from "@/backend/handlers/request";
import { PropsResponse } from "@/shared/types/response";
import HistoriaClinica from "@/backend/models/historiaClinica";
import DetalleHistoriaClinica from "@/backend/models/detalleHistoriaClinica";
import Animal from "@/backend/models/animal";

export async function GET(req: NextRequest): Promise<NextResponse> {
    return handleApiRequest({
        route: "/api/historias-clinicas",
        method: "GET",
        requireAuth: true,
        processRequest: async (ctx): Promise<PropsResponse> => {
            const usuario = ctx?.usuario;
            if (!usuario) {
                return { status: 401, info: { message: "No autenticado." } };
            }

            const animalId = req.nextUrl.searchParams.get("animal");
            if (!animalId) {
                return {
                    status: 400,
                    info: { message: "Parámetro animal requerido" },
                };
            }

            const animalDoc = await Animal.findById(animalId).lean();
            if (!animalDoc) {
                return {
                    status: 404,
                    info: { message: "Mascota no encontrada" },
                };
            }

            if (
                usuario.rol === "cliente" &&
                String(animalDoc.duenio) !== String(usuario._id)
            ) {
                return {
                    status: 403,
                    info: { message: "No tenés permiso para ver esta historia clínica." },
                };
            }

            const historia = await HistoriaClinica.findOne({ animal: animalId })
                .populate("animal", "nombre sexo raza pesoKg")
                .lean();

            if (!historia) {
                return {
                    status: 404,
                    info: { message: "Historia clínica no encontrada" },
                };
            }

            const detalles = await DetalleHistoriaClinica.find({
                historiaClinica: historia._id,
            })
                .sort({ fechaRevision: -1 })
                .lean();

            return {
                status: 200,
                details: { historia, detalles },
            };
        },
    });
}

export async function POST(req: NextRequest): Promise<NextResponse> {
    return handleApiRequest({
        route: "/api/historias-clinicas",
        method: "POST",
        requireAuth: true,
        allowedRoles: ["medico", "admin"],
        processRequest: async (ctx): Promise<PropsResponse> => {
            const usuario = ctx?.usuario;
            if (!usuario) {
                return { status: 401, info: { message: "No autenticado." } };
            }

            const body = await req.json();
            const { animal, turno, fechaRevision, observacion, tratamiento } = body;

            if (!animal) {
                return {
                    status: 400,
                    info: { message: "El campo animal es obligatorio." },
                };
            }

            const animalDoc = await Animal.findById(animal).lean();
            if (!animalDoc) {
                return {
                    status: 404,
                    info: { message: "Mascota no encontrada." },
                };
            }

            let historia = await HistoriaClinica.findOne({ animal });
            if (!historia) {
                historia = await HistoriaClinica.create({
                    animal,
                    creadaPor: usuario._id,
                });
            }

            let detalle = null;
            if (observacion) {
                detalle = await DetalleHistoriaClinica.create({
                    historiaClinica: historia._id,
                    medico: usuario._id,
                    turno,
                    fechaRevision: fechaRevision ? new Date(fechaRevision) : new Date(),
                    observacion,
                    tratamiento,
                });
            }

            return {
                status: 201,
                details: { historia, detalle },
                info: { message: "Registro clínico guardado" },
            };
        },
    });
}