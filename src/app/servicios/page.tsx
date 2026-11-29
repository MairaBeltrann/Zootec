import type { Metadata } from "next";
import ServiciosCliente from "@/frontend/components/servicios/serviciosCliente";

export async function generateMetadata(): Promise<Metadata> {
    const title = "Servicios";
    const description =
        "Catálogo de servicios veterinarios de Zootec: Peluquería y Baño, Vacunación y Cirugías.";

    return {
        title,
        description,
        openGraph: {
            title: `${title} | Zootec`,
            description,
        },
    };
}

export default function ServiciosPage() {
    return <ServiciosCliente />;
}