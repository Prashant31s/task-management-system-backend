import { Router } from "express";
import { AppDataSource } from "../db/data-source.js";
import { Task, TaskStatus } from "../entities/Task.js";
import { User } from "../entities/User.js";
import { authGuard } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/httpError.js";
import { createTaskSchema, tasksQuerySchema, updateTaskSchema } from "../validators/taskValidators.js";
const router = Router();
const taskRepo = () => AppDataSource.getRepository(Task);
const userRepo = () => AppDataSource.getRepository(User);
router.use(authGuard);
router.get("/", asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const { page, limit, search, status } = tasksQuerySchema.parse(req.query);
    const query = taskRepo()
        .createQueryBuilder("task")
        .leftJoin("task.user", "user")
        .where("user.id = :userId", { userId })
        .orderBy("task.createdAt", "DESC")
        .skip((page - 1) * limit)
        .take(limit);
    if (status) {
        query.andWhere("task.status = :status", { status });
    }
    if (search) {
        query.andWhere("task.title LIKE :search", { search: `%${search}%` });
    }
    const [tasks, total] = await query.getManyAndCount();
    return res.json({
        data: tasks,
        meta: {
            page,
            limit,
            total,
            totalPages: Math.max(1, Math.ceil(total / limit)),
        },
    });
}));
router.post("/", asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const body = createTaskSchema.parse(req.body);
    const user = await userRepo().findOne({ where: { id: userId } });
    if (!user) {
        throw new HttpError(401, "User not found");
    }
    const task = await taskRepo().save({
        title: body.title,
        description: body.description ?? null,
        status: body.status ?? TaskStatus.PENDING,
        user,
    });
    return res.status(201).json(task);
}));
router.get("/:id", asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId)) {
        throw new HttpError(400, "Invalid task id");
    }
    const task = await taskRepo()
        .createQueryBuilder("task")
        .leftJoin("task.user", "user")
        .where("task.id = :taskId", { taskId })
        .andWhere("user.id = :userId", { userId })
        .getOne();
    if (!task) {
        throw new HttpError(404, "Task not found");
    }
    return res.json(task);
}));
router.patch("/:id", asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const taskId = Number(req.params.id);
    const body = updateTaskSchema.parse(req.body);
    if (!Number.isInteger(taskId)) {
        throw new HttpError(400, "Invalid task id");
    }
    const task = await taskRepo()
        .createQueryBuilder("task")
        .leftJoinAndSelect("task.user", "user")
        .where("task.id = :taskId", { taskId })
        .andWhere("user.id = :userId", { userId })
        .getOne();
    if (!task) {
        throw new HttpError(404, "Task not found");
    }
    task.title = body.title ?? task.title;
    task.description = body.description !== undefined ? body.description : task.description;
    task.status = body.status ?? task.status;
    const updated = await taskRepo().save(task);
    return res.json(updated);
}));
router.delete("/:id", asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId)) {
        throw new HttpError(400, "Invalid task id");
    }
    const task = await taskRepo()
        .createQueryBuilder("task")
        .leftJoinAndSelect("task.user", "user")
        .where("task.id = :taskId", { taskId })
        .andWhere("user.id = :userId", { userId })
        .getOne();
    if (!task) {
        throw new HttpError(404, "Task not found");
    }
    await taskRepo().remove(task);
    return res.status(204).send();
}));
router.patch("/:id/toggle", asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId)) {
        throw new HttpError(400, "Invalid task id");
    }
    const task = await taskRepo()
        .createQueryBuilder("task")
        .leftJoinAndSelect("task.user", "user")
        .where("task.id = :taskId", { taskId })
        .andWhere("user.id = :userId", { userId })
        .getOne();
    if (!task) {
        throw new HttpError(404, "Task not found");
    }
    task.status = task.status === TaskStatus.PENDING ? TaskStatus.COMPLETED : TaskStatus.PENDING;
    const updated = await taskRepo().save(task);
    return res.json(updated);
}));
export default router;
