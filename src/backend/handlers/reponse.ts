import { NextResponse } from "next/server";
import { PropsResponse } from "@/shared/types/response";

export default function sendApiResponse({
    status = 200,
    details,
    info,
}: PropsResponse): NextResponse {
    return NextResponse.json(
        {
            ...(details !== undefined && { details }),
            ...(info !== undefined && { info }),
        },
        { status }
    );
}