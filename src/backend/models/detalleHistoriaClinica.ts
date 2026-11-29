import { Schema, model, models } from "mongoose";
import { PropsDetalleHistoriaClinica } from "@/backend/types/global";

const schemaDetalleHistoriaClinica = new Schema<PropsDetalleHistoriaClinica>(
    {
        historiaClinica: {
            type: Schema.Types.ObjectId,
            ref: "HistoriaClinica",
            required: [true, "Historia clínica requerida"],
        },
        medico: {
            type: Schema.Types.ObjectId,
            ref: "Medico",
            required: [true, "Médico requerido"],
        },
        turno: {
            type: Schema.Types.ObjectId,
            ref: "Turno",
        },
        fechaRevision: {
            type: Date,
            required: [true, "Fecha de revisión requerida"],
            default: Date.now,
        },
        observacion: {
            type: String,
            required: [true, "Observación requerida"],
            trim: true,
        },
        tratamiento: {
            type: String,
            trim: true,
        },
    },
    {
        timestamps: true,
    }
);

export default models.DetalleHistoriaClinica ||
    model("DetalleHistoriaClinica", schemaDetalleHistoriaClinica);