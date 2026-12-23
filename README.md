<div align="center">

# TARS Terminal Agent

**Terminal-Agent for Repos**

<p>
  <img src="https://img.shields.io/badge/runtime-Bun-000000?style=for-the-badge&logo=bun" alt="Bun" />
  <img src="https://img.shields.io/badge/language-TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/LLM-OpenAI-412991?style=for-the-badge&logo=openai&logoColor=white" alt="OpenAI" />
</p>

<p>
  A fast, safety-aware terminal agent for inspecting repositories, planning changes, and applying edits with the OpenAI Agents SDK.
</p>

</div>

---

## What is TARS?

TARS is a terminal-first coding assistant designed for repository work. It combines:

- **Streaming agent output** so you can follow progress in real time
- **Read-only and write-enabled modes** for different workflows
- **Tool approval prompts** for shell execution
- **Budget and turn limits** to keep runs bounded
- **Filesystem guardrails** that avoid sensitive paths like `.env` and `.git`

It is built with **Bun**, **TypeScript**, **Commander**, and **@openai/agents**.

---

## Features

| Capability | Description |
|---|---|
| `ask` mode | Read-only analysis of your project |
| `plan` mode | Produces a step-by-step implementation plan without editing |
| `agent` mode | Full coding workflow with safe file edits |
| Interactive chat | Persistent multi-turn sessions with slash commands |
| Streaming UI | Live output with spinner, formatting, and tool traces |
| Safety controls | Shell commands require approval; sensitive paths are blocked |
| Usage accounting | Reports turns, token usage, and estimated cost |

---

## Quick Start

### 1) Install dependencies

```bash
bun install
```

### 2) Configure your environment

Create a `.env` file with your OpenAI API key:

```bash
OPENAI_API_KEY=your_key_here
```

### 3) Run the CLI

```bash
bun run start
```

Or run the entrypoint directly:

```bash
bun index.ts
```

---

## Usage

### Show the banner

```bash
bun index.ts banner
```

### Health check

```bash
bun index.ts doctor
```

### Ask a question about the repository

```bash
bun index.ts ask "Where is the routing logic implemented?"
```

### Start an interactive chat session

```bash
bun index.ts chat
```

### Plan a change

```bash
bun index.ts run "Plan a refactor for the command parser" --mode plan
```

### Let the agent implement a task

```bash
bun index.ts run "Add a README section for local development"
```

### Verbose tracing

```bash
bun index.ts ask "Summarize the project structure" --verbose
```

### Chat session commands

Inside `chat`, you can use:

- `/help` to show available slash commands
- `/mode agent|ask|plan` to switch modes mid-session
- `/context` to show context and cost usage
- `/exit` to end the session

---

## CLI Reference

| Command | Purpose |
|---|---|
| `hello` | Prints a simple test message |
| `banner` | Displays the TARS banner |
| `doctor` | Verifies Bun and `OPENAI_API_KEY` |
| `ask <prompt>` | Ask questions in read-only mode |
| `chat` | Interactive chat session |
| `run <prompt>` | Execute a coding task |

### `run` mode options

| Flag | Description |
|---|---|
| `-m, --mode <mode>` | `agent`, `ask`, or `plan` |
| `-v, --verbose` | Show verbose stream events |

The `chat` command accepts the same `-m, --mode <mode>` and `-v, --verbose` flags.

---

## Architecture

TARS follows a simple, auditable execution pipeline:

```mermaid
flowchart LR
  A[CLI Prompt] --> B[Mode Resolver]
  B --> C[OpenAI Agent]
  C --> D[Streamed Reasoning + Tool Calls]
  D --> E[Message Renderer]
  D --> F[Read Tools]
  D --> G[Write Tools]
  G --> H[Filesystem / Shell]
  H --> D
```

### Tooling model

- **Read tools**: `Read`, `Glob`, `Grep`
- **Write tools**: patch-based file editing and shell execution
- **Approvals**: shell calls prompt for confirmation before execution

### Safety boundaries

- Read operations avoid dotfiles and `node_modules`
- Write operations refuse `.git` and `.env`-style paths
- Commands run with a sanitized environment
- Budget and turn limits prevent infinite sessions

---

## Default Runtime Settings

These values are currently defined in source code:

| Setting | Default |
|---|---|
| Model | `gpt-5.4-mini` |
| Max turns | `25` |
| Budget | `$2.00` |
| Effort | `medium` |

---

## Development Notes

- Entry point: `index.ts`
- CLI definition: `cli.ts`
- Agent orchestration: `agent/run-query.ts`
- Read-only tools: `agent/read-tools.ts`
- Write tools: `agent/write-tools.ts`
- UI helpers: `ui/*`

If you are extending the project, keep the following in mind:

1. Prefer small, composable tools.
2. Keep approval boundaries explicit.
3. Avoid broad filesystem access.
4. Preserve the streamed UX — it is part of the product.

---

## Environment Check

Use the built-in doctor command to verify the setup:

```bash
bun index.ts doctor
```

Expected output:

- Bun is up to date
- OpenAI API key is set

---

## License

No license has been specified in this repository yet. Add one if you plan to share or publish the project.
