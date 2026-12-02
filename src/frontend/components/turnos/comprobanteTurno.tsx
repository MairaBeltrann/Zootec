"use client";

/* ==========================================================================
 * Comprobante de turno (PDF) — Zootec
 * Generador de PDF sin dependencias externas.
 * ========================================================================== */

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------

export interface TurnoComprobanteData {
    _id: string;
    fechaHora: string;
    duracionMin?: number;
    estado: string;
    notas?: string;
    medico?:
        | string
        | {
              _id?: string;
              matricula?: string;
              usuario?: string | { _id?: string; nombre?: string; apellido?: string };
              tipoProfesion?: { nombre?: string };
          };
    animal?: { _id?: string; nombre?: string; raza?: string };
    servicio?: {
        nombre?: string;
        precio?: number;
        porcentajeReserva?: number;
        duracionMin?: number;
    };
    sucursal?: {
        nombre?: string;
        direccion?: { calle?: string; numero?: string; ciudad?: string; provincia?: string };
    };
    usuario?: { nombre?: string; apellido?: string; telefono?: string; email?: string };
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
    ok: hex("#15803d"),
    okFondo: hex("#dcfce7"),
    alerta: hex("#b45309"),
    alertaFondo: hex("#fef3c7"),
    error: hex("#b91c1c"),
    errorFondo: hex("#fee2e2"),
    neutro: hex("#475569"),
    neutroFondo: hex("#e2e8f0"),
} as const;

const PAGINA = { ancho: 595, alto: 842, margen: 40 } as const;
const ANCHO_UTIL = PAGINA.ancho - PAGINA.margen * 2;

// ---------------------------------------------------------------------------
// Métricas de Helvetica (ASCII 32–126, unidades por 1000) para medir y envolver texto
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
            // Palabra más larga que la línea: se corta por caracteres.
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

/** Deja el texto compatible con WinAnsi (se conservan tildes y ñ). */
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
    return sanitizar(texto).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

const num = (n: number) => n.toFixed(3).replace(/\.?0+$/, "");
const rg = (c: RGB) => `${num(c[0])} ${num(c[1])} ${num(c[2])}`;

const formatoMoneda = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });
const moneda = (n: number) => formatoMoneda.format(n).replace(/\u00A0/g, " ");

const capitalizar = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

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
// Formateo de datos del turno
// ---------------------------------------------------------------------------

function formatearNombreMedico(medico: TurnoComprobanteData["medico"]): string {
    if (!medico || typeof medico === "string") return "Profesional asignado";
    if (typeof medico.usuario === "object" && medico.usuario) {
        const full = `${medico.usuario.nombre ?? ""} ${medico.usuario.apellido ?? ""}`.trim();
        if (full) {
            return medico.tipoProfesion?.nombre ? `${full} (${medico.tipoProfesion.nombre})` : full;
        }
    }
    return medico.matricula ? `Mat. ${medico.matricula}` : "Profesional asignado";
}

function formatearSucursal(sucursal: TurnoComprobanteData["sucursal"]): string {
    if (!sucursal) return "Sucursal Zootec";
    const direccion = [
        sucursal.direccion?.calle,
        sucursal.direccion?.numero,
        sucursal.direccion?.ciudad,
        sucursal.direccion?.provincia,
    ]
        .filter(Boolean)
        .join(" ");

    if (sucursal.nombre && direccion) return `${sucursal.nombre} - ${direccion}`;
    return sucursal.nombre || direccion || "Sucursal Zootec";
}

function estiloEstado(estado: string): { texto: RGB; fondo: RGB } {
    const e = estado.toLowerCase();
    if (/(confirm|complet|realiz|pagad)/.test(e)) return { texto: COLOR.ok, fondo: COLOR.okFondo };
    if (/(pend|reserv|espera)/.test(e)) return { texto: COLOR.alerta, fondo: COLOR.alertaFondo };
    if (/(cancel|ausent|rechaz)/.test(e)) return { texto: COLOR.error, fondo: COLOR.errorFondo };
    return { texto: COLOR.neutro, fondo: COLOR.neutroFondo };
}

