import { Schema, model, models } from "mongoose";
import { PropsHorario, PropsMedicoServicio } from "@/backend/types/global";

const schemaHorario = new Schema<PropsHorario>(
    {
        diaSemana: {
            type: Number,
            required: [true, "Día de semana requerido"],
            min: [0, "Día inválido"],
            max: [6, "Día inválido"],
        },
        horaInicio: {
            type: String,
            required: [true, "Hora de inicio requerida"],
            match: [/^([01]\d|2[0-3]):([0-5]\d)$/, "Formato HH:mm inválido"],
        },
        horaFin: {
            type: String,
            required: [true, "Hora de fin requerida"],
            match: [/^([01]\d|2[0-3]):([0-5]\d)$/, "Formato HH:mm inválido"],
        },
    },
    { _id: false }
);

const schemaMedicoServicio = new Schema<PropsMedicoServicio>(
    {
        medico: {
            type: Schema.Types.ObjectId,
            ref: "Medico",
            required: [true, "Médico requerido"],
        },
        servicio: {
            type: Schema.Types.ObjectId,
            ref: "Servicio",
            required: [true, "Servicio requerido"],
        },
        horarios: {
            type: [schemaHorario],
            default: [],
        },
        activo: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
);

schemaMedicoServicio.index({ medico: 1, servicio: 1 }, { unique: true });

export default models.MedicoServicio ||
    model("MedicoServicio", schemaMedicoServicio);