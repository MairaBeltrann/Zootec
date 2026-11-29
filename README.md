# Sistema de Gestión Veterinaria

Sistema web enfocado en la administración de prestaciones veterinarias, gestión de personal, control de turnos mediante señas digitales y seguimiento de historias clínicas.

---

## Servicios Brindados por la Clínica

1. **Peluquería y Baño:** Servicio de higiene, corte y estética para mascotas.
2. **Vacunación:** Aplicación de dosis y control del esquema sanitario.
3. **Cirugías:** Programación e intervenciones quirúrgicas.

---

## Roles de Usuario y Funcionalidades

### Cliente / Dueño de Mascota
- **Autenticación y Cuenta:** Registro, inicio de sesión, recuperación de contraseña por correo electrónico y opción de darse de baja del sistema por cuenta propia.
- **Gestión de Mascotas:** Registrar sus mascotas y visualizar los servicios contratados para cada una de ellas.
- **Flujo de Reserva de Turnos:**
  1. Selección de la mascota y del servicio predefinido (Peluquería, Vacunación o Cirugía).
  2. Elección de fecha (con validación automática de días hábiles) y franja horaria disponible.
  3. Cálculo y visualización obligatoria del **10% del total del servicio** como seña.
- **Comprobantes:** Opción de visualizar y gestionar los turnos confirmados.
- **Consulta de Historia Clínica:** Acceso de solo lectura al historial clínico y fichas de sus mascotas (sin posibilidad de modificación).

### Médico / Personal de Atención
- **Panel Diario:** Visualizar la lista de servicios y turnos asignados del día.
- **Atención e Historia Clínica:** Iniciar la atención del paciente y cargar las novedades, notas o diagnósticos directamente en la historia clínica del animal.

### Dueño / Administrador
- **Gestión Exclusiva de Empleados:** Autorizado para crear usuarios, asignar credenciales y administrar el personal del sistema.
- **Control General:** Administrar la disponibilidad de servicios, horarios y verificar las citas y señas recibidas a través de la agenda general.

---

## Modelo de Datos (Esquema DER)

La base de datos es **MongoDB**, modelada con **Mongoose** (TypeScript). Los modelos viven en la carpeta `models/`, cada uno con su interfaz de tipos, su schema y sus índices. El sistema se estructura en las siguientes colecciones:

| Colección | Campos principales | Notas |
|---|---|---|
| **Usuario** | `clerkId`, `nombre`, `apellido`, `email`, `telefono`, `rol` (`cliente`, `medico`, `admin`), `direccion` (embebida), `sucursal` (ref), `activo` | La autenticación la gestiona Clerk; aquí solo se guarda el vínculo (`clerkId`) y los datos del negocio. |
| **Sucursal** | `nombre`, `telefono`, `direccion` (embebida), `activa` | |
| **TipoAnimal** | `especie` | Catálogo (perro, gato, etc.). |
| **Animal** (mascota) | `nombre`, `tipoAnimal` (ref), `raza`, `sexo`, `fechaNacimiento`, `pesoKg`, `duenio` (ref Usuario), `foto` (`url`, `publicId`), `activo` | La foto se almacena en Cloudinary. |
| **TipoProfesion** | `nombre`, `descripcion` | Catálogo de especialidades. |
| **Medico** | `usuario` (ref, único), `matricula` (única), `tipoProfesion` (ref), `activo` | |
| **Servicio** | `nombre` (Peluquería, Vacunación, Cirugía), `descripcion`, `precio`, `porcentajeReserva` (10), `duracionMin`, `activo` | `porcentajeReserva` define la seña. |
| **MedicoServicio** | `medico` (ref), `servicio` (ref), `horarios[]` (`diaSemana`, `horaInicio`, `horaFin`), `activo` | Qué servicios atiende cada profesional y en qué horarios. |
| **Turno** (reserva) | `animal` (ref), `usuario` (ref), `medico` (ref), `servicio` (ref), `sucursal` (ref), `fechaHora`, `duracionMin`, `estado` (`pendiente`, `confirmado`, `completado`, `cancelado`, `ausente`), `notas` | Índice único parcial: un médico no puede tener dos turnos activos en el mismo horario. |
| **Transaccion** | `turno` (ref), `usuario` (ref), `monto`, `moneda`, `concepto` (`reserva`, `saldo`, `total`), `tipoPago`, `estado` (`pendiente`, `aprobado`, `rechazado`, `reembolsado`), `fechaPago`, `referenciaExterna` | La seña del 10% se registra como transacción de concepto `reserva`; `referenciaExterna` guarda el id de pago de Mercado Pago. |
| **HistoriaClinica** | `animal` (ref, única), `creadaPor` (ref Medico) | Una historia por mascota. |
| **DetalleHistoriaClinica** | `historiaClinica` (ref), `medico` (ref), `turno` (ref, opcional), `fechaRevision`, `observacion`, `tratamiento` | Cada atención se agrega como un detalle. |

