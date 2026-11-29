import type { Metadata } from "next";
import PanelCliente from "@/frontend/components/panel/panelCliente";

export async function generateMetadata(): Promise<Metadata> {
    const title = "Panel";
    const description =
        "Administración de usuarios, personal médico, clientes y control general de Zootec.";

    return {
        title,
        description,
        openGraph: {
            title: `${title} | Zootec`,
            description,
        },
    };
}

export default function PanelPage() {
    return <PanelCliente />;
}