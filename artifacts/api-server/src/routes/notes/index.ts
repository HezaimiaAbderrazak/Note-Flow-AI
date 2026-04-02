import { Router, type IRouter } from "express";
import { eq, and, ilike, or, sql } from "drizzle-orm";
import { db, notesTable, tagsTable, noteTagsTable } from "@workspace/db";
import {
  ListNotesQueryParams,
  CreateNoteBody,
  GetNoteParams,
  UpdateNoteParams,
  UpdateNoteBody,
  DeleteNoteParams,
  PinNoteParams,
  ArchiveNoteParams,
  TrashNoteParams,
  RestoreNoteParams,
  UpdateNoteColorParams,
  UpdateNoteColorBody,
  AddTagToNoteParams,
  AddTagToNoteBody,
  RemoveTagFromNoteParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function getNoteWithTags(noteId: number) {
  const note = await db
    .select()
    .from(notesTable)
    .where(eq(notesTable.id, noteId))
    .limit(1);

  if (!note[0]) return null;

  const noteTags = await db
    .select({ tag: tagsTable })
    .from(noteTagsTable)
    .innerJoin(tagsTable, eq(noteTagsTable.tagId, tagsTable.id))
    .where(eq(noteTagsTable.noteId, noteId));

  return { ...note[0], tags: noteTags.map((nt) => nt.tag) };
}

router.get("/notes/stats", async (req, res): Promise<void> => {
  const [total, pinned, archived, trash, recentCount] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(notesTable)
      .where(
        and(eq(notesTable.isDeleted, false), eq(notesTable.isArchived, false)),
      ),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(notesTable)
      .where(
        and(
          eq(notesTable.isPinned, true),
          eq(notesTable.isDeleted, false),
          eq(notesTable.isArchived, false),
        ),
      ),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(notesTable)
      .where(
        and(
          eq(notesTable.isArchived, true),
          eq(notesTable.isDeleted, false),
        ),
      ),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(notesTable)
      .where(eq(notesTable.isDeleted, true)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(notesTable)
      .where(
        and(
          eq(notesTable.isDeleted, false),
          eq(notesTable.isArchived, false),
          sql`created_at > now() - interval '7 days'`,
        ),
      ),
  ]);

  const topTagsRaw = await db
    .select({
      name: tagsTable.name,
      color: tagsTable.color,
      count: sql<number>`count(*)::int`,
    })
    .from(noteTagsTable)
    .innerJoin(tagsTable, eq(noteTagsTable.tagId, tagsTable.id))
    .groupBy(tagsTable.id, tagsTable.name, tagsTable.color)
    .orderBy(sql`count(*) desc`)
    .limit(5);

  res.json({
    total: total[0]?.count ?? 0,
    pinned: pinned[0]?.count ?? 0,
    archived: archived[0]?.count ?? 0,
    trash: trash[0]?.count ?? 0,
    recentCount: recentCount[0]?.count ?? 0,
    topTags: topTagsRaw,
  });
});

router.get("/notes", async (req, res): Promise<void> => {
  const parsed = ListNotesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { filter, search, tagId } = parsed.data;

  let conditions = [];

  if (filter === "archived") {
    conditions.push(eq(notesTable.isArchived, true));
    conditions.push(eq(notesTable.isDeleted, false));
  } else if (filter === "trash") {
    conditions.push(eq(notesTable.isDeleted, true));
  } else if (filter === "pinned") {
    conditions.push(eq(notesTable.isPinned, true));
    conditions.push(eq(notesTable.isDeleted, false));
    conditions.push(eq(notesTable.isArchived, false));
  } else {
    conditions.push(eq(notesTable.isDeleted, false));
    conditions.push(eq(notesTable.isArchived, false));
  }

  if (search) {
    conditions.push(
      or(
        ilike(notesTable.title, `%${search}%`),
        ilike(notesTable.content, `%${search}%`),
      ),
    );
  }

  let baseQuery = db
    .select()
    .from(notesTable)
    .where(and(...conditions))
    .orderBy(sql`is_pinned desc, updated_at desc`);

  let notes = await baseQuery;

  if (tagId) {
    const noteIdsWithTag = await db
      .select({ noteId: noteTagsTable.noteId })
      .from(noteTagsTable)
      .where(eq(noteTagsTable.tagId, tagId));
    const ids = noteIdsWithTag.map((n) => n.noteId);
    notes = notes.filter((n) => ids.includes(n.id));
  }

  const notesWithTags = await Promise.all(
    notes.map(async (note) => {
      const noteTags = await db
        .select({ tag: tagsTable })
        .from(noteTagsTable)
        .innerJoin(tagsTable, eq(noteTagsTable.tagId, tagsTable.id))
        .where(eq(noteTagsTable.noteId, note.id));
      return { ...note, tags: noteTags.map((nt) => nt.tag) };
    }),
  );

  res.json(notesWithTags);
});

