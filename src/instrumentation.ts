export async function register() {
    if (process.env.NEXT_RUNTIME === "nodejs") {
        const { runSeedTipoAnimal } = await import("@/backend/scripts/seedTipoAnimal");
        await runSeedTipoAnimal();
    }
}