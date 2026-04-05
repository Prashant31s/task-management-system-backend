import { z } from "zod";
import { TaskStatus } from "../entities/Task.js";
export const createTaskSchema = z.object({
    title: z.string().trim().min(1).max(120),
    description: z.string().trim().max(600).optional().nullable(),
    status: z.nativeEnum(TaskStatus).optional(),
});
export const updateTaskSchema = z
    .object({
    title: z.string().trim().min(1).max(120).optional(),
    description: z.string().trim().max(600).optional().nullable(),
    status: z.nativeEnum(TaskStatus).optional(),
})
    .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field is required",
});
export const tasksQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
    search: z.string().trim().max(120).optional(),
    status: z.nativeEnum(TaskStatus).optional(),
});
