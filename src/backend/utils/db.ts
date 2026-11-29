import mongoose, { ConnectOptions } from "mongoose";

declare global {
    var mongooseConnection: {
        conn: typeof mongoose | null;
        promise: Promise<typeof mongoose> | null;
    } | undefined;
}

const cached = global.mongooseConnection ??= {
    conn: null,
    promise: null
}

export async function conectDatabase() {
    // Si ya hay una conexión establecida y lista, la reutilizamos instantáneamente
    if (cached.conn && mongoose.connection.readyState === 1) {
        return {
            conn: cached.conn,
            client: mongoose.connection.getClient(),
            db: mongoose.connection.db
        };
    }

    if (!cached.promise) {
        const mongoUri = process.env.MONGODB_URI;
        if (!mongoUri) {
            throw new Error("🛑 MONGODB_URL no está definida en las variables de entorno.");
        }

        let finalUri = mongoUri;

        const hasDatabase = /\/[a-z]+(\?|$)/.test(finalUri);

        if (!hasDatabase) {
            const urlParts = finalUri.split("?");
            const baseUrl = urlParts[0].endsWith("/") ? urlParts[0] : `${urlParts[0]}/`;
            const queryString = urlParts[1] ? `?${urlParts[1]}` : "";

            finalUri = `${baseUrl}zootec${queryString}`;
        }

        const opts: ConnectOptions = {
            dbName: "zootec",
            bufferCommands: false,
            // Aumentamos el pool size para soportar mayor concurrencia 
            // (Nota: Ajusta según tu plan de MongoDB Atlas, ej: M10/M20 soportan miles)
            maxPoolSize: 20, // No exagerar en este numero porque solo sera peor, en lugar de ser mas rrapido.
            minPoolSize: 5,  // Mantiene conexiones tibias listas para los usuarios
            socketTimeoutMS: 45000, // Cierra sockets inactivos para liberar recursos
            serverSelectionTimeoutMS: 10000, // Falla rápido si Atlas no responde en 10s en vez de colgar el hilo,
            family: 4 // Fuerza IPv4 para evitar bloqueos de red/SSL en Vercel
        };

        cached.promise = mongoose.connect(finalUri, opts).then((mongooseInstance) => {
            return mongooseInstance;
        }).catch((error) => {
            // CRÍTICO: Si falla la conexión, limpiamos la promesa para evitar 
            // que el servidor quede bloqueado en estado "roto" permanentemente.
            cached.promise = null;
            throw error;
        });

    }

    try {
        cached.conn = await cached.promise;
    } catch (error) {
        cached.promise = null;
        throw error;
    }

    return {
        conn: cached.conn,
        client: mongoose.connection.getClient(),
        db: mongoose.connection.db
    };
}