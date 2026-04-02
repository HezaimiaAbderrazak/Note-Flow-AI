import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, notesTable, tagsTable, noteTagsTable } from "@workspace/db";
import { anthropic } from "@workspace/integrations-anthropic-ai";
import {
  AutoTagNoteParams,
  SummarizeNoteParams,
  ChatWithNotesBody,
} from "@workspace/api-zod";
import { logger } from "../../lib/logger";

const router: IRouter = Router();

const TAG_COLORS: Record<string, string> = {
  technology: "#3B82F6",
  work: "#8B5CF6",
  personal: "#10B981",
  ideas: "#F59E0B",
  research: "#EC4899",
  learning: "#06B6D4",
  health: "#22C55E",
  finance: "#EF4444",
  creative: "#A855F7",
  default: "#6366F1",
};

function getTagColor(tagName: string): string {
  const lower = tagName.toLowerCase();
  for (const [key, color] of Object.entries(TAG_COLORS)) {
    if (lower.includes(key)) return color;
  }
  return TAG_COLORS.default;
}

router.post("/ai/autotag/:id", async (req, res): Promise<void> => {
  const params = AutoTagNoteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const noteId = params.data.id;

  const noteRows = await db
    .select()
    .from(notesTable)
    .where(eq(notesTable.id, noteId))
    .limit(1);

  if (!noteRows[0]) {
    res.status(404).json({ error: "Note not found" });
    return;
  }

  const note = noteRows[0];
  const textContent = `${note.title}\n\n${note.content}`.trim();

  if (!textContent || textContent.length < 10) {
    const noteTags = await db
      .select({ tag: tagsTable })
      .from(noteTagsTable)
      .innerJoin(tagsTable, eq(noteTagsTable.tagId, tagsTable.id))
      .where(eq(noteTagsTable.noteId, noteId));
    res.json({ ...note, tags: noteTags.map((nt) => nt.tag) });
    return;
  }

  let tagNames: string[] = [];
  try {
    const response = await anthropic.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 8192,
      messages: [
        {
          role: "user",
          content: `Extract 3-5 concise topic tags from this note. Return ONLY a JSON array of lowercase strings, no explanation. Example: ["technology", "productivity", "ideas"]\n\nNote: "${textContent.slice(0, 1000)}"`,
        },
      ],
    });

    const text =
      response.content[0].type === "text" ? response.content[0].text : "[]";
    const match = text.match(/\[.*\]/s);
    if (match) {
      tagNames = JSON.parse(match[0]) as string[];
    }
  } catch (err) {
    logger.error({ err }, "Auto-tag AI call failed");
    tagNames = [];
  }

  for (const tagName of tagNames.slice(0, 5)) {
    const cleanName = tagName.toLowerCase().trim().slice(0, 30);
    if (!cleanName) continue;

    const existingTag = await db
      .select()
      .from(tagsTable)
      .where(eq(tagsTable.name, cleanName))
      .limit(1);

    let tagId: number;
    if (existingTag[0]) {
      tagId = existingTag[0].id;
    } else {
      const [newTag] = await db
        .insert(tagsTable)
        .values({ name: cleanName, color: getTagColor(cleanName), isAI: true })
        .returning();
      tagId = newTag.id;
    }

    const alreadyLinked = await db
      .select()
      .from(noteTagsTable)
      .where(
        sql`note_id = ${noteId} AND tag_id = ${tagId}`,
      )
      .limit(1);

    if (!alreadyLinked[0]) {
      await db.insert(noteTagsTable).values({ noteId, tagId });
    }
  }

  const noteTags = await db
    .select({ tag: tagsTable })
    .from(noteTagsTable)
    .innerJoin(tagsTable, eq(noteTagsTable.tagId, tagsTable.id))
    .where(eq(noteTagsTable.noteId, noteId));

  res.json({ ...note, tags: noteTags.map((nt) => nt.tag) });
});

router.post("/ai/summarize/:id", async (req, res): Promise<void> => {
  const params = SummarizeNoteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const noteId = params.data.id;

  const noteRows = await db
    .select()
    .from(notesTable)
    .where(eq(notesTable.id, noteId))
    .limit(1);

  if (!noteRows[0]) {
    res.status(404).json({ error: "Note not found" });
    return;
  }

  const note = noteRows[0];
  const textContent = `${note.title}\n\n${note.content}`.trim();

  if (!textContent || textContent.length < 20) {
    res.json({
      noteId,
      summary: "This note is too short to summarize.",
      bulletPoints: [],
    });
    return;
  }

  try {
    const response = await anthropic.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 8192,
      messages: [
        {
          role: "user",
          content: `Summarize this note with a one-sentence summary and 3 bullet points. Return ONLY valid JSON in this exact format: {"summary": "...", "bulletPoints": ["...", "...", "..."]}\n\nNote:\n${textContent.slice(0, 2000)}`,
        },
      ],
    });

    const text =
      response.content[0].type === "text" ? response.content[0].text : "";
    const match = text.match(/\{[\s\S]*\}/);
    if (match) {
      const parsed = JSON.parse(match[0]) as {
        summary: string;
        bulletPoints: string[];
      };
      res.json({
        noteId,
        summary: parsed.summary,
        bulletPoints: parsed.bulletPoints,
      });
      return;
    }
  } catch (err) {
    logger.error({ err }, "Summarize AI call failed");
  }

  res.json({
    noteId,
    summary: "Unable to generate summary.",
    bulletPoints: [],
  });
});

router.post("/ai/chat", async (req, res): Promise<void> => {
  const parsed = ChatWithNotesBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { query, conversationHistory } = parsed.data;

  const notes = await db
    .select()
    .from(notesTable)
    .where(eq(notesTable.isDeleted, false))
    .orderBy(sql`updated_at desc`)
    .limit(20);

  const notesContext = notes
    .map((n) => `[Note: "${n.title}"]\n${n.content}`)
    .join("\n\n---\n\n");

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  const history = (conversationHistory ?? []).map((m) => ({
    role: m.role as "user" | "assistant",
    content: m.content,
  }));

  const stream = anthropic.messages.stream({
    model: "claude-sonnet-4-6",
    max_tokens: 8192,
    system: `You are an intelligent assistant that helps users explore their personal notes. Answer questions based on the provided notes. Cite note titles inline when referencing them (e.g. "In your note 'Meeting Notes'..."). If the answer isn't in the notes, say so politely and offer to help with general knowledge. Be conversational and insightful.\n\nUSER'S NOTES:\n${notesContext}`,
    messages: [...history, { role: "user", content: query }],
  });

  for await (const event of stream) {
    if (
      event.type === "content_block_delta" &&
      event.delta.type === "text_delta"
    ) {
      res.write(`data: ${JSON.stringify({ content: event.delta.text })}\n\n`);
    }
  }

  res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
  res.end();
});

export default router;
