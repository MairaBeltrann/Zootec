import Sucursal from "@/backend/models/sucursal";

export const SUCURSALES_INICIALES = [
    {
        nombre: "Sucursal Central",
        telefono: "03865-421890",
        direccion: {
            calle: "Av. Principal",
            numero: "123",
            ciudad: "Concepción",
            provincia: "Tucumán",
        },
        activa: true,
    },
    {
        nombre: "Sucursal Sur",
        telefono: "03865-487312",
        direccion: {
            calle: "San Martín",
            numero: "845",
            ciudad: "Concepción",
            provincia: "Tucumán",
        },
        activa: true,
    },
];

export async function runSeedSucursal(): Promise<void> {
    for (const sucursal of SUCURSALES_INICIALES) {
        await Sucursal.updateOne(
            { nombre: sucursal.nombre },
            {
                $setOnInsert: {
                    nombre: sucursal.nombre,
                    telefono: sucursal.telefono,
                    direccion: sucursal.direccion,
                    activa: sucursal.activa,
                },
            },
            { upsert: true }
        );
    }
}