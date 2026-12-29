# hotel-rate-comparator

Finds the cheapest hotel rate across two suppliers, using Temporal workflows.

> In progress. The project setup and mock suppliers are in place. The search workflow, search page and tests are not built yet.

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

## Mock suppliers

The backend serves two mock suppliers, `/supplierA/hotels` and `/supplierB/hotels`. Each returns a list of `hotelId`, `name` and `price` for a `city`:

```
http://localhost:3001/supplierA/hotels?city=Delhi
```

| City | Cheapest |
| --- | --- |
| Delhi | Supplier A (4200) |
| Mumbai | Supplier B (6500) |
| Goa | Tie (5000) |
| Any other city | No hotels |

Add `behavior` to simulate a problem, for example `/supplierA/hotels?city=Delhi&behavior=error`:

| Behavior | What happens |
| --- | --- |
| `normal` | Answers straight away (default) |
| `delay` | Answers after 2 seconds |
| `timeout` | Holds the request for 30 seconds |
| `empty` | Returns an empty list |
| `error` | Returns HTTP 500 |

To change a supplier's default, set `SUPPLIER_A_BEHAVIOR` or `SUPPLIER_B_BEHAVIOR` before starting the backend.

Prices are sample values per night and do not change with the dates.