router.post("/notes", async (req, res): Promise<void> => {
  const parsed = CreateNoteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [note] = await db
    .insert(notesTable)
    .values({
      title: parsed.data.title,
      content: parsed.data.content,
      color: parsed.data.color ?? "#1E293B",
    })
    .returning();

  const result = await getNoteWithTags(note.id);
  res.status(201).json(result);
});

router.get("/notes/:id", async (req, res): Promise<void> => {
  const params = GetNoteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const note = await getNoteWithTags(params.data.id);
  if (!note) {
    res.status(404).json({ error: "Note not found" });
    return;
  }

  res.json(note);
});

router.patch("/notes/:id", async (req, res): Promise<void> => {
  const params = UpdateNoteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateNoteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.title !== undefined) updateData.title = parsed.data.title;
  if (parsed.data.content !== undefined) updateData.content = parsed.data.content;
  if (parsed.data.color !== undefined) updateData.color = parsed.data.color;

  if (Object.keys(updateData).length === 0) {
    const note = await getNoteWithTags(params.data.id);
    if (!note) {
      res.status(404).json({ error: "Note not found" });
      return;
    }
    res.json(note);
    return;
  }

  await db
    .update(notesTable)
    .set(updateData)
    .where(eq(notesTable.id, params.data.id));

  const note = await getNoteWithTags(params.data.id);
  if (!note) {
    res.status(404).json({ error: "Note not found" });
    return;
  }
  res.json(note);
});

router.delete("/notes/:id", async (req, res): Promise<void> => {
  const params = DeleteNoteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(notesTable)
    .where(eq(notesTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Note not found" });
    return;
  }

  res.sendStatus(204);
});

router.patch("/notes/:id/pin", async (req, res): Promise<void> => {
  const params = PinNoteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const existing = await db
    .select()
    .from(notesTable)
    .where(eq(notesTable.id, params.data.id))
    .limit(1);

  if (!existing[0]) {
    res.status(404).json({ error: "Note not found" });
    return;
  }

  await db
    .update(notesTable)
    .set({ isPinned: !existing[0].isPinned })
    .where(eq(notesTable.id, params.data.id));

  const note = await getNoteWithTags(params.data.id);
  res.json(note);
});

router.patch("/notes/:id/archive", async (req, res): Promise<void> => {
  const params = ArchiveNoteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const existing = await db
    .select()
    .from(notesTable)
    .where(eq(notesTable.id, params.data.id))
    .limit(1);

  if (!existing[0]) {
    res.status(404).json({ error: "Note not found" });
    return;
  }

  await db
    .update(notesTable)
    .set({ isArchived: !existing[0].isArchived })
    .where(eq(notesTable.id, params.data.id));

  const note = await getNoteWithTags(params.data.id);
  res.json(note);
});

router.patch("/notes/:id/trash", async (req, res): Promise<void> => {
  const params = TrashNoteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db
    .update(notesTable)
    .set({ isDeleted: true, isPinned: false })
    .where(eq(notesTable.id, params.data.id));

  const note = await getNoteWithTags(params.data.id);
  if (!note) {
    res.status(404).json({ error: "Note not found" });
    return;
  }
  res.json(note);
});

router.patch("/notes/:id/restore", async (req, res): Promise<void> => {
  const params = RestoreNoteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db
    .update(notesTable)
    .set({ isDeleted: false, isArchived: false })
    .where(eq(notesTable.id, params.data.id));

  const note = await getNoteWithTags(params.data.id);
  if (!note) {
    res.status(404).json({ error: "Note not found" });
    return;
  }
  res.json(note);
});

router.patch("/notes/:id/color", async (req, res): Promise<void> => {
  const params = UpdateNoteColorParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateNoteColorBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  await db
    .update(notesTable)
    .set({ color: parsed.data.color })
    .where(eq(notesTable.id, params.data.id));

  const note = await getNoteWithTags(params.data.id);
  if (!note) {
    res.status(404).json({ error: "Note not found" });
    return;
  }
  res.json(note);
});

router.post("/notes/:id/tags", async (req, res): Promise<void> => {
  const params = AddTagToNoteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = AddTagToNoteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const existing = await db
    .select()
    .from(noteTagsTable)
    .where(
      and(
        eq(noteTagsTable.noteId, params.data.id),
        eq(noteTagsTable.tagId, parsed.data.tagId),
      ),
    )
    .limit(1);

  if (!existing[0]) {
    await db.insert(noteTagsTable).values({
      noteId: params.data.id,
      tagId: parsed.data.tagId,
    });
  }

  const note = await getNoteWithTags(params.data.id);
  if (!note) {
    res.status(404).json({ error: "Note not found" });
    return;
  }
  res.json(note);
});

router.delete("/notes/:id/tags/:tagId", async (req, res): Promise<void> => {
  const params = RemoveTagFromNoteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db
    .delete(noteTagsTable)
    .where(
      and(
        eq(noteTagsTable.noteId, params.data.id),
        eq(noteTagsTable.tagId, params.data.tagId),
      ),
    );

  const note = await getNoteWithTags(params.data.id);
  if (!note) {
    res.status(404).json({ error: "Note not found" });
    return;
  }
  res.json(note);
});

export default router;
