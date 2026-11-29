export async function register() {
    if (process.env.NEXT_RUNTIME === "nodejs") {
        const { runSeedTipoAnimal } = await import("@/backend/scripts/seedTipoAnimal");
        const { runSeedServicio } = await import("@/backend/scripts/seedServicio");
        const { runSeedSucursal } = await import("@/backend/scripts/seedSucursal");
        const { runSeedTipoProfesion } = await import("@/backend/scripts/seedTipoProfesion");

        await runSeedTipoAnimal();
        await runSeedServicio();
        await runSeedSucursal();
        await runSeedTipoProfesion();
    }
}