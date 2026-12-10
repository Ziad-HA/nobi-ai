# NOBI — Indie Hacker Workspace

NOBI is a private workspace and source of truth for an independent builder. It stores projects, tasks, decisions, and imported knowledge. It is not an AI chatbot and does not call a hosted language model.

## Project types

- **Business:** Da3wety and Albeen — the two active ventures.
- **Portfolio:** STREET and UNSEEN — showcase projects, not operating businesses.
- **Internal:** NOBI — the personal workspace itself.

Project type is stored in the existing `projects.metadata` JSONB field as `project_type`, so this classification does not require a database migration. Memory items and knowledge documents remain linked through `project_id`, allowing the workspace to keep business and portfolio context separate.

## Architecture

- Next.js App Router, React, and TypeScript.
- Supabase Auth and Postgres with row-level security.
- Memory items, project-linked knowledge documents, tasks, and project metadata.
- No Gemini, Groq, or OpenAI API key is required or used by the application.
- ChatGPT is the external assistant the owner uses separately. A future MCP endpoint may expose carefully scoped workspace tools if the user's ChatGPT plan supports custom MCP apps.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Safety and privacy

- Keep Supabase secret/service-role keys server-side only.
- Keep row-level security enabled for all user data.
- Add read-only tools before write tools if an external integration is introduced.
- Require explicit confirmation for destructive or consequential writes.
- Never claim access to ChatGPT conversations unless the owner explicitly imports an export.

## Current direction

1. Keep Da3wety and Albeen as the only business ventures.
2. Keep STREET and UNSEEN in a separate portfolio category.
3. Treat NOBI as an internal workspace, not a customer-facing business.
4. Maintain memory and imported knowledge with project links.
5. Evaluate MCP only when the user's ChatGPT plan can connect a custom server without adding cost.
