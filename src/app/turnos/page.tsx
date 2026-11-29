import type { Metadata } from "next";
import TurnosCliente from "@/frontend/components/turnos/turnosCliente";

export async function generateMetadata(): Promise<Metadata> {
    const title = "Turnos";
    const description =
        "Reservá turnos en días hábiles con cálculo automático de seña no reembolsable del 10% y consultá la agenda.";

    return {
        title,
        description,
        openGraph: {
            title: `${title} | Zootec`,
            description,
        },
    };
}

export default function TurnosPage() {
    return <TurnosCliente />;
}