---

## Políticas y Reglas de Negocio

- **Política de Reserva del 10%:** El monto calculado por la plataforma equivale exactamente al 10% del valor total del servicio contratado. **Esta seña no es reembolsable** en caso de inasistencia o falta del cliente.
- **Privacidad e Historial:** La historia clínica es de edición exclusiva del personal médico; el cliente solo posee acceso de lectura.

---

## Tecnologías

- **Framework (Frontend + Backend):** [Next.js](https://nextjs.org/) (App Router) con TypeScript. Las vistas, los *Route Handlers* y las *Server Actions* conviven en un único proyecto.
- **Estilos:** Tailwind CSS.
- **Base de Datos:** MongoDB (Atlas) con **Mongoose** como ODM.
- **Autenticación y Roles:** [Clerk](https://clerk.com/) (registro, inicio de sesión, recuperación de contraseña por correo y baja de cuenta). El usuario de Clerk se sincroniza con la colección `Usuario` mediante `clerkId`, y el rol (`cliente`, `medico`, `admin`) se utiliza para el control de accesos.
- **Almacenamiento de Imágenes:** [Cloudinary](https://cloudinary.com/) (fotos de las mascotas).
- **Pagos:** Pasarela de pagos con Mercado Pago (cobro de seña del 10%).
- **Inteligencia Artificial (opcional):** [Groq](https://groq.com/) para funcionalidades asistidas por IA, por ejemplo, resumir historias clínicas. A evaluar.
- **Gestor de paquetes:** pnpm.

---

## Bitácora de Desarrollo

Registro cronológico de actividades, decisiones de diseño y avances del proyecto durante el cuatrimestre.

### [06/09/2026] - Versionado y Flujo del Proyecto (TP N° 1)
- **Actividad:** Configuración inicial del repositorio en GitHub y creación del proyecto **Next.js** con TypeScript y pnpm, estructurando las carpetas base (`app`, `components`, `lib` y `models`).
- **Flujo de Trabajo:** Creación de ramas independientes por funcionalidad y organización del flujo de trabajo personal.
- **Integración y Calidad:** Control de versiones, estructuración de commits limpios y mantenimiento de la rama `main`.

### [07/09/2026] - Definición de la Arquitectura de Software
- **Selección de Arquitectura:** Se optó por una **Arquitectura en Capas (3 Capas)** dentro de un proyecto full-stack, utilizando **Next.js** (App Router) tanto para el Frontend como para el Backend.
- **Mapeo de Capas en el Sistema:**
  * **Capa de Presentación (Frontend):** Vistas en React (Server y Client Components) para Clientes, Médicos y Administrador.
  * **Capa de Lógica de Negocio (Backend):** *Route Handlers* y *Server Actions* de Next.js con las reglas de validación de disponibilidad de turnos, cálculo de la seña del 10% y control de permisos por roles.
  * **Capa de Datos (Base de Datos):** Modelado y persistencia en **MongoDB** mediante **Mongoose** para las entidades del sistema.

### [14/09/2026] - Selección e Implementación del Patrón de Diseño (TP N° 2)
- **Análisis del Problema:** Ante escenarios de alta concurrencia en la gestión de turnos, se diseñó un administrador eficiente de conexiones (`Connection Pool`) para garantizar resiliencia ante microcortes o fallos de servicio. En Next.js, además, se evita abrir una conexión nueva en cada recarga o invocación reutilizando una conexión cacheada.
- **Decisión de Diseño:** Implementación de la clase `DatabaseFacade` en la carpeta `lib` aplicando el patrón **Facade**, centralizando la conexión a MongoDB con Mongoose (pool de conexiones configurado) y la ejecución segura de operaciones, y protegiendo la aplicación mediante límites de reintentos (`maxReintentos = 3`).

### [28/09/2026] - Arquitectura de Persistencia y Fachada de Base de Datos
- **Refactorización de la Capa de Datos:** Consolidación del uso de `DatabaseFacade` para la ejecución segura de consultas y operaciones con Mongoose. Definición de los modelos con su interfaz de tipos TypeScript, validaciones e índices (únicos, compuestos y parciales).
- **Módulo de Usuarios y Turnos:** Construcción de los schemas de Mongoose y de los *Route Handlers* (`POST` y `GET`) para altas y reservas.

### [05/10/2026] - Reglas de Negocio, Historial Clínico y Métricas
- **Flujo de Confirmación de Turnos:** Desarrollo de lógica para simular la confirmación de la seña del 10% (registrada como `Transaccion` de concepto `reserva`) y actualización de estados.
- **Módulo de Historial Médico Digital:** Creación de los modelos `HistoriaClinica` y `DetalleHistoriaClinica` y sus endpoints para registros clínicos y diagnósticos vinculados a cada paciente.

### [12/10/2026] - Configuración de Frontend y Estructuración Base
- **Entorno Frontend:** Configuración del cliente web dentro del proyecto Next.js, integrando Tailwind CSS para un diseño modular, moderno y responsivo.

### [19/10/2026] - Comunicación Cliente-Servidor e Integración con Next.js
- **Capa de Servicios y Seguridad:** Configuración de la instancia centralizada de Axios en el frontend apuntando a los *Route Handlers* (`/api`) del mismo proyecto. Al compartir origen, ya no se requiere configurar CORS entre puertos, y la protección de las rutas se resuelve mediante el *proxy* de Next.js.

### [26/10/2026] - Desarrollo del Módulo de Pacientes y Fichas Clínicas
- **Esquema y Endpoints en Backend:** Diseño del modelo `Animal` en Mongoose y de los *Route Handlers* de gestión de pacientes.
- **Componente Visual:** Desarrollo del servicio frontend (`animalesService.ts`) y componentes con Tailwind CSS para listados e ingresos interactivos, con carga de la foto de la mascota en Cloudinary.

### [27/10/2026] - Módulo de Autenticación, Login y Control de Accesos por Roles
- **Control de Accesos:** Integración de **Clerk** para el registro, inicio de sesión y recuperación de cuenta, sincronizando cada usuario con la colección `Usuario` mediante `clerkId`. Implementación de autenticación por roles (`admin`, `medico` y `cliente`), protección de rutas con el *proxy* y persistencia visual dinámica en la interfaz de usuario.

### [28/10/2026] - Optimización de Turnos, Servicios Fijos y Validación Inteligente de Agenda
- **Catálogo de Servicios y Costos Automáticos:** Restricción del motivo de consulta a opciones predefinidas (*Vacunación*, *Peluquería*, *Cirugía*) con asignación automática e imborrable de tarifas fijas.
- **Validación de Días No Laborables:** Incorporación de lógica frontend/backend para detectar automáticamente días no hábiles (domingos), bloqueando la reserva y emitiendo alertas preventivas.
- **Control de Franjas Horarias Dinámicas:** Automatización del selector de horarios para ocultar de manera inteligente aquellas franjas ya ocupadas en la misma fecha, eliminando solapamientos y errores de operador. En la base de datos se refuerza con un índice único parcial que impide dos turnos activos de un mismo médico en el mismo horario.

---

## 🔒 Derechos de Autor y Licencia

**Copyright © 2026 Zootec. Todos los derechos reservados.**

Este proyecto es software propietario. Queda prohibida su copia, distribución, modificación o atribución de autoría sin permiso expreso del titular. Consulta el archivo [LICENSE](LICENSE) para más detalles.