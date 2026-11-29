import TipoProfesion from "@/backend/models/tipoProfesion";

const PROFESIONES_INICIALES = [
    {
        nombre: "Veterinario",
        descripcion: "Atención clínica, preventiva y quirúrgica en veterinaria.",
    },
];

export async function runSeedTipoProfesion(): Promise<void> {
    for (const prof of PROFESIONES_INICIALES) {
        await TipoProfesion.updateOne(
            { nombre: prof.nombre },
            {
                $setOnInsert: {
                    nombre: prof.nombre,
                    descripcion: prof.descripcion,
                },
            },
            { upsert: true }
        );
    }
}