// ---------------------------------------------------------------------------
// Componentes visuales del PDF
// ---------------------------------------------------------------------------

interface Fila {
    etiqueta: string;
    valor: string;
    derecha?: boolean;
    destacada?: boolean;
}

const ETIQUETA_X = 14;
const VALOR_X = 140;
const INTERLINEADO = 13;

function dibujarSeccion(
    lienzo: Lienzo,
    top: number,
    titulo: string,
    filas: Fila[],
    pie?: string
): number {
    const x = PAGINA.margen;
    const anchoValor = ANCHO_UTIL - VALOR_X - 14;

    const filasMedidas = filas.map((f) => {
        const lineas = f.derecha ? [f.valor] : envolverTexto(f.valor, 10.5, anchoValor, f.destacada);
        return { ...f, lineas, alto: lineas.length * INTERLINEADO + 7 };
    });
    const lineasPie = pie ? envolverTexto(pie, 8.5, ANCHO_UTIL - 28) : [];
    const altoPie = lineasPie.length ? lineasPie.length * 11 + 8 : 0;
    const altoTitulo = 28;
    const alto = altoTitulo + 10 + filasMedidas.reduce((a, f) => a + f.alto, 0) + altoPie + 4;

    lienzo.rectRedondeado(x, top, ANCHO_UTIL, alto, 6, {
        relleno: COLOR.blanco,
        borde: COLOR.borde,
    });
    lienzo.rect(x + 14, top + 11, 3, 10, COLOR.acento);
    lienzo.texto(titulo.toUpperCase(), x + 23, top + 19.5, {
        size: 9.5,
        negrita: true,
        color: COLOR.primario,
    });
    lienzo.linea(x + 1, top + altoTitulo, x + ANCHO_UTIL - 1, COLOR.borde);

    let cursor = top + altoTitulo + 10;
    for (const fila of filasMedidas) {
        if (fila.destacada) {
            lienzo.rectRedondeado(x + 8, cursor - 10, ANCHO_UTIL - 16, fila.alto + 1, 4, {
                relleno: COLOR.fondoSuave,
            });
        }
        lienzo.texto(fila.etiqueta, x + ETIQUETA_X, cursor + 2, {
            size: 8.5,
            negrita: true,
            color: COLOR.textoSuave,
        });
        fila.lineas.forEach((linea, i) => {
            const yLinea = cursor + 2 + i * INTERLINEADO;
            if (fila.derecha) {
                lienzo.texto(linea, x + ANCHO_UTIL - 14, yLinea, {
                    size: 10.5,
                    negrita: fila.destacada,
                    align: "right",
                    color: fila.destacada ? COLOR.primario : COLOR.texto,
                });
            } else {
                lienzo.texto(linea, x + VALOR_X, yLinea, {
                    size: 10.5,
                    negrita: fila.destacada,
                });
            }
        });
        cursor += fila.alto;
    }

    if (lineasPie.length) {
        lienzo.linea(x + 14, cursor - 2, x + ANCHO_UTIL - 14, COLOR.borde, 0.5);
        lineasPie.forEach((l, i) =>
            lienzo.texto(l, x + 14, cursor + 10 + i * 11, { size: 8.5, color: COLOR.textoSuave })
        );
    }

    return top + alto;
}

// ---------------------------------------------------------------------------
// Construcción del documento
// ---------------------------------------------------------------------------

