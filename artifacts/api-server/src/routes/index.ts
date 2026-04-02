import { Router, type IRouter } from "express";
import healthRouter from "./health";
import notesRouter from "./notes";
import tagsRouter from "./tags";
import aiRouter from "./ai";
import anthropicRouter from "./anthropic";

const router: IRouter = Router();

router.use(healthRouter);
router.use(notesRouter);
router.use(tagsRouter);
router.use(aiRouter);
router.use(anthropicRouter);

export default router;
