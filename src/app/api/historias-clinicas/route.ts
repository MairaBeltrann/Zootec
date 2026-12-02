import { type NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { handleApiRequest } from "@/backend/handlers/request";
import { PropsResponse } from "@/shared/types/response";
import HistoriaClinica from "@/backend/models/historiaClinica";
import DetalleHistoriaClinica from "@/backend/models/detalleHistoriaClinica";
import Animal from "@/backend/models/animal";

function escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function buscarMascotaPorIdONombre(valor: string, duenioId?: string) {
    const limpio = valor.trim();
    if (!limpio) return null;

    const filtroBase: Record<string, unknown> = duenioId ? { duenio: duenioId } : {};

    if (Types.ObjectId.isValid(limpio)) {
        const porId = await Animal.findOne({ _id: limpio, ...filtroBase }).lean();
        if (porId) return porId;
    }

    const exacta = await Animal.findOne({
        ...filtroBase,
        nombre: { $regex: new RegExp(`^${escapeRegex(limpio)}$`, "i") },
    }).lean();
    if (exacta) return exacta;

    return Animal.findOne({
        ...filtroBase,
        nombre: { $regex: new RegExp(escapeRegex(limpio), "i") },
    }).lean();
}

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

            const esCliente = usuario.rol === "cliente";
            const animalParam = req.nextUrl.searchParams.get("animal")?.trim() ?? "";

            // Si es cliente y no especifica un animal, devolver directamente todas sus historias clínicas
            if (esCliente && !animalParam) {
                const misMascotas = await Animal.find({ duenio: usuario._id })
                    .select("nombre sexo raza pesoKg especie")
                    .lean();

                if (misMascotas.length === 0) {
                    return {
                        status: 200,
                        details: {
                            historiasPorMascota: [],
                            historia: null,
                            detalles: [],
                        },
                    };
                }

                const idsMascotas = misMascotas.map((m) => m._id);
                const historias = await HistoriaClinica.find({
                    animal: { $in: idsMascotas },
                }).lean();

                const idsHistorias = historias.map((h) => h._id);
                const todosDetalles =
                    idsHistorias.length > 0
                        ? await DetalleHistoriaClinica.find({
                              historiaClinica: { $in: idsHistorias },
                          })
                              .sort({ fechaRevision: -1 })
                              .lean()
                        : [];

                const historiaPorAnimalId = new Map<string, (typeof historias)[number]>();
                for (const h of historias) {
                    historiaPorAnimalId.set(String(h.animal), h);
                }

                const detallesPorHistoriaId = new Map<
                    string,
                    (typeof todosDetalles)[number][]
                >();
                for (const d of todosDetalles) {
                    const key = String(d.historiaClinica);
                    const lista = detallesPorHistoriaId.get(key) ?? [];
                    lista.push(d);
                    detallesPorHistoriaId.set(key, lista);
                }

                const historiasPorMascota = misMascotas.map((mascota) => {
                    const historia = historiaPorAnimalId.get(String(mascota._id)) ?? null;
                    const detalles = historia
                        ? detallesPorHistoriaId.get(String(historia._id)) ?? []
                        : [];
                    return {
                        animal: mascota,
                        historia,
                        detalles,
                    };
                });

                const detallesPlanos = historiasPorMascota.flatMap((item) =>
                    item.detalles.map((d) => ({
                        ...d,
                        animalNombre: item.animal.nombre,
                    }))
                );

                return {
                    status: 200,
                    details: {
                        historiasPorMascota,
                        detalles: detallesPlanos,
                    },
                };
            }

            if (!animalParam) {
                return {
                    status: 400,
                    info: { message: "Parámetro animal requerido" },
                };
            }

            const animalDoc = await buscarMascotaPorIdONombre(
                animalParam,
                esCliente ? String(usuario._id) : undefined
            );

            if (!animalDoc) {
                if (esCliente) {
                    const existeEnOtroDuenio = await buscarMascotaPorIdONombre(animalParam);
                    if (existeEnOtroDuenio) {
                        return {
                            status: 403,
                            info: {
                                message: "No tenés permiso para ver esta historia clínica.",
                            },
                        };
                    }
                }
                return {
                    status: 404,
                    info: { message: "Mascota no encontrada" },
                };
            }

            if (esCliente && String(animalDoc.duenio) !== String(usuario._id)) {
                return {
                    status: 403,
                    info: { message: "No tenés permiso para ver esta historia clínica." },
                };
            }

            const historia = await HistoriaClinica.findOne({ animal: animalDoc._id })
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
            const animal = String(body?.animal ?? "").trim();
            const { turno, fechaRevision, observacion, tratamiento } = body;

            if (!animal) {
                return {
                    status: 400,
                    info: { message: "El campo animal es obligatorio." },
                };
            }

            const animalDoc = await buscarMascotaPorIdONombre(animal);
            if (!animalDoc) {
                return {
                    status: 404,
                    info: { message: "Mascota no encontrada." },
                };
            }

            let historia = await HistoriaClinica.findOne({ animal: animalDoc._id });
            if (!historia) {
                historia = await HistoriaClinica.create({
                    animal: animalDoc._id,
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