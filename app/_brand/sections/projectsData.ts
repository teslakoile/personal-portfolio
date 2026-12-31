/**
 * The projects, in the order the site shows them. The landing page shows the
 * first six, so those are the strongest and the most varied: each covers a
 * different kind of work. The rest run from the strongest AI work to the
 * smallest tools. Confidential client work stays off this list (and so out of
 * KYLLM).
 *
 * Each card has two paragraphs, `about` for users and `tech` for engineers,
 * written to Kyle's project-description pattern (he approved all 13 on
 * 2026-12-31). The facts come from each project's own repo. No year and no
 * role. A project carries as many `tags` as fit it (Title Case).
 *
 * Zervo, VSenses, Leafmark, Armada, Canopy, Math Tutor, Claude Code Mods,
 * Mise, and Speedreader have private repos: never link their source. Link the
 * live app, store page, or artifact where there is one. Armada, Canopy, Math
 * Tutor, and Claude Code Mods have no public page, so they have no link. A
 * site link is labelled with the project's name and shows its favicon (the
 * mark); a store link is labelled "Chrome Extension".
 *
 * Armada extends Rakazo (Apache-2.0), so its card credits it.
 *
 * `mark` is the project's own logo from its repo (public/projects/marks), or
 * the platform it is built for (Huly). Math Tutor and Claude Code Mods have no
 * logo, so theirs is empty; the cards show no mark when covers are on.
 */

export type Project = {
  name: string;
  tags: string[];
  /** what it does and what is unique about it */
  about: string;
  /** the interesting engineering behind it */
  tech: string;
  stack: string[];
  mark: string;
  /** the mark is a full app icon that fills its tile, rather than a symbol set inside it */
  markFill?: boolean;
  links?: { label: string; href: string }[];
};

