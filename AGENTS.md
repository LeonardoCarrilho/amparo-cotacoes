# Instruções para qualquer agente (Codex, Gemini, Claude)

1. Leia as regras gerais em `C:\Users\leoca\Documents\second-brain\second-brain\AGENTS.md`.
2. Leia as regras e o contexto deste projeto em `C:\Users\leoca\Documents\second-brain\second-brain\Projetos\liga-teste-pratico\` (comece por `AGENTS.md` e `estado-atual.md`).
3. O material original do teste está em `material/`. Não o altere.

Registre o que fizer nas notas do projeto no Second Brain e no Diário. Nunca grave senhas ou tokens fora do `.env`.

**Registro por:** Jarvis | Claude Code | Anthropic | 16-12-2026

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
