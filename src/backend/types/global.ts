import { Types } from "mongoose";

export type ObjectIdRef = Types.ObjectId | string;
export type RolUsuario = "cliente" | "medico" | "admin";
export type SexoAnimal = "macho" | "hembra";
export type EstadoTurno =
    | "pendiente"
    | "confirmado"
    | "completado"
    | "cancelado"
    | "ausente";
export type ConceptoTransaccion = "reserva" | "saldo" | "total";
export type EstadoTransaccion =
    | "pendiente"
    | "aprobado"
    | "rechazado"
    | "reembolsado";

export interface PropsDireccion {
    calle: string;
    numero?: string;
    ciudad: string;
    provincia?: string;
    codigoPostal?: string;
    referencia?: string;
}

export interface PropsFoto {
    url: string;
    publicId: string;
}

export interface PropsHorario {
    diaSemana: number;
    horaInicio: string;
    horaFin: string;
}

export interface PropsUsuario {
    clerkId: string;
    nombre: string;
    apellido: string;
    email: string;
    telefono?: string;
    rol: RolUsuario;
    direccion?: PropsDireccion;
    sucursal?: ObjectIdRef;
    activo: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface PropsSucursal {
    nombre: string;
    telefono?: string;
    direccion: PropsDireccion;
    activa: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface PropsTipoAnimal {
    especie: string;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface PropsAnimal {
    nombre: string;
    tipoAnimal: ObjectIdRef;
    raza?: string;
    sexo: SexoAnimal;
    fechaNacimiento?: Date;
    pesoKg?: number;
    duenio: ObjectIdRef;
    foto?: PropsFoto;
    activo: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface PropsTipoProfesion {
    nombre: string;
    descripcion?: string;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface PropsMedico {
    usuario: ObjectIdRef;
    matricula: string;
    tipoProfesion: ObjectIdRef;
    activo: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface PropsServicio {
    nombre: string;
    descripcion?: string;
    precio: number;
    porcentajeReserva: number;
    duracionMin: number;
    activo: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface PropsMedicoServicio {
    medico: ObjectIdRef;
    servicio: ObjectIdRef;
    horarios: PropsHorario[];
    activo: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface PropsTurno {
    animal: ObjectIdRef;
    usuario: ObjectIdRef;
    medico: ObjectIdRef;
    servicio: ObjectIdRef;
    sucursal: ObjectIdRef;
    fechaHora: Date;
    duracionMin: number;
    estado: EstadoTurno;
    notas?: string;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface PropsTransaccion {
    turno: ObjectIdRef;
    usuario: ObjectIdRef;
    monto: number;
    moneda: string;
    concepto: ConceptoTransaccion;
    tipoPago?: string;
    estado: EstadoTransaccion;
    fechaPago?: Date;
    referenciaExterna?: string;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface PropsHistoriaClinica {
    animal: ObjectIdRef;
    creadaPor: ObjectIdRef;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface PropsDetalleHistoriaClinica {
    historiaClinica: ObjectIdRef;
    medico: ObjectIdRef;
    turno?: ObjectIdRef;
    fechaRevision: Date;
    observacion: string;
    tratamiento?: string;
    createdAt?: Date;
    updatedAt?: Date;
}