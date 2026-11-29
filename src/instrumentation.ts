export async function register() {
    if (process.env.NEXT_RUNTIME === "nodejs") {
        const { runSeedTipoAnimal } = await import("@/backend/scripts/seedTipoAnimal");
        const { runSeedServicio } = await import("@/backend/scripts/seedServicio");

        await runSeedTipoAnimal();
        await runSeedServicio();
    }
}