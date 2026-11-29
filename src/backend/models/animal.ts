import { Schema, model, models } from "mongoose";
import { PropsAnimal, PropsFoto } from "@/backend/types/global";

const schemaFoto = new Schema<PropsFoto>(
    {
        url: {
            type: String,
            required: [true, "URL de foto requerida"],
            trim: true,
        },
        publicId: {
            type: String,
            required: [true, "publicId de Cloudinary requerido"],
            trim: true,
        },
    },
    { _id: false }
);

const schemaAnimal = new Schema<PropsAnimal>(
    {
        nombre: {
            type: String,
            required: [true, "Nombre de mascota requerido"],
            trim: true,
        },
        tipoAnimal: {
            type: Schema.Types.ObjectId,
            ref: "TipoAnimal",
            required: [true, "Tipo de animal requerido"],
        },
        raza: {
            type: String,
            trim: true,
        },
        sexo: {
            type: String,
            enum: {
                values: ["macho", "hembra"],
                message: "Sexo no válido",
            },
            required: [true, "Sexo requerido"],
        },
        fechaNacimiento: {
            type: Date,
        },
        pesoKg: {
            type: Number,
            min: [0, "El peso no puede ser negativo"],
        },
        duenio: {
            type: Schema.Types.ObjectId,
            ref: "Usuario",
            required: [true, "Dueño requerido"],
        },
        foto: {
            type: schemaFoto,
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

export default models.Animal || model("Animal", schemaAnimal);