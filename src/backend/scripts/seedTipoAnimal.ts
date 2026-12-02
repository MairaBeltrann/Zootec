import { conectDatabase } from "@/backend/utils/db";
import TipoAnimal from "@/backend/models/tipoAnimal";

export const INITIAL_TIPO_ANIMAL = [
    { especie: "perro", activo: true },
    { especie: "gato", activo: true },
    { especie: "conejo", activo: true },
    { especie: "hámster", activo: true },
    { especie: "ave", activo: true },
    { especie: "tortuga", activo: true },
    { especie: "reptil", activo: true }
];

export async function runSeedTipoAnimal() {
    try {
        const connection = await conectDatabase();
        if (!connection.conn) {
            console.error("❌ No se pudo conectar a la BD para el seed de TipoAnimal.");
            return;
        }

        const count = await TipoAnimal.estimatedDocumentCount();
        if (count >= INITIAL_TIPO_ANIMAL.length) return;

        console.log("🌱 Iniciando seed de TipoAnimal...");
        const bulkOperations = INITIAL_TIPO_ANIMAL.map((item) => ({
            updateOne: {
                filter: { especie: item.especie.toLowerCase() },
                update: {
                    $setOnInsert: {
                        especie: item.especie.toLowerCase(),
                        activo: item.activo,
                    },
                },
                upsert: true,
            },
        }));

        await TipoAnimal.bulkWrite(bulkOperations);
        console.log("✅ Seed de TipoAnimal completado con éxito.");
    } catch (error) {
        console.error("🛑 Error ejecutando seed de TipoAnimal:", error);
    }
}