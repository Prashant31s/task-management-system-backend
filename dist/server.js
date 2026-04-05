import { app } from "./app.js";
import { env } from "./config/env.js";
import { AppDataSource } from "./db/data-source.js";
let server;
const shutdown = () => {
    if (!server) {
        process.exit(0);
    }
    server.close(async () => {
        if (AppDataSource.isInitialized) {
            await AppDataSource.destroy();
        }
        process.exit(0);
    });
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
const start = async () => {
    await AppDataSource.initialize();
    server = app.listen(env.port, () => {
        console.log(`API listening on http://localhost:${env.port}`);
    });
};
start().catch((error) => {
    console.error("Failed to start server", error);
    process.exit(1);
});
