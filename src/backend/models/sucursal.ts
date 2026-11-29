import { Schema, model, models } from "mongoose";
import { PropsDireccion, PropsSucursal } from "@/backend/types/global";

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

const schemaSucursal = new Schema<PropsSucursal>(
  {
    nombre: {
      type: String,
      required: [true, "Nombre de sucursal requerido"],
      unique: true,
      trim: true,
    },
    telefono: {
      type: String,
      trim: true,
    },
    direccion: {
      type: schemaDireccion,
      required: [true, "Dirección requerida"],
    },
    activa: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

export default models.Sucursal || model("Sucursal", schemaSucursal);