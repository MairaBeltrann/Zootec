import { Schema, model, models } from "mongoose";
import { PropsHistoriaClinica } from "@/backend/types/global";

const schemaHistoriaClinica = new Schema<PropsHistoriaClinica>(
    {
        animal: {
            type: Schema.Types.ObjectId,
            ref: "Animal",
            required: [true, "Mascota requerida"],
            unique: true,
        },
        creadaPor: {
            type: Schema.Types.ObjectId,
            ref: "Medico",
            required: [true, "Médico creador requerido"],
        },
    },
    {
        timestamps: true,
    }
);

export default models.HistoriaClinica ||
    model("HistoriaClinica", schemaHistoriaClinica);