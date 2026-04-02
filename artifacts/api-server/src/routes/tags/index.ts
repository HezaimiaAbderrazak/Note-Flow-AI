import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, tagsTable } from "@workspace/db";
import {
  CreateTagBody,
  DeleteTagParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/tags", async (_req, res): Promise<void> => {
  const tags = await db
    .select()
    .from(tagsTable)
    .orderBy(tagsTable.name);
  res.json(tags);
});

router.post("/tags", async (req, res): Promise<void> => {
  const parsed = CreateTagBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [tag] = await db
    .insert(tagsTable)
    .values({
      name: parsed.data.name,
      color: parsed.data.color ?? "#4F46E5",
      isAI: false,
    })
    .returning();

  res.status(201).json(tag);
});

router.delete("/tags/:id", async (req, res): Promise<void> => {
  const params = DeleteTagParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(tagsTable).where(eq(tagsTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
