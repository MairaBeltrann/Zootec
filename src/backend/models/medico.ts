import { Schema, model, models } from "mongoose";
import { PropsMedico } from "@/backend/types/global";

const schemaMedico = new Schema<PropsMedico>(
    {
        usuario: {
            type: Schema.Types.ObjectId,
            ref: "Usuario",
            required: [true, "Usuario requerido"],
            unique: true,
        },
        matricula: {
            type: String,
            required: [true, "Matrícula requerida"],
            unique: true,
            trim: true,
        },
        tipoProfesion: {
            type: Schema.Types.ObjectId,
            ref: "TipoProfesion",
            required: [true, "Tipo de profesión requerido"],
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

export default models.Medico || model("Medico", schemaMedico);