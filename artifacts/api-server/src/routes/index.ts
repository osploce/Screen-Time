import { Router, type IRouter } from "express";
import healthRouter from "./health";
import childrenRouter from "./children";
import tasksRouter from "./tasks";
import entriesRouter from "./entries";
import summaryRouter from "./summary";
import authRouter from "./auth";

const router: IRouter = Router();

router.use(authRouter);
router.use(healthRouter);
router.use(childrenRouter);
router.use(tasksRouter);
router.use(entriesRouter);
router.use(summaryRouter);

export default router;
