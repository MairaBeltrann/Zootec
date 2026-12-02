import TipoProfesion from "@/backend/models/tipoProfesion";

export const PROFESIONES_INICIALES = [
    {
        nombre: "Veterinario",
        descripcion: "Atención clínica, preventiva, quirúrgica y visitas a domicilio.",
    },
    {
        nombre: "Peluquero canino y felino",
        descripcion: "Baño, corte sanitario, cepillado y estética de mascotas.",
    },
    {
        nombre: "Auxiliar veterinario",
        descripcion: "Asistencia en consultorio, recepción y soporte clínico.",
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