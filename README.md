# ShadowTalk AI

> **ChatGPT answers. ShadowTalk executes.**

**Think AI. Think ShadowTalk.**

**The agentic AI workspace built for people who refuse to rent intelligence.**

One sentence in. Thirty tools out. Missions that run while you think. Vault, BYOK, and optional on-device models when the cloud isn't good enough. **Web · PWA · Desktop** — same power, your keys, your bill, your pace.

Legacy AI was designed to **capture** you. This repo is the full stack that lets you **command** it: React + Supabase edge functions, Mission Control, Stealth Vault, and an admin plane that ships updates to every user without a support ticket.

| You feel this | ShadowTalk is the answer |
|---------------|--------------------------|
| Five tabs, zero shipped work | **One workspace** — chat, research, code, decks, agents |
| Paywalls and policy whiplash | **BYOK** — Gemini, OpenRouter, Kimi on *your* terms |
| "We'll be back soon" outages | **Offline tiers** — SmolLM + Gemma when you need air gap |
| Another chat thread | **Mission Control** — multi-step runs you approve |

**[Launch workspace →](https://www.shadowtalk-ai.com/chatbot)** · **[Marketing site](https://www.shadowtalk-ai.com/home)** · [Repository](https://github.com/zain836/shadowtalk-ai-903ca615)

**Full documentation index:** [DOCUMENTATION.md](./DOCUMENTATION.md)

<sub>**GitHub About (paste):** *The AI workspace that executes—not just chats. Mission Control, 30+ tools, BYOK, Stealth Vault, offline Gemma/SmolLM, PWA + desktop. Your keys. Your data. Your pace.*</sub>

---

## Why people switch

| Others | ShadowTalk |
|--------|------------|
| Single-thread chat | **Mission Control** — multi-step autonomous runs |
| Manual tool hopping | **30+ tools** from natural language |
| Cloud-only | **Vault, BYOK, optional on-device Gemma** |
| Browser tab | **Desktop app** with native files & notifications |
| Platform credits only | **Your API keys** — Gemini, , Kimi |

| You get | What that means |
|--------|------------------|
| **Workspace-first** | Opening the site goes straight to **`/chatbot`** — no boot splash |
| **Persistent session** | Return visits stay signed in (anonymous or linked account) |
| **One workspace** | Chat, research, code, images, presentations, missions |
| **Privacy by design** | BYOK, optional local inference, stealth tooling |

---

## URLs (current)

| URL | Purpose |
|-----|---------|
| `/` | Redirects to `/chatbot` |
| `/chatbot` | **Main AI workspace** |
| `/home` | Marketing landing |
| `/pricing` | Plans & billing |
| `/docs` | User documentation |
| `/ide` | Personal IDE + App Builder output |

See [Detailed Documentation/11-complete-route-reference.md](./Detailed%20Documentation/11-complete-route-reference.md) for every route.

---

## What ShadowTalk is

- **Neural chat** — personalities, modes, tool orchestration, marketplace agents.
- **Mission Control** — autonomous workflows with human approval gates.
- **IDE & App Builder** — multi-file projects from chat (`/ide`).
- **BYOK** — route chat through your providers when configured.
- **Offline paths** — SmolLM / Gemma + hardware-aware local vs cloud routing.

**Stack:** React · Vite · TypeScript · Supabase · Tailwind · shadcn/ui · PWA · Electron (desktop).

---

## Start in 60 seconds

```bash
git clone https://github.com/zain836/shadowtalk-ai-903ca615.git
cd shadowtalk-ai-903ca615
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) — you land on **`/chatbot`**. Marketing page: [http://localhost:5173/home](http://localhost:5173/home).

### Environment

`.env` / `.env.local`:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-anon-key
```

Enable **Anonymous sign-ins** in Supabase Auth for Gemini-style auto session on first visit.

### Desktop

```bash
npm run build
npm run desktop:make
```

See [DESKTOP.md](./DESKTOP.md). Offline models: [OFFLINE.md](./OFFLINE.md).

Desktop does **not** require Lovable Cloud. Run with `VITE_LOCAL_FIRST=1` to build/run in standalone/offline-first mode.

---

## For developers

```bash
npm run build
npm test
```

| Area | Path |
|------|------|
| Routes | `src/App.tsx` |
| Chat | `src/pages/ChatbotPage.tsx` |
| Auth | `src/lib/persistentAuth.ts`, `src/components/AuthProvider.tsx` |
| Edge functions | `supabase/functions/` |
| Engineering docs | `Detailed Documentation/` |
| Doc hub | [DOCUMENTATION.md](./DOCUMENTATION.md) |

**Deploy:** run migrations, deploy `chat` and related functions; set secrets in Supabase — never commit keys.

---

## Documentation

| Doc | Description |
|-----|-------------|
| [DOCUMENTATION.md](./DOCUMENTATION.md) | Master index |
| [Detailed Documentation/](./Detailed%20Documentation/README.md) | Engineering series (performance, WebGPU, marketplace, IDE, UX) |
| [RELEASE.md](./RELEASE.md) | Release checklist |
| [OFFLINE.md](./OFFLINE.md) | Offline tiers A/B/C |
| [DESKTOP.md](./DESKTOP.md) | Native desktop |

---

## Links

- **Workspace:** https://www.shadowtalk-ai.com/chatbot
- **Home:** https://www.shadowtalk-ai.com/home
- **Docs:** https://www.shadowtalk-ai.com/docs

---

*ShadowTalk AI · Private repo. Contact the maintainer for licensing.*

**Think AI. Think ShadowTalk.**