export const PROJECTS: Project[] = [
  {
    name: "Zervo",
    tags: ["Product", "Healthcare", "AI Assistants"],
    about: "Zervo is a web-based hospital information system (HIS) with a built-in AI assistant. It's built to streamline hospital and clinic operations end to end, from patient registration and clinical care to pharmacy, billing, accounting, and more.",
    tech: "The platform is multi-tenant and hosted on AWS, with a FastAPI backend, a Next.js frontend, and Terraform infrastructure. Its AI layer is built on the OpenAI API, with tool calling, text-to-SQL, document extraction, and speech-to-text. For data privacy compliance, the platform uses tenant isolation, role-based access control, audit logging, and data minimization.",
    stack: ["FastAPI", "PostgreSQL", "Next.js", "Terraform", "AWS"],
    mark: "zervo.png", markFill: true,
    links: [{ label: "Zervo", href: "https://app.zervo.tech/" }],
  },
  {
    name: "Wishlist",
    tags: ["Product", "Chrome Extension", "MCP", "On-Device AI"],
    about: "Wishlist is a gift list app that helps friends and family give each other what they want without spoiling the surprise. You can reserve gifts in secret, ask questions with anonymous nudges, share sizes with a private circle, plan events in groups, get AI gift ideas, and more. It also has a Chrome extension for saving items from any shop and an MCP server for Claude, ChatGPT, and Codex.",
    tech: "The codebase is split into a Next.js frontend, a FastAPI backend, an MCP server, and Terraform infrastructure. It's hosted on Google Cloud Run, with a PostgreSQL database on Neon. There's also an interesting feature that generates gift ideas in the browser, using local LLMs (Gemma and Llama) on WebGPU.",
    stack: ["Next.js", "FastAPI", "PostgreSQL", "MCP", "GCP"],
    mark: "wishlist.png", markFill: true,
    links: [
      { label: "Wishlist", href: "https://wishlist.fit" },
      { label: "Chrome Extension", href: "https://chromewebstore.google.com/detail/wishlist/cilhnoblcgdacbfgkailhhohkacjholg" },
      { label: "MCP on GitHub", href: "https://github.com/teslakoile/wishlist-mcp" },
    ],
  },
  {
    name: "Armada",
    tags: ["Product", "AI Agents", "Voice AI"],
    about: "Armada is a multi-agent platform where always-on AI agents work together as a team. Each agent has its own memory and sandboxed computer, holds voice and phone calls, delegates work to other agents in group chats, runs scheduled routines, follows a shared team wiki, and more.",
    tech: "Armada is built with TypeScript, React, Hono, Graphile Worker, Prisma, and PostgreSQL. Its agents run on the Pi runtime, using Claude and GPT models, MCP tools, and Docker containers as their computers. It extends Rakazo, an open-source agent platform, with voice calls on GPT-Live over WebRTC, phone calls through Twilio, a team wiki, and a redesigned interface.",
    stack: ["TypeScript", "React", "Hono", "PostgreSQL", "Prisma", "Docker", "Claude", "OpenAI API", "MCP", "WebRTC", "Twilio"],
    mark: "armada.png",
  },
  {
    name: "VSenses",
    tags: ["Product", "Wellness", "Operations"],
    about: "VSenses is a web-based spa management system with a built-in client portal. Clients book online and fill in intake forms on their phones, while staff manage the schedule, checkout, packages, therapist commissions, daily cash counts, and more.",
    tech: "The platform has a FastAPI backend, a Next.js frontend, and Terraform infrastructure. It runs on Google Cloud, using Cloud Run, Cloud SQL, Cloud Storage, and Identity Platform.",
    stack: ["FastAPI", "PostgreSQL", "Next.js", "Terraform", "GCP"],
    mark: "vsenses.png",
    links: [{ label: "VSenses", href: "https://app.vsensesmassage.com/" }],
  },
  {
    name: "Canopy",
    tags: ["AI Assistants", "RAG", "Productivity"],
    about: "Canopy is a personal knowledge base that answers questions from your bookmarks, with citations to the saved pages. It indexes the full text of pages and PDFs, searches by meaning as well as keyword, shows the retrieval steps behind each answer, flags pages it couldn't read, and more. It also has a command-line tool and syncs new bookmarks from Leafmark.",
    tech: "Canopy is built with FastAPI and runs on Google Cloud Run, with Cloud Tasks for indexing and PostgreSQL on Neon. Its retrieval is built on Gemini embeddings and pgvector, with hybrid keyword search, reciprocal rank fusion, and LLM reranking.",
    stack: ["FastAPI", "PostgreSQL", "Gemini", "Cloud Run"],
    mark: "canopy.png",
  },
  {
    name: "Claude Code Mods",
    tags: ["Developer Tool", "Coding Agents"],
    about: "Claude Code Mods is an observability toolkit for Claude Code, Anthropic's coding agent, built for long-running sessions. Separate modules track the live plan, context window and prompt cache, subagents, background processes, Git worktrees, and more.",
    tech: "The toolkit is written in TypeScript on Claude Code's plugin API, with hooks into session, turn, and tool events. It uses a custom tool for live plans, token usage for context forecasts, tmux for background processes, and Git and the GitHub CLI for worktrees. It has separate views for the desktop app and the terminal.",
    stack: ["TypeScript", "Claude Code"],
    mark: "",
  },
  {
    name: "Math Tutor",
    tags: ["Prototype", "Education", "Voice AI"],
    about: "Math Tutor is a real-time AI tutor that teaches elementary math over a video call, with a lip-synced avatar and a digital chalkboard. It works through problems step by step, draws visual models such as fraction bars, number lines, and long division, and reads handwritten work held up to the camera.",
    tech: "The tutor is built on Gemini Live, with streamed voice, tool calling for the chalkboard, and a sliding context window. AvatarForcing, running on MLX, animates the avatar from the tutor's voice in real time. Apple's Vision framework detects when the student holds up written work. The prototype's Python server runs locally on a Mac.",
    stack: ["Python", "Gemini", "MLX", "JavaScript"],
    mark: "",
  },
  {
    name: "Leafmark",
    tags: ["Chrome Extension", "LLM Classification", "Productivity"],
    about: "Leafmark is a Chrome extension that automates bookmark management with AI classification. It files new bookmarks into your folders, holds low-confidence ones for review, adapts to your rules and corrections, and cleans up old collections with bulk re-filing, duplicate and dead link detection, and more.",
    tech: "The extension is vanilla JavaScript on Manifest V3, with no backend. Classification is built on TypeSafe's Jev model through OpenRouter, with a local rules engine, confidence-based routing, and few-shot examples from recent corrections.",
    stack: ["JavaScript", "OpenRouter"],
    mark: "leafmark.png",
    links: [{ label: "Chrome Extension", href: "https://chromewebstore.google.com/detail/leafmark-%E2%80%93-auto-file-your/igdkdjfkclalhohbmeacfafodbibfnkh" }],
  },
  {
    name: "Flee the Faculty",
    tags: ["Game", "Education", "Voice AI"],
    about: "Flee the Faculty is a browser-based educational game where players learn by teaching their classmates out loud. Players can generate a classroom from a worksheet or topic, take the AI teacher's lesson, and correct each classmate's misconceptions before a final test decides who is rescued.",
    tech: "The game has a Unity WebGL client and a FastAPI backend. The backend runs on Google Cloud Run, with Firestore for storage. Its classrooms, lessons, and scoring are built on Gemini through Vertex AI, using Google ADK agents, structured output, and Google Search grounding.",
    stack: ["FastAPI", "Gemini", "Vertex AI", "Cloud Run", "Unity"],
    mark: "flee-the-faculty.png",
    links: [{ label: "itch.io", href: "https://uhan.itch.io/flee-the-faculty" }, { label: "GitHub", href: "https://github.com/Uhan7/Flee-the-Faculty" }],
  },
  {
    name: "huly-cli",
    tags: ["Developer Tool", "CLI", "Open Source"],
    about: "huly-cli is a command-line client for the Huly project management platform, built for both people and coding agents. It handles issues, documents, milestones, components, labels, and more, with full-text search, Markdown editing, and JSON output for scripting. It also has an agent skill for setting up and using the CLI.",
    tech: "The CLI is built with Python, using Typer, HTTPX, Rich, and Pydantic. It reads and writes rich text through Huly's Collaborator RPC, with a custom converter between Markdown and ProseMirror JSON. It's published on PyPI and as a Docker image.",
    stack: ["Python", "PyPI"],
    mark: "huly.svg",
    links: [{ label: "PyPI", href: "https://pypi.org/project/huly-cli/" }, { label: "GitHub", href: "https://github.com/teslakoile/huly-cli" }],
  },
  {
    name: "Mise",
    tags: ["Cooking", "Scheduling"],
    about: "Mise is a recipe app that turns each dish into a process chart and a timed cooking schedule. Cooks can import recipes from photos or text, adjust them with plain-language edits, match them against their pantry, and follow a one-cook timeline that fits prep into idle time and flags the steps that would delay dinner. It also has a Claude Code skill that imports recipes from saved links.",
    tech: "Mise is built with vanilla JavaScript and published as a Claude artifact, using the artifact's database, file storage, and in-page Claude calls. Its scheduler is built on the critical path method, with longest-path priority, gap filling, and slack from a backward pass.",
    stack: ["JavaScript", "Claude"],
    mark: "mise.png",
    links: [{ label: "Claude Artifact", href: "https://claude.ai/artifact/6GijUauQG7d1tSYfCyfxk6" }],
  },
  {
    name: "Vocabulary",
    tags: ["Web App", "Education", "Open Source"],
    about: "Vocabulary is a spaced repetition app for professional English that teaches correct usage as well as meaning. It tests each sense of a word with four question types, explains when the word is the wrong choice, works offline, sends a daily review notification, and more. It also has a Claude Code skill that drafts definitions and quiz options for new words.",
    tech: "The app is a React PWA with a TypeScript API, both served by one Cloudflare Worker with a D1 database. Its scheduling is built on FSRS, with the same code running in the browser and the Worker. To work offline, it caches the deck in IndexedDB and queues answers until it can sync.",
    stack: ["React", "TypeScript", "Cloudflare Workers"],
    mark: "vocabulary.png",
    links: [{ label: "GitHub", href: "https://github.com/teslakoile/vocabulary" }],
  },
  {
    name: "Speedreader",
    tags: ["Web App", "Productivity"],
    about: "Speedreader is a speed reading app that uses rapid serial visual presentation (RSVP) to show text one word at a time, with a highlighted focal letter. It imports web articles, PDFs, and photos of printed pages, adapts its pace to word length and punctuation, and runs at 100 to 1,000 words per minute.",
    tech: "The app is a React progressive web app, written in TypeScript and built with Vite. It has one serverless function that imports web pages. PDF and photo import run in the browser, using PDF.js for text extraction and Tesseract.js for OCR.",
    stack: ["React", "TypeScript", "PDF.js", "Tesseract.js"],
    mark: "speedreader.png",
    links: [{ label: "Live App", href: "https://speed-reader-phi.vercel.app/" }],
  },
];
