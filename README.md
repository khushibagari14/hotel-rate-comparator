# hotel-rate-comparator

Finds the cheapest hotel rate across two suppliers, using Temporal workflows.

> In progress. The project setup is in place. The suppliers, search workflow, search page and tests are not built yet.

## Requirements

- Node.js 22.12 or newer
- [Temporal CLI](https://docs.temporal.io/cli) (Windows: `winget install Temporal.TemporalCLI`)

## Setup

```
npm install
```

## Run

Start everything with `npm run dev`, or run each part in its own terminal:

| Command | What it starts | Address |
| --- | --- | --- |
| `npm run temporal` | Temporal dev server | http://localhost:8233 (web UI) |
| `npm run worker` | Temporal worker | |
| `npm run backend` | Backend API | http://localhost:3001 |
| `npm run frontend` | React page | http://localhost:3000 |

Check the types with `npm run typecheck`.
