import { NextResponse } from "next/server";
import sendApiResponse from "@/backend/handlers/reponse";
import { PropsResponse } from "@/shared/types/response";
import { conectDatabase } from "@/backend/utils/db";

interface IApiRequest {
    processRequest: () => Promise<PropsResponse>;
    route?: string;
    method?: string;
}

export async function handleApiRequest(props: IApiRequest): Promise<NextResponse> {
    const { processRequest, route, method = "GET" } = props;

    try {
        await conectDatabase();

        const result = await processRequest();
        return sendApiResponse(result);
    } catch (error: any) {
        if (error?.code === 11000) {
            return sendApiResponse({
                status: 400,
                info: { message: "Registro duplicado" },
            });
        }

        if (error?.name === "ValidationError") {
            return sendApiResponse({
                status: 400,
                info: { message: error.message },
            });
        }

        console.error(`Error en ${method ?? ""} ${route ?? ""}:`, error);
        return sendApiResponse({
            status: 500,
            info: { message: "Error interno del servidor" },
        });
    }
}