import type { Metadata } from "next";
import MascotasCliente from "@/frontend/components/mascotas/mascotasCliente";

export async function generateMetadata(): Promise<Metadata> {
    const title = "Mascotas";
    const description =
        "Registrá y consultá mascotas, especie, raza, peso y servicios contratados en Zootec.";

    return {
        title,
        description,
        openGraph: {
            title: `${title} | Zootec`,
            description,
        },
    };
}

export default function MascotasPage() {
    return <MascotasCliente />;
}