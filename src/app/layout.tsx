import { ClerkProvider } from "@clerk/nextjs";
import { dark } from "@clerk/ui/themes";
import { esES } from "@clerk/localizations";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import ILayouts from "@/frontend/interfaces/layouts";
import { SesionProvider } from "@/frontend/context/sesion/provider";

const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
});

const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
});

export const metadata: Metadata = {
    title: {
        default: "Zootec | Sistema de Gestión Veterinaria",
        template: "%s | Zootec",
    },
    description: "Administración de servicios veterinarios, gestión de mascotas, reserva de turnos con seña digital y seguimiento de historias clínicas.",
    applicationName: "Zootec",
    keywords: [
        "veterinaria",
        "gestión veterinaria",
        "turnos veterinarios",
        "historia clínica digital",
        "mascotas",
        "peluquería canina",
        "vacunación",
        "cirugías",
        "Zootec",
    ],
};

export default function RootLayout({ children }: Readonly<ILayouts>) {
    return (
        <html
            lang="es"
            className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
        >
            <body className="min-h-full flex flex-col bg-background text-foreground">
                <ClerkProvider
                    appearance={{ theme: dark }}
                    localization={{
                        ...esES,
                        signIn: {
                            ...esES.signIn,
                            start: {
                                ...esES.signIn?.start,
                                title: "Iniciar sesión en Zootec",
                                subtitle: "Ingresá con tu cuenta de Google para continuar"
                            }
                        }
                    }}
                >
                    <SesionProvider>
                        {children}
                    </SesionProvider>
                </ClerkProvider>
            </body>
        </html>
    );
}