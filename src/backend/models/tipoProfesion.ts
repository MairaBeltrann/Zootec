import { Schema, model, models } from "mongoose";
import { PropsTipoProfesion } from "@/backend/types/global";

const schemaTipoProfesion = new Schema<PropsTipoProfesion>(
    {
        nombre: {
            type: String,
            required: [true, "Nombre de profesión requerido"],
            unique: true,
            trim: true,
        },
        descripcion: {
            type: String,
            trim: true,
        },
    },
    {
        timestamps: true,
    }
);

export default models.TipoProfesion ||
    model("TipoProfesion", schemaTipoProfesion);