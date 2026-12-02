import Servicio from "@/backend/models/servicio";

interface ServicioSeed {
    nombre: string;
    descripcion: string;
    precio: number;
    porcentajeReserva: number;
    duracionMin: number;
    activo: boolean;
}

const SERVICIOS_INICIALES: ServicioSeed[] = [
    {
        nombre: "Peluquería y Baño",
        descripcion: "Higiene, corte y estética integral para mascotas en días hábiles.",
        precio: 15000,
        porcentajeReserva: 10,
        duracionMin: 45,
        activo: true,
    },
    {
        nombre: "Vacunación",
        descripcion: "Aplicación de dosis obligatorias y control del esquema sanitario.",
        precio: 12000,
        porcentajeReserva: 10,
        duracionMin: 20,
        activo: true,
    },
    {
        nombre: "Cirugías",
        descripcion: "Programación quirúrgica, control preoperatorio e historia clínica.",
        precio: 60000,
        porcentajeReserva: 10,
        duracionMin: 90,
        activo: true,
    },
    {
        nombre: "Visitas a domicilio",
        descripcion: "Atención clínica y controles generales de mascotas en el domicilio del tutor.",
        precio: 25000,
        porcentajeReserva: 10,
        duracionMin: 40,
        activo: true,
    },
];

export async function runSeedServicio(): Promise<void> {
    for (const servicio of SERVICIOS_INICIALES) {
        await Servicio.updateOne(
            { nombre: servicio.nombre },
            {
                $setOnInsert: {
                    nombre: servicio.nombre,
                    descripcion: servicio.descripcion,
                    precio: servicio.precio,
                    porcentajeReserva: servicio.porcentajeReserva,
                    duracionMin: servicio.duracionMin,
                    activo: servicio.activo,
                },
            },
            { upsert: true }
        );
    }
}