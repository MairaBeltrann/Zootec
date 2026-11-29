import { Schema, model, models } from "mongoose";
import { PropsDireccion, PropsUsuario } from "@/backend/types/global";

const schemaDireccion = new Schema<PropsDireccion>(
    {
        calle: {
            type: String,
            required: [true, "Calle requerida"],
            trim: true,
        },
        numero: {
            type: String,
            trim: true,
        },
        ciudad: {
            type: String,
            required: [true, "Ciudad requerida"],
            trim: true,
        },
        provincia: {
            type: String,
            trim: true,
        },
        codigoPostal: {
            type: String,
            trim: true,
        },
        referencia: {
            type: String,
            trim: true,
        },
    },
    { _id: false }
);

const schemaUsuario = new Schema<PropsUsuario>(
    {
        clerkId: {
            type: String,
            required: [true, "clerkId requerido"],
            unique: true,
            trim: true,
        },
        nombre: {
            type: String,
            required: [true, "Nombre requerido"],
            trim: true,
        },
        apellido: {
            type: String,
            required: [true, "Apellido requerido"],
            trim: true,
        },
        email: {
            type: String,
            required: [true, "Email requerido"],
            unique: true,
            lowercase: true,
            trim: true,
        },
        telefono: {
            type: String,
            trim: true,
        },
        rol: {
            type: String,
            enum: {
                values: ["cliente", "medico", "admin"],
                message: "Rol no válido",
            },
            default: "cliente",
            required: [true, "Rol requerido"],
        },
        direccion: {
            type: schemaDireccion,
        },
        sucursal: {
            type: Schema.Types.ObjectId,
            ref: "Sucursal",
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

export default models.Usuario || model("Usuario", schemaUsuario);