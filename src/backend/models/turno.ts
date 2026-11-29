import { Schema, model, models } from "mongoose";
import { PropsTurno } from "@/backend/types/global";

const schemaTurno = new Schema<PropsTurno>(
    {
        animal: {
            type: Schema.Types.ObjectId,
            ref: "Animal",
            required: [true, "Mascota requerida"],
        },
        usuario: {
            type: Schema.Types.ObjectId,
            ref: "Usuario",
            required: [true, "Usuario requerido"],
        },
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
        sucursal: {
            type: Schema.Types.ObjectId,
            ref: "Sucursal",
            required: [true, "Sucursal requerida"],
        },
        fechaHora: {
            type: Date,
            required: [true, "Fecha y hora requeridas"],
        },
        duracionMin: {
            type: Number,
            required: [true, "Duración en minutos requerida"],
            min: [5, "Duración mínima de 5 minutos"],
        },
        estado: {
            type: String,
            enum: {
                values: [
                    "pendiente",
                    "confirmado",
                    "completado",
                    "cancelado",
                    "ausente",
                ],
                message: "Estado de turno no válido",
            },
            default: "pendiente",
            required: [true, "Estado requerido"],
        },
        notas: {
            type: String,
            trim: true,
        },
    },
    {
        timestamps: true,
    }
);

schemaTurno.index(
    { medico: 1, fechaHora: 1 },
    {
        unique: true,
        partialFilterExpression: {
            estado: { $in: ["pendiente", "confirmado"] },
        },
    }
);

export default models.Turno || model("Turno", schemaTurno);