function construirPdfComprobante(turno: TurnoComprobanteData): Uint8Array {
    const lienzo = new Lienzo(PAGINA.alto);
    const x0 = PAGINA.margen;
    const x1 = PAGINA.ancho - PAGINA.margen;

    // --- Datos derivados ---------------------------------------------------
    const fecha = new Date(turno.fechaHora);
    const fechaValida = !Number.isNaN(fecha.getTime());
    const fechaLarga = fechaValida
        ? capitalizar(
              fecha.toLocaleDateString("es-AR", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
              })
          )
        : turno.fechaHora;
    const hora = fechaValida
        ? `${fecha.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })} hs`
        : "";

    const precio = turno.servicio?.precio ?? 0;
    const porcentaje = turno.servicio?.porcentajeReserva ?? 10;
    const sena = (precio * porcentaje) / 100;
    const saldo = Math.max(precio - sena, 0);
    const duracion = turno.duracionMin || turno.servicio?.duracionMin || 30;
    const codigo = turno._id.slice(-6).toUpperCase();

    const tutor =
        `${turno.usuario?.nombre ?? ""} ${turno.usuario?.apellido ?? ""}`.trim() || "Cliente";
    const mascota = turno.animal?.nombre
        ? `${turno.animal.nombre}${turno.animal.raza ? ` (${turno.animal.raza})` : ""}`
        : "Mascota";

    // --- Encabezado --------------------------------------------------------
    lienzo.rect(0, 0, PAGINA.ancho, 104, COLOR.primario);
    lienzo.rect(0, 104, PAGINA.ancho, 4, COLOR.acento);
    lienzo.texto("ZOOTEC", x0, 52, { size: 26, negrita: true, color: COLOR.blanco });
    lienzo.texto("Comprobante de turno", x0, 72, { size: 11, color: hex("#bae6fd") });
    lienzo.texto(`N° ${codigo}`, x1, 50, {
        size: 16,
        negrita: true,
        color: COLOR.blanco,
        align: "right",
    });
    lienzo.texto(`Emitido: ${new Date().toLocaleString("es-AR")}`, x1, 70, {
        size: 9,
        color: hex("#bae6fd"),
        align: "right",
    });

    // --- Resumen destacado -------------------------------------------------
    let top = 128;
    lienzo.rectRedondeado(x0, top, ANCHO_UTIL, 72, 6, { relleno: COLOR.fondoSuave });
    lienzo.rect(x0, top + 10, 4, 52, COLOR.acento);
    lienzo.texto("FECHA Y HORA", x0 + 20, top + 24, {
        size: 8.5,
        negrita: true,
        color: COLOR.textoSuave,
    });
    lienzo.texto(fechaLarga, x0 + 20, top + 44, { size: 15, negrita: true });
    lienzo.texto(`${hora}${hora ? "  |  " : ""}Duración estimada: ${duracion} min`, x0 + 20, top + 61, {
        size: 10,
        color: COLOR.textoSuave,
    });

    const estado = estiloEstado(turno.estado);
    const textoEstado = turno.estado.toUpperCase();
    const anchoBadge = anchoTexto(textoEstado, 9, true) + 24;
    lienzo.rectRedondeado(x1 - 14 - anchoBadge, top + 14, anchoBadge, 22, 11, { relleno: estado.fondo });
    lienzo.texto(textoEstado, x1 - 14 - anchoBadge / 2, top + 29, {
        size: 9,
        negrita: true,
        color: estado.texto,
        align: "center",
    });

    top += 72 + 14;

    // --- Secciones ---------------------------------------------------------
    top =
        dibujarSeccion(lienzo, top, "Detalle del turno", [
            { etiqueta: "SERVICIO", valor: turno.servicio?.nombre ?? "Servicio veterinario" },
            { etiqueta: "PROFESIONAL", valor: formatearNombreMedico(turno.medico) },
            { etiqueta: "SUCURSAL", valor: formatearSucursal(turno.sucursal) },
        ]) + 14;

    top =
        dibujarSeccion(lienzo, top, "Paciente y tutor", [
            { etiqueta: "MASCOTA", valor: mascota },
            { etiqueta: "TUTOR", valor: tutor },
            { etiqueta: "TELÉFONO", valor: turno.usuario?.telefono || "No registrado" },
        ]) + 14;

    top =
        dibujarSeccion(
            lienzo,
            top,
            "Arancel y seña",
            [
                { etiqueta: "VALOR DEL SERVICIO", valor: moneda(precio), derecha: true },
                {
                    etiqueta: `SEÑA REQUERIDA (${porcentaje}%)`,
                    valor: moneda(sena),
                    derecha: true,
                    destacada: true,
                },
                { etiqueta: "SALDO EN SUCURSAL", valor: moneda(saldo), derecha: true },
            ],
            "La seña no es reembolsable ante inasistencia."
        ) + 14;

    const notas = turno.notas?.trim();
    if (notas) {
        const lineas = envolverTexto(notas, 10, ANCHO_UTIL - 28);
        const maxLineas = 5;
        const recortado = lineas.length > maxLineas;
        const visibles = lineas.slice(0, maxLineas);
        if (recortado) visibles[maxLineas - 1] = `${visibles[maxLineas - 1].replace(/\s+\S*$/, "")}...`;

        top =
            dibujarSeccion(lienzo, top, "Observaciones", [
                { etiqueta: "", valor: visibles.join("\n") },
            ]) + 14;
    }

    // --- Pie de página -----------------------------------------------------
    const topPie = PAGINA.alto - 44;
    lienzo.linea(x0, topPie, x1, COLOR.borde);
    lienzo.texto("Presentá este comprobante el día del turno.", x0, topPie + 16, {
        size: 8.5,
        color: COLOR.textoSuave,
    });
    lienzo.texto("Zootec · Documento generado digitalmente", x1, topPie + 16, {
        size: 8.5,
        color: COLOR.textoSuave,
        align: "right",
    });

    return ensamblarPdf(lienzo.contenido(), `Comprobante de turno ${codigo} - Zootec`);
}

