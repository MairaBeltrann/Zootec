import { Schema, model, models } from "mongoose";
import { PropsServicio } from "@/backend/types/global";

const schemaServicio = new Schema<PropsServicio>(
    {
        nombre: {
            type: String,
            required: [true, "Nombre de servicio requerido"],
            unique: true,
            trim: true,
        },
        descripcion: {
            type: String,
            trim: true,
        },
        precio: {
            type: Number,
            required: [true, "Precio requerido"],
            min: [0, "El precio no puede ser negativo"],
        },
        porcentajeReserva: {
            type: Number,
            required: [true, "Porcentaje de reserva requerido"],
            default: 10,
            min: [0, "Mínimo 0%"],
            max: [100, "Máximo 100%"],
        },
        duracionMin: {
            type: Number,
            required: [true, "Duración en minutos requerida"],
            min: [5, "Duración mínima de 5 minutos"],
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

export default models.Servicio || model("Servicio", schemaServicio);