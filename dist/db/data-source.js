import "reflect-metadata";
import { DataSource } from "typeorm";
import { env } from "../config/env.js";
import { User } from "../entities/User.js";
import { Task } from "../entities/Task.js";
import { RefreshToken } from "../entities/RefreshToken.js";
export const AppDataSource = new DataSource({
    type: "sqlite",
    database: env.databasePath,
    entities: [User, Task, RefreshToken],
    synchronize: true,
    logging: false,
});
