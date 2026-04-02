import { pgTable, integer, primaryKey } from "drizzle-orm/pg-core";
import { notesTable } from "./notes";
import { tagsTable } from "./tags";

export const noteTagsTable = pgTable(
  "note_tags",
  {
    noteId: integer("note_id")
      .notNull()
      .references(() => notesTable.id, { onDelete: "cascade" }),
    tagId: integer("tag_id")
      .notNull()
      .references(() => tagsTable.id, { onDelete: "cascade" }),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.noteId, table.tagId] }),
  }),
);

export type NoteTag = typeof noteTagsTable.$inferSelect;
