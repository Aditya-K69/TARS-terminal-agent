<div align="center">

# TARS Terminal Agent

**Terminal agent for repos**

<p>
  <img src="https://img.shields.io/badge/runtime-Bun-000000?style=for-the-badge&logo=bun" alt="Bun" />
  <img src="https://img.shields.io/badge/language-TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/LLM-OpenAI-412991?style=for-the-badge&logo=openai&logoColor=white" alt="OpenAI" />
</p>

<p>
  TARS is a fast, safety-aware terminal agent for inspecting repositories, planning changes, and applying edits with the OpenAI Agents SDK.
</p>

</div>

---

## README note

This README was created and updated by TARS itself.

## Overview

TARS is a terminal-first coding assistant built for working inside local repositories. It can:

- inspect your project in read-only mode,
- propose a plan before making changes,
- edit files with guarded write tools,
- prompt before shell execution,
- track turns, token usage, and estimated cost.

It is built with **Bun**, **TypeScript**, **Commander**, and **@openai/agents**.

---

## Installation

### Prerequisites

- **Bun 1.3.12 or newer**
- An **OpenAI API key**

### Install dependencies from source

```bash
bun install
```

### Run locally

You can start the CLI directly from the repository:

```bash
bun run start
```

Or run the entrypoint explicitly:

```bash
bun index.ts
```

### Optional local binary install

If you want a local binary in `~/.local/bin`, use the provided install script:

```bash
bun run install:local
```

After that, you can run:

```bash
tars
```

---

## Bring your own API key

TARS does **not** ship with an API key. You must provide your own OpenAI API key before using any command that talks to the model.

You can do that in either of these ways:

### Option 1: Set an environment variable

```bash
export OPENAI_API_KEY=your_key_here
```

### Option 2: Save it with the CLI

```bash
tars login
```

The `login` command saves the key in your local user config directory so you do not have to paste it every time.

To verify your setup:

```bash
tars doctor
```

---

## Usage

### Default interactive chat

```bash
tars
```

### Ask a question in read-only mode

```bash
tars ask "Where is the routing logic implemented?"
```

### Plan a change without editing files

```bash
tars run "Plan a refactor for the command parser" --mode plan
```

### Let the agent implement a task

```bash
tars run "Add a README section for local development"
```

### Show verbose stream events

```bash
tars ask "Summarize the project structure" --verbose
```

### Start chat in a specific mode

```bash
tars chat --mode ask
```

Inside `chat`, available slash commands include:

- `/help` — show available commands
- `/mode agent|ask|plan` — switch modes mid-session
- `/context` — show context and cost usage
- `/exit` — end the session

---

## CLI Reference

| Command        | Purpose                                          |
| -------------- | ------------------------------------------------ |
| `chat`         | Interactive chat session and the default command |
| `ask <prompt>` | Read-only analysis of your project               |
| `run <prompt>` | Execute a coding task                            |
| `login`        | Save your OpenAI API key locally                 |
| `doctor`       | Check that TARS is ready to use                  |

### `run` and `chat` options

| Flag                | Description                |
| ------------------- | -------------------------- |
| `-m, --mode <mode>` | `agent`, `ask`, or `plan`  |
| `-v, --verbose`     | Show verbose stream events |

---

## Features

| Capability       | Description                                                  |
| ---------------- | ------------------------------------------------------------ |
| `ask` mode       | Read-only analysis of your project                           |
| `plan` mode      | Produces a step-by-step implementation plan without editing  |
| `agent` mode     | Full coding workflow with safe file edits                    |
| Interactive chat | Persistent multi-turn sessions with slash commands           |
| Streaming UI     | Live output with spinner, formatting, and tool traces        |
| Safety controls  | Shell commands require approval; sensitive paths are blocked |
| Usage accounting | Reports turns, token usage, and estimated cost               |

---

## Current limitations

TARS is intentionally constrained so it stays safer to use in repositories. Current limitations include:

- **Requires your own OpenAI API key** — there is no built-in or shared key.
- **Local repository only** — it is designed for working against the files in your current project.
- **Tool approvals are required** — shell commands are not run silently.
- **Sensitive paths are blocked** — edits to `.git`, `.env`-style files, dotfiles, and `node_modules` are restricted.
- **Turn and budget caps apply** — long sessions can stop once the configured limits are reached.
- **Model context is finite** — very large repositories may require focused prompts and smaller tasks.
- **Bun is required** — the CLI depends on Bun rather than a generic Node-only runtime.

---

## Runtime defaults

These values are currently defined in source code:

| Setting   | Default        |
| --------- | -------------- |
| Model     | `gpt-5.4-mini` |
| Max turns | `25`           |
| Budget    | `$2.00`        |
| Effort    | `medium`       |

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

## Development notes

- Entry point: `index.ts`
- CLI definition: `cli.ts`
- Agent orchestration: `agent/run-query.ts`
- Read-only tools: `agent/read-tools.ts`
- Write tools: `agent/write-tools.ts`
- UI helpers: `ui/*`

---

## License

This repository is licensed under MIT as defined in `package.json`.

---
