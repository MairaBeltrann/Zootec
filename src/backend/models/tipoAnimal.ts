import { Schema, model, models } from "mongoose";
import { PropsTipoAnimal } from "@/backend/types/global";

const schemaTipoAnimal = new Schema<PropsTipoAnimal>(
  {
    especie: {
      type: String,
      required: [true, "Especie requerida"],
      unique: true,
      lowercase: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

export default models.TipoAnimal || model("TipoAnimal", schemaTipoAnimal);