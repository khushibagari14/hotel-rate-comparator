# hotel-rate-comparator

Finds the cheapest hotel rate across two suppliers, using Temporal workflows.

> In progress. The mock suppliers and search workflow are in place. The search endpoint, search page and tests are not built yet.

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

## Search workflow

The `searchHotels` workflow asks both suppliers in parallel and returns the cheapest hotel. Its code is in `backend/src/temporal`.

- A failed supplier call is tried up to 3 times. Rejected requests (HTTP 4xx) and malformed responses are not retried.
- Each supplier gets 5 seconds in total, including retries. After that its activity is cancelled and the search carries on without it.
- Supplier A wins a tie.
- If one supplier fails, the other's result is used, and the failed supplier is listed in `unavailableSuppliers`.
- If both suppliers fail, the workflow fails with `AllSuppliersFailed`.
- If no supplier that answered has hotels, the result is "No hotels found". This includes one supplier failing while the other is empty.
- Cancelling the workflow also cancels both supplier calls.

With `npm run dev` running, start a search from another terminal (PowerShell):

```powershell
'{"city":"Delhi","checkIn":"2027-01-10","checkOut":"2027-01-12"}' | Out-File -Encoding ascii input.json
temporal workflow execute --type searchHotels --task-queue hotel-search --input-file input.json
```
