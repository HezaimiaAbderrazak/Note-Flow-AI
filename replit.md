# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **AI**: Anthropic Claude (via Replit AI Integrations) - claude-sonnet-4-6 for chat/rag, claude-haiku-4-5 for tagging/summarization

## Artifacts

### NoteFlow AI (artifacts/noteflow-ai)
- React + Vite frontend at `/`
- Features: Masonry note board, rich text editor, AI auto-tagging, AI summarization, AI chat (RAG over notes), semantic search, note color coding, pinning, archiving, trash
- Dark-first design with indigo/navy palette

### API Server (artifacts/api-server)
- Express 5 server at `/api`
- Routes: /notes (CRUD + pin/archive/trash/restore/color/tags), /tags, /ai (autotag/summarize/chat), /anthropic/conversations

## Database Schema

- **notes**: id, title, content, color, is_pinned, is_archived, is_deleted, created_at, updated_at
- **tags**: id, name, color, is_ai, created_at
- **note_tags**: note_id, tag_id (junction table)
- **conversations**: id, title, created_at (for Anthropic chat)
- **messages**: id, conversation_id, role, content, created_at

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
