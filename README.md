# NOBI AI — Indie Hacker Workspace

NOBI is a small, private workspace for one independent builder. It keeps business projects, portfolio projects, tasks, decisions, and imported knowledge together without turning into a complicated company-management system.

## What is included

- **Overview:** a compact dashboard for project counts and open tasks.
- **Projects:** keep active businesses separate from portfolio and internal projects.
- **Tasks:** create, prioritize, schedule, and track work in a simple board or list.
- **Memory:** save project-linked notes and decisions.
- **Knowledge import:** import ChatGPT exports and supported documents into your own workspace.
- **Control center:** global search, today's tasks, activity history, recycle bin, and a downloadable JSON backup.
- **Growth suite:** Instagram/TikTok account registry, analytics empty state, content calendar, and content idea workspace.
- **Business operations:** project-scoped CRM, finance ledger, goals, operational insights, and JSON export.
- **Developer shortcuts:** direct links to the NOBI GitHub repository and Vercel dashboard.

## Project types

- **Businesses:** Da3wety and Albeen.
- **Portfolio:** STREET and UNSEEN — showcase projects, not operating businesses.
- **Internal:** NOBI AI itself.

Project type is stored in `projects.metadata.project_type`, so the classification does not need a separate database migration. Memory items and knowledge documents can be linked to a project through `project_id`.

## Stack

- Next.js App Router, React, and TypeScript.
- Supabase Auth and Postgres with row-level security.
- Client-side project/task/memory workflows.
- No OpenAI, Gemini, Groq, or other paid model API is required or called by the app.
- Social account records are not OAuth connections. Instagram/TikTok publishing and analytics remain unavailable until official developer apps, scopes, review, and secure server-side OAuth/token storage are configured.
- Operational insights are rule-based summaries of saved workspace data, not generated AI advice. Analytics never display fabricated platform metrics.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Next.js (usually `http://localhost:3000`).

## Environment

Copy `.env.example` to `.env.local` and fill in:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Never commit `.env.local` or expose a Supabase service-role key in browser code.

## Quality and privacy

- Keep row-level security enabled for all user-owned data.
- Keep Supabase secret/service-role keys server-side only.
- Require explicit confirmation for permanent deletion.
- Workspace backup is downloaded to the user's device; no paid cloud backup service is used.
- NOBI cannot read ChatGPT conversations unless the owner explicitly imports an export file.
- GitHub and Vercel are opened through direct dashboard links; the current UI does not claim to have a live API integration.

## Product direction

Keep NOBI focused on the two active businesses, keep portfolio work separate, and use project-scoped growth and operations tools. Extend platform integrations only through official APIs and explicit account authorization.
