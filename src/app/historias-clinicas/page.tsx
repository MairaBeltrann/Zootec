import type { Metadata } from "next";
import HistoriasCliente from "@/frontend/components/historias/historiasCliente";

export async function generateMetadata(): Promise<Metadata> {
    const title = "Historias Clínicas";
    const description =
        "Consulta y registro de fichas clínicas, observaciones y tratamientos de pacientes en Zootec.";

    return {
        title,
        description,
        openGraph: {
            title: `${title} | Zootec`,
            description,
        },
    };
}

export default function HistoriasClinicasPage() {
    return <HistoriasCliente />;
}