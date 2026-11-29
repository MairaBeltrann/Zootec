import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { handleApiRequest } from "@/backend/handlers/request";
import { PropsResponse } from "@/shared/types/response";
import Usuario from "@/backend/models/usuario";
import Medico from "@/backend/models/medico";
import MedicoServicio from "@/backend/models/medicoServicio";
import TipoProfesion from "@/backend/models/tipoProfesion";
import Servicio from "@/backend/models/servicio";

interface HorarioInput {
    diaSemana: number;
    horaInicio: string;
    horaFin: string;
}

interface ServicioAsignadoInput {
    servicioId: string;
    horarios: HorarioInput[];
}

export async function GET(req: NextRequest): Promise<NextResponse> {
    return handleApiRequest({
        route: "/api/mi-medico",
        method: "GET",
        requireAuth: true,
        allowedRoles: ["medico", "admin"],
        processRequest: async (): Promise<PropsResponse> => {
            void req;

            const { userId } = await auth();
            if (!userId) {
                return { status: 401, info: { message: "No autenticado." } };
            }

            const usuarioDb = await Usuario.findOne({ clerkId: userId }).lean();
            if (!usuarioDb) {
                return { status: 404, info: { message: "Usuario no encontrado." } };
            }

            const [profesiones, servicios, medico] = await Promise.all([
                TipoProfesion.find({}).sort({ nombre: 1 }).lean(),
                Servicio.find({ activo: true }).sort({ nombre: 1 }).lean(),
                Medico.findOne({ usuario: usuarioDb._id })
                    .populate("tipoProfesion", "nombre")
                    .lean(),
            ]);

            const medicoServicios = medico
                ? await MedicoServicio.find({ medico: medico._id, activo: true })
                      .populate("servicio", "nombre duracionMin")
                      .lean()
                : [];

            return {
                status: 200,
                details: {
                    medico,
                    medicoServicios,
                    profesiones,
                    servicios,
                },
            };
        },
    });
}

export async function POST(req: NextRequest): Promise<NextResponse> {
    return handleApiRequest({
        route: "/api/mi-medico",
        method: "POST",
        requireAuth: true,
        allowedRoles: ["medico", "admin"],
        processRequest: async (): Promise<PropsResponse> => {
            const { userId } = await auth();
            if (!userId) {
                return { status: 401, info: { message: "No autenticado." } };
            }

            const usuarioDb = await Usuario.findOne({ clerkId: userId }).lean();
            if (!usuarioDb) {
                return { status: 404, info: { message: "Usuario no encontrado." } };
            }

            const body = await req.json();
            const matricula = String(body?.matricula ?? "").trim();
            const tipoProfesionId = String(body?.tipoProfesionId ?? "").trim();
            const serviciosAsignados = Array.isArray(body?.serviciosAsignados)
                ? (body.serviciosAsignados as ServicioAsignadoInput[])
                : [];

            if (!matricula || !tipoProfesionId) {
                return {
                    status: 400,
                    info: { message: "Completá tu matrícula y tu profesión." },
                };
            }

            const medico = await Medico.findOneAndUpdate(
                { usuario: usuarioDb._id },
                {
                    usuario: usuarioDb._id,
                    matricula,
                    tipoProfesion: tipoProfesionId,
                    activo: true,
                },
                { upsert: true, new: true, setDefaultsOnInsert: true }
            );

            const idsActivos: string[] = [];

            for (const item of serviciosAsignados) {
                if (!item?.servicioId) continue;
                idsActivos.push(item.servicioId);

                const horariosValidos = Array.isArray(item.horarios)
                    ? item.horarios.filter(
                          (h) =>
                              typeof h.diaSemana === "number" &&
                              h.diaSemana >= 1 &&
                              h.diaSemana <= 6 &&
                              /^([01]\d|2[0-3]):([0-5]\d)$/.test(h.horaInicio) &&
                              /^([01]\d|2[0-3]):([0-5]\d)$/.test(h.horaFin)
                      )
                    : [];

                await MedicoServicio.findOneAndUpdate(
                    { medico: medico._id, servicio: item.servicioId },
                    {
                        medico: medico._id,
                        servicio: item.servicioId,
                        horarios: horariosValidos,
                        activo: true,
                    },
                    { upsert: true, new: true, setDefaultsOnInsert: true }
                );
            }

            await MedicoServicio.updateMany(
                {
                    medico: medico._id,
                    ...(idsActivos.length > 0 ? { servicio: { $nin: idsActivos } } : {}),
                },
                { activo: false }
            );

            return {
                status: 200,
                details: { medicoId: medico._id },
                info: { message: "Datos profesionales y horarios guardados." },
            };
        },
    });
}