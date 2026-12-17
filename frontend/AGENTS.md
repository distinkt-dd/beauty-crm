<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:project-docs -->

## Документация — единственный источник правды

Перед написанием или изменением кода сверяйся с официальной документацией, а не с памятью модели. Единственный источник правды для проекта:

- Next.js 16 (frontend): https://nextjs.org/docs и локальная документация установленной версии в `node_modules/next/dist/docs/` (в первую очередь `app/guides/authentication.md`, `app/guides/authentication-with-cache-components.md`, `app/api-reference/file-conventions/proxy.md`).
- NestJS (backend): https://docs.nestjs.com

<!-- END:project-docs -->
