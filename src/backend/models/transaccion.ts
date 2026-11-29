import { Schema, model, models } from "mongoose";
import { PropsTransaccion } from "@/backend/types/global";

const schemaTransaccion = new Schema<PropsTransaccion>(
    {
        turno: {
            type: Schema.Types.ObjectId,
            ref: "Turno",
            required: [true, "Turno requerido"],
        },
        usuario: {
            type: Schema.Types.ObjectId,
            ref: "Usuario",
            required: [true, "Usuario requerido"],
        },
        monto: {
            type: Number,
            required: [true, "Monto requerido"],
            min: [0, "El monto no puede ser negativo"],
        },
        moneda: {
            type: String,
            required: [true, "Moneda requerida"],
            default: "ARS",
            uppercase: true,
            trim: true,
        },
        concepto: {
            type: String,
            enum: {
                values: ["reserva", "saldo", "total"],
                message: "Concepto no válido",
            },
            required: [true, "Concepto requerido"],
        },
        tipoPago: {
            type: String,
            trim: true,
        },
        estado: {
            type: String,
            enum: {
                values: ["pendiente", "aprobado", "rechazado", "reembolsado"],
                message: "Estado de transacción no válido",
            },
            default: "pendiente",
            required: [true, "Estado requerido"],
        },
        fechaPago: {
            type: Date,
        },
        referenciaExterna: {
            type: String,
            trim: true,
        },
    },
    {
        timestamps: true,
    }
);

export default models.Transaccion || model("Transaccion", schemaTransaccion);