"use client";

/* ==========================================================================
- Historia clínica (PDF) — Zootec
- Generador de PDF sin dependencias externas.
- ========================================================================== */

import React from "react";

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------

export interface DetalleHistoriaPdfData {
    _id: string;
    fechaRevision: string;
    observacion: string;
    tratamiento?: string;
    animalNombre?: string;
}

export interface MascotaHistoriaPdfData {
    _id: string;
    nombre: string;
    raza?: string;
    sexo?: string;
    pesoKg?: number;
}

export interface RegistroHistoriaPdf {
    animal: MascotaHistoriaPdfData;
    detalles: DetalleHistoriaPdfData[];
}

// ---------------------------------------------------------------------------
// Constantes de diseño
// ---------------------------------------------------------------------------

type RGB = readonly [number, number, number];

const hex = (h: string): RGB => [
    parseInt(h.slice(1, 3), 16) / 255,
    parseInt(h.slice(3, 5), 16) / 255,
    parseInt(h.slice(5, 7), 16) / 255,
];

const COLOR = {
    primario: hex("#0369a1"),
    acento: hex("#0ea5e9"),
    texto: hex("#0f172a"),
    textoSuave: hex("#64748b"),
    borde: hex("#e2e8f0"),
    fondoSuave: hex("#f1f5f9"),
    blanco: hex("#ffffff"),
    teal: hex("#0f766e"),
} as const;

const PAGINA = { ancho: 595, alto: 842, margen: 40 } as const;
const ANCHO_UTIL = PAGINA.ancho - PAGINA.margen * 2;
const LIMITE_Y_PIE = PAGINA.alto - 64;

// ---------------------------------------------------------------------------
// Métricas de Helvetica (ASCII 32–126, unidades por 1000)
// ---------------------------------------------------------------------------

const ANCHOS_HELVETICA = [
    278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556,
    556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667,
    611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667,
    667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500,
    222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
];

function anchoTexto(texto: string, size: number, negrita = false): number {
    let total = 0;
    for (const ch of texto) {
        const code = ch.charCodeAt(0);
        total += code >= 32 && code <= 126 ? ANCHOS_HELVETICA[code - 32] : 556;
    }
    return ((total * (negrita ? 1.06 : 1)) / 1000) * size;
}

function envolverTexto(texto: string, size: number, maxAncho: number, negrita = false): string[] {
    const resultado: string[] = [];
    for (const parrafo of texto.split(/\r?\n/)) {
        let actual = "";
        for (const palabra of parrafo.split(/\s+/).filter(Boolean)) {
            const candidata = actual ? `${actual} ${palabra}` : palabra;
            if (anchoTexto(candidata, size, negrita) <= maxAncho) {
                actual = candidata;
                continue;
            }
            if (actual) resultado.push(actual);
            let resto = palabra;
            while (anchoTexto(resto, size, negrita) > maxAncho && resto.length > 1) {
                let corte = resto.length - 1;
                while (corte > 1 && anchoTexto(resto.slice(0, corte), size, negrita) > maxAncho) corte--;
                resultado.push(resto.slice(0, corte));
                resto = resto.slice(corte);
            }
            actual = resto;
        }
        resultado.push(actual);
    }
    return resultado.length ? resultado : [""];
}

// ---------------------------------------------------------------------------
// Utilidades de texto / formato
// ---------------------------------------------------------------------------

function sanitizar(texto: string): string {
    return texto
        .replace(/[\u2013\u2014]/g, "-")
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/\u2026/g, "...")
        .replace(/\u00A0/g, " ")
        .replace(/[^\x09\x0A\x0D\x20-\x7E\xA1-\xFF]/g, "?");
}

function escaparPdf(texto: string): string {
    return sanitizar(texto)
        .replace(/\\/g, "\\\\")
        .replace(/\(/g, "\\(")
        .replace(/\)/g, "\\)");
}

const num = (n: number) => n.toFixed(3).replace(/\.?0+$/, "");
const rg = (c: RGB) => `${num(c[0])} ${num(c[1])} ${num(c[2])}`;

// ---------------------------------------------------------------------------
// Lienzo: API mínima para dibujar en una página PDF (coordenadas desde arriba)
// ---------------------------------------------------------------------------

type Alineacion = "left" | "right" | "center";

class Lienzo {
    private ops: string[] = [];

    constructor(private readonly alto: number) {}

    private y(top: number) {
        return this.alto - top;
    }

    rect(x: number, top: number, w: number, h: number, relleno: RGB) {
        this.ops.push(`${rg(relleno)} rg ${num(x)} ${num(this.y(top + h))} ${num(w)} ${num(h)} re f`);
    }