/**
 * Ensambla el PDF. Se trabaja con una cadena "binaria" (1 carácter = 1 byte, latin1),
 * así los offsets de la tabla xref son exactos y las tildes se codifican en WinAnsi.
 */
function ensamblarPdf(contenido: string, titulo: string): Uint8Array {
    const fuente = (id: number, base: string) =>
        `${id} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /${base} /Encoding /WinAnsiEncoding >>\nendobj\n`;

    const objetos = [
        "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
        `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGINA.ancho} ${PAGINA.alto}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n`,
        `4 0 obj\n<< /Length ${contenido.length} >>\nstream\n${contenido}\nendstream\nendobj\n`,
        fuente(5, "Helvetica"),
        fuente(6, "Helvetica-Bold"),
        `7 0 obj\n<< /Title (${escaparPdf(titulo)}) /Producer (Zootec) >>\nendobj\n`,
    ];

    let pdf = "%PDF-1.4\n";
    const offsets: number[] = [];
    for (const obj of objetos) {
        offsets.push(pdf.length);
        pdf += obj;
    }

    const xrefInicio = pdf.length;
    pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
    for (const off of offsets) pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
    pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R /Info 7 0 R >>\nstartxref\n${xrefInicio}\n%%EOF`;

    const bytes = new Uint8Array(pdf.length);
    for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xff;
    return bytes;
}

// ---------------------------------------------------------------------------
// API pública
// ---------------------------------------------------------------------------

export function exportarComprobantePdf(turno: TurnoComprobanteData): void {
    const bytes = construirPdfComprobante(turno);
    const blob = new Blob([bytes.slice().buffer], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);

    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = `comprobante-turno-${turno._id.slice(-6)}.pdf`;
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------------------------------------------------------------------------
// Componente
// ---------------------------------------------------------------------------

interface ComprobanteTurnoProps {
    turno: TurnoComprobanteData;
    className?: string;
}

export default function ComprobanteTurno({ turno, className = "" }: ComprobanteTurnoProps) {
    return (
        <button
            type="button"
            onClick={() => exportarComprobantePdf(turno)}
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
            <span>Exportar PDF</span>
        </button>
    );
}