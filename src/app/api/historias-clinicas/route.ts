import { type NextRequest, NextResponse } from "next/server";
import { handleApiRequest } from "@/backend/handlers/request";
import { PropsResponse } from "@/shared/types/response";
import HistoriaClinica from "@/backend/models/historiaClinica";
import DetalleHistoriaClinica from "@/backend/models/detalleHistoriaClinica";

export async function GET(req: NextRequest): Promise<NextResponse> {
    return handleApiRequest({
        route: "/api/historias-clinicas",
        method: "GET",
        processRequest: async (): Promise<PropsResponse> => {
            const animalId = req.nextUrl.searchParams.get("animal");
            if (!animalId) {
                return {
                    status: 400,
                    info: { message: "Parámetro animal requerido" },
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
        processRequest: async (): Promise<PropsResponse> => {
            const body = await req.json();
            const { animal, creadaPor, medico, turno, fechaRevision, observacion, tratamiento } =
                body;

            let historia = await HistoriaClinica.findOne({ animal });
            if (!historia) {
                historia = await HistoriaClinica.create({ animal, creadaPor });
            }

            let detalle = null;
            if (observacion) {
                detalle = await DetalleHistoriaClinica.create({
                    historiaClinica: historia._id,
                    medico: medico ?? creadaPor,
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