    rectRedondeado(
        x: number,
        top: number,
        w: number,
        h: number,
        r: number,
        opts: { relleno?: RGB; borde?: RGB; grosor?: number }
    ) {
        const y = this.y(top + h);
        const k = 0.5523 * r;
        const path = [
            `${num(x + r)} ${num(y)} m`,
            `${num(x + w - r)} ${num(y)} l`,
            `${num(x + w - r + k)} ${num(y)} ${num(x + w)} ${num(y + r - k)} ${num(x + w)} ${num(y + r)} c`,
            `${num(x + w)} ${num(y + h - r)} l`,
            `${num(x + w)} ${num(y + h - r + k)} ${num(x + w - r + k)} ${num(y + h)} ${num(x + w - r)} ${num(y + h)} c`,
            `${num(x + r)} ${num(y + h)} l`,
            `${num(x + r - k)} ${num(y + h)} ${num(x)} ${num(y + h - r + k)} ${num(x)} ${num(y + h - r)} c`,
            `${num(x)} ${num(y + r)} l`,
            `${num(x)} ${num(y + r - k)} ${num(x + r - k)} ${num(y)} ${num(x + r)} ${num(y)} c`,
            "h",
        ].join("\n");

        const pintar = opts.relleno && opts.borde ? "B" : opts.relleno ? "f" : "S";
        const estilo = [
            opts.relleno ? `${rg(opts.relleno)} rg` : "",
            opts.borde ? `${rg(opts.borde)} RG ${num(opts.grosor ?? 0.75)} w` : "",
        ]
            .filter(Boolean)
            .join(" ");

        this.ops.push(`q ${estilo}\n${path}\n${pintar} Q`);
    }

    linea(x1: number, top: number, x2: number, color: RGB, grosor = 0.75) {
        this.ops.push(
            `q ${rg(color)} RG ${num(grosor)} w ${num(x1)} ${num(this.y(top))} m ${num(x2)} ${num(this.y(top))} l S Q`
        );
    }

    texto(
        texto: string,
        x: number,
        top: number,
        opts: { size?: number; negrita?: boolean; color?: RGB; align?: Alineacion } = {}
    ) {
        const { size = 10, negrita = false, color = COLOR.texto, align = "left" } = opts;
        const limpio = sanitizar(texto);
        const ancho = anchoTexto(limpio, size, negrita);
        const xFinal = align === "right" ? x - ancho : align === "center" ? x - ancho / 2 : x;
        this.ops.push(
            `BT /${negrita ? "F2" : "F1"} ${size} Tf ${rg(color)} rg ${num(xFinal)} ${num(this.y(top))} Td (${escaparPdf(
                texto
            )}) Tj ET`
        );
    }

    contenido(): string {
        return this.ops.join("\n");
    }
}

// ---------------------------------------------------------------------------
// Componentes visuales del PDF
// ---------------------------------------------------------------------------

function dibujarEncabezado(lienzo: Lienzo, subtitulo: string, etiquetaDerecha: string) {
    const x0 = PAGINA.margen;
    const x1 = PAGINA.ancho - PAGINA.margen;

    lienzo.rect(0, 0, PAGINA.ancho, 104, COLOR.primario);
    lienzo.rect(0, 104, PAGINA.ancho, 4, COLOR.acento);
    lienzo.texto("ZOOTEC", x0, 52, { size: 26, negrita: true, color: COLOR.blanco });
    lienzo.texto(subtitulo, x0, 72, { size: 11, color: hex("#bae6fd") });
    lienzo.texto(etiquetaDerecha, x1, 50, {
        size: 14,
        negrita: true,
        color: COLOR.blanco,
        align: "right",
    });
    lienzo.texto(`Emitido: ${new Date().toLocaleString("es-AR")}`, x1, 70, {
        size: 9,
        color: hex("#bae6fd"),
        align: "right",
    });
}

function dibujarPie(lienzo: Lienzo) {
    const x0 = PAGINA.margen;
    const x1 = PAGINA.ancho - PAGINA.margen;
    const topPie = PAGINA.alto - 44;

    lienzo.linea(x0, topPie, x1, COLOR.borde);
    lienzo.texto("Registro clínico orientativo de consulta.", x0, topPie + 16, {
        size: 8.5,
        color: COLOR.textoSuave,
    });
    lienzo.texto("Zootec · Documento generado digitalmente", x1, topPie + 16, {
        size: 8.5,
        color: COLOR.textoSuave,
        align: "right",
    });
}

function dibujarBloquePaciente(
    lienzo: Lienzo,
    top: number,
    animal: MascotaHistoriaPdfData,
    totalAtenciones: number
): number {
    const x0 = PAGINA.margen;
    const x1 = PAGINA.ancho - PAGINA.margen;
    const alto = 64;

    lienzo.rectRedondeado(x0, top, ANCHO_UTIL, alto, 6, { relleno: COLOR.fondoSuave });
    lienzo.rect(x0, top + 9, 4, alto - 18, COLOR.acento);

    lienzo.texto("PACIENTE", x0 + 18, top + 21, {
        size: 8.5,
        negrita: true,
        color: COLOR.textoSuave,
    });
    lienzo.texto(animal.nombre, x0 + 18, top + 40, { size: 14, negrita: true });

    const meta = [
        animal.raza ? `Raza: ${animal.raza}` : null,
        animal.sexo ? `Sexo: ${animal.sexo}` : null,
        animal.pesoKg ? `Peso: ${animal.pesoKg} kg` : null,
    ]
        .filter(Boolean)
        .join("  |  ");

    lienzo.texto(meta || "Mascota registrada", x0 + 18, top + 55, {
        size: 9.5,
        color: COLOR.textoSuave,
    });

    const badgeTexto = `${totalAtenciones} ${totalAtenciones === 1 ? "ATENCIÓN" : "ATENCIONES"}`;
    const anchoBadge = anchoTexto(badgeTexto, 8.5, true) + 22;
    lienzo.rectRedondeado(x1 - 14 - anchoBadge, top + 18, anchoBadge, 22, 11, {
        relleno: COLOR.blanco,
        borde: COLOR.borde,
    });
    lienzo.texto(badgeTexto, x1 - 14 - anchoBadge / 2, top + 32, {
        size: 8.5,
        negrita: true,
        color: COLOR.primario,
        align: "center",
    });

    return top + alto;
}

function dibujarEvolucion(
    lienzo: Lienzo,
    top: number,
    detalle: DetalleHistoriaPdfData
): number {
    const x = PAGINA.margen;
    const anchoContenido = ANCHO_UTIL - 28;
    const fechaTexto = Number.isNaN(new Date(detalle.fechaRevision).getTime())
        ? detalle.fechaRevision
        : new Date(detalle.fechaRevision).toLocaleDateString("es-AR", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
          });

    const lineasObs = envolverTexto(detalle.observacion || "Sin observación.", 10, anchoContenido);
    const lineasTrat = detalle.tratamiento
        ? envolverTexto(`Tratamiento: ${detalle.tratamiento}`, 9.5, anchoContenido)
        : [];

    const altoHeader = 24;
    const altoObs = lineasObs.length * 13 + 8;
    const altoTrat = lineasTrat.length ? lineasTrat.length * 12.5 + 8 : 0;
    const alto = altoHeader + altoObs + altoTrat + 8;

    lienzo.rectRedondeado(x, top, ANCHO_UTIL, alto, 6, {
        relleno: COLOR.blanco,
        borde: COLOR.borde,
    });
    lienzo.texto(`FECHA DE REVISIÓN: ${fechaTexto}`, x + 14, top + 16, {
        size: 8.5,
        negrita: true,
        color: COLOR.primario,
    });
    lienzo.linea(x + 1, top + altoHeader, x + ANCHO_UTIL - 1, COLOR.borde);

    let cursor = top + altoHeader + 13;
    for (const linea of lineasObs) {
        lienzo.texto(linea, x + 14, cursor, { size: 10, color: COLOR.texto });
        cursor += 13;
    }

    if (lineasTrat.length) {
        cursor += 3;
        for (const linea of lineasTrat) {
            lienzo.texto(linea, x + 14, cursor, {
                size: 9.5,
                negrita: true,
                color: COLOR.teal,
            });
            cursor += 12.5;
        }
    }

    return top + alto;
}

// ---------------------------------------------------------------------------
// Construcción multipágina del PDF
// ---------------------------------------------------------------------------

function construirPaginasHistoria(
    subtitulo: string,
    etiquetaDerecha: string,
    registros: RegistroHistoriaPdf[]
): string[] {
    const paginas: string[] = [];
    let lienzo = new Lienzo(PAGINA.alto);
    dibujarEncabezado(lienzo, subtitulo, etiquetaDerecha);
    dibujarPie(lienzo);
    let top = 124;

    const nuevaPagina = () => {
        paginas.push(lienzo.contenido());
        lienzo = new Lienzo(PAGINA.alto);
        dibujarEncabezado(lienzo, subtitulo, etiquetaDerecha);
        dibujarPie(lienzo);
        top = 124;
    };

    const lista = registros.length > 0 ? registros : [];
    for (const registro of lista) {
        if (top + 110 > LIMITE_Y_PIE) {
            nuevaPagina();
        }
        top = dibujarBloquePaciente(lienzo, top, registro.animal, registro.detalles.length) + 10;

        if (registro.detalles.length === 0) {
            lienzo.rectRedondeado(PAGINA.margen, top, ANCHO_UTIL, 36, 6, {
                relleno: COLOR.blanco,
                borde: COLOR.borde,
            });
            lienzo.texto("Sin revisiones clínicas registradas todavía.", PAGINA.margen + 14, top + 21, {
                size: 9.5,
                color: COLOR.textoSuave,
            });
            top += 50;
            continue;
        }

        for (const detalle of registro.detalles) {
            const estimado = 32 + Math.max(1, Math.ceil((detalle.observacion?.length ?? 0) / 75)) * 14;
            if (top + estimado > LIMITE_Y_PIE) {
                nuevaPagina();
                top = dibujarBloquePaciente(lienzo, top, registro.animal, registro.detalles.length) + 10;
            }
            top = dibujarEvolucion(lienzo, top, detalle) + 10;
        }

        top += 8;
    }

    paginas.push(lienzo.contenido());
    return paginas;
}

function ensamblarPdfMultipagina(contenidos: string[], titulo: string): Uint8Array {
    const fuente = (id: number, base: string) =>
        `${id} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /${base} /Encoding /WinAnsiEncoding >>\nendobj\n`;

    const objetos: string[] = [];
    const pageIds: number[] = [];
    let nextId = 3;

    const pageEntries: { pageId: number; contentId: number; stream: string }[] = [];
    for (const stream of contenidos) {
        const pageId = nextId++;
        const contentId = nextId++;
        pageIds.push(pageId);
        pageEntries.push({ pageId, contentId, stream });
    }

    const font1Id = nextId++;
    const font2Id = nextId++;
    const infoId = nextId++;

    objetos.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
    objetos.push(`2 0 obj\n<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>\nendobj\n`);

    for (const entry of pageEntries) {
        objetos.push(
            `${entry.pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGINA.ancho} ${PAGINA.alto}] /Contents ${entry.contentId} 0 R /Resources << /Font << /F1 ${font1Id} 0 R /F2 ${font2Id} 0 R >> >> >>\nendobj\n`
        );
        objetos.push(
            `${entry.contentId} 0 obj\n<< /Length ${entry.stream.length} >>\nstream\n${entry.stream}\nendstream\nendobj\n`
        );
    }

    objetos.push(fuente(font1Id, "Helvetica"));
    objetos.push(fuente(font2Id, "Helvetica-Bold"));
    objetos.push(
        `${infoId} 0 obj\n<< /Title (${escaparPdf(titulo)}) /Producer (Zootec) >>\nendobj\n`
    );

    let pdf = "%PDF-1.4\n";
    const offsets: number[] = [];
    for (const obj of objetos) {
        offsets.push(pdf.length);
        pdf += obj;
    }

    const xrefInicio = pdf.length;
    pdf += `xref\n0 ${objetos.length + 1}\n`;
    pdf += "0000000000 65535 f \n";
    for (const off of offsets) pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
    pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R /Info ${infoId} 0 R >>\nstartxref\n${xrefInicio}\n%%EOF`;

    const bytes = new Uint8Array(pdf.length);
    for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xff;
    return bytes;
}

// ---------------------------------------------------------------------------
// API pública
// ---------------------------------------------------------------------------

export function exportarHistoriaClinicaPdf(params: {
    nombreArchivo: string;
    subtitulo: string;
    etiquetaDerecha: string;
    tituloDocumento: string;
    registros: RegistroHistoriaPdf[];
}): void {
    const paginas = construirPaginasHistoria(
        params.subtitulo,
        params.etiquetaDerecha,
        params.registros
    );
    const bytes = ensamblarPdfMultipagina(paginas, params.tituloDocumento);
    const blob = new Blob([bytes.slice().buffer], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);

    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = params.nombreArchivo;
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------------------------------------------------------------------------
// Componente
// ---------------------------------------------------------------------------

interface BotonExportarHistoriaPdfProps {
    onClick: () => void;
    label?: string;
    className?: string;
}

export default function BotonExportarHistoriaPdf({
    onClick,
    label = "Exportar PDF",
    className = "",
}: BotonExportarHistoriaPdfProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full border border-sky-600/30 bg-sky-500/10 px-3.5 py-1.5 text-xs font-medium text-sky-700 transition-colors hover:bg-sky-500/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:border-sky-400/30 dark:text-sky-300 ${className}`}
        >
            <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3.5 w-3.5"
                aria-hidden="true"
            >
                <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
                <path d="M14 3v6h6M12 12v6m0 0l-2.5-2.5M12 18l2.5-2.5" />
            </svg>
            <span>{label}</span>
        </button>
    );
}