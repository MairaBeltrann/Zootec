import { type NextRequest, NextResponse } from "next/server";
import { handleApiRequest } from "@/backend/handlers/request";
import { PropsResponse } from "@/shared/types/response";
import "@/backend/models/animal";
import "@/backend/models/usuario";
import "@/backend/models/sucursal";
import Turno from "@/backend/models/turno";
import Servicio from "@/backend/models/servicio";
import Transaccion from "@/backend/models/transaccion";

export async function GET(req: NextRequest): Promise<NextResponse> {
    return handleApiRequest({
        route: "/api/turnos",
        method: "GET",
        requireAuth: true,
        processRequest: async (ctx): Promise<PropsResponse> => {
            const usuario = ctx?.usuario;
            if (!usuario) {
                return { status: 401, info: { message: "No autenticado." } };
            }

            const fecha = req.nextUrl.searchParams.get("fecha");
            const medico = req.nextUrl.searchParams.get("medico");
            const usuarioParam = req.nextUrl.searchParams.get("usuario");

            const filtro: Record<string, unknown> = {};

            if (usuario.rol === "cliente") {
                filtro.usuario = usuario._id;
            } else {
                if (medico) filtro.medico = medico;
                if (usuarioParam) filtro.usuario = usuarioParam;
            }

            if (fecha) {
                const inicio = new Date(`${fecha}T00:00:00.000Z`);
                const fin = new Date(`${fecha}T23:59:59.999Z`);
                if (!Number.isNaN(inicio.getTime())) {
                    filtro.fechaHora = { $gte: inicio, $lte: fin };
                }
            }

            const turnos = await Turno.find(filtro)
                .populate("animal", "nombre raza")
                .populate("usuario", "nombre apellido telefono")
                .populate("servicio", "nombre precio porcentajeReserva duracionMin")
                .populate("sucursal", "nombre")
                .sort({ fechaHora: 1 })
                .lean();

            return { status: 200, details: turnos };
        },
    });
}

export async function POST(req: NextRequest): Promise<NextResponse> {
    return handleApiRequest({
        route: "/api/turnos",
        method: "POST",
        requireAuth: true,
        processRequest: async (ctx): Promise<PropsResponse> => {
            const usuario = ctx?.usuario;
            if (!usuario) {
                return { status: 401, info: { message: "No autenticado." } };
            }

            const body = await req.json();
            const fechaTurno = new Date(body.fechaHora);

            if (Number.isNaN(fechaTurno.getTime())) {
                return { status: 400, info: { message: "Fecha y hora inválidas" } };
            }

            // Bloqueo básico de domingos (0)
            if (fechaTurno.getUTCDay() === 0) {
                return {
                    status: 400,
                    info: { message: "No se atienden turnos los domingos" },
                };
            }

            const servicio = await Servicio.findById(body.servicio).lean();
            if (!servicio) {
                return { status: 404, info: { message: "Servicio no encontrado" } };
            }

            const usuarioTurno =
                usuario.rol === "cliente" ? usuario._id : body.usuario || usuario._id;

            const turno = await Turno.create({
                ...body,
                usuario: usuarioTurno,
                fechaHora: fechaTurno,
                duracionMin: body.duracionMin ?? servicio.duracionMin,
                estado: "pendiente",
            });

            const montoSena = Number(
                ((servicio.precio * servicio.porcentajeReserva) / 100).toFixed(2)
            );

            const transaccion = await Transaccion.create({
                turno: turno._id,
                usuario: turno.usuario,
                monto: montoSena,
                moneda: "ARS",
                concepto: "reserva",
                estado: "pendiente",
            });

            return {
                status: 201,
                details: { turno, transaccion, montoSena },
                info: { message: "Turno reservado; seña del 10% generada" },
            };
        },
    });
}