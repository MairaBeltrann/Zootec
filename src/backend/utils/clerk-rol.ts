import { clerkClient } from "@clerk/nextjs/server";
import type { RolUsuario } from "@/backend/types/global";

export async function sincronizarRolEnClerk(clerkId: string, rol: RolUsuario): Promise<void> {
    const client = await clerkClient();
    await client.users.updateUserMetadata(clerkId, {
        publicMetadata: {
            role: rol,
        },
    });
}