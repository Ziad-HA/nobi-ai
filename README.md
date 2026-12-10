# NOBI AI — Personal AI Command Center

NOBI AI is a personal operating system for managing projects, content, customer conversations, and development workflows from one place.

## Current foundation
- Arabic-first, RTL dashboard with responsive navigation.
- Overview cards for projects, content pipeline, tasks, and connected services.
- Clear integration states: services are not marked connected until OAuth/API setup is completed.
- Starter architecture prepared for a future Memory Core, AI orchestration, video workflow, social publishing, GitHub, and Vercel modules.

## Stack
- Next.js App Router
- React + TypeScript
- Plain CSS design system (keeps the first version lightweight)
- Lucide icons

## Run locally
```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Important
This is the initial UI foundation, not a fully connected automation agent yet. Social publishing, inbox access, persistent memory, AI generation, and repository actions require their respective official APIs, credentials, permissions, and server-side implementation. Never place API secrets in client-side code.

## Roadmap
1. Foundation dashboard and project workspace
2. Secure authentication and persistent Memory Core
3. ChatGPT export importer and project knowledge base
4. AI orchestrator and Egyptian-market research workflows
5. Video production pipeline
6. Instagram/TikTok integrations and approval center
7. Customer inbox, GitHub/Vercel tools, and portfolio builder
8. Audit logs, backups, quotas, and safety controls
