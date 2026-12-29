# hotel-rate-comparator

Finds the cheapest hotel rate across two suppliers, using Temporal workflows.

- **Frontend:** React and Vite, in `frontend`
- **Backend, mock suppliers and Temporal worker:** Node.js, Express and the Temporal TypeScript SDK, in `backend`
- **Tests:** Vitest and the Temporal test server, in `backend/tests`

A search goes from the page to `/api/search-hotels`, which starts a Temporal workflow. The workflow asks both suppliers in parallel and returns the cheapest hotel.

## Requirements

- Node.js 22.12 or newer
- Git
- [Temporal CLI](https://docs.temporal.io/cli) (Windows: `winget install Temporal.TemporalCLI`, then reopen your terminal and editor)

## Setup

```
git clone https://github.com/khushibagari14/hotel-rate-comparator.git
cd hotel-rate-comparator
npm install
```

If PowerShell blocks `npm` because running scripts is disabled, use `npm.cmd` instead in every command.

## Run

Start everything with `npm run dev`, or run each part in its own terminal:

| Command | What it starts | Address |
| --- | --- | --- |
| `npm run temporal` | Temporal dev server | http://localhost:8233 (web UI) |
| `npm run worker` | Temporal worker | |
| `npm run backend` | Backend API | http://localhost:3001 |
| `npm run frontend` | React page | http://localhost:3000 |

Then open http://localhost:3000, choose or type a city, pick your dates, and press Search. Delhi, Mumbai and Goa have hotels. **Cancel** stops a search partway through, and **Demo options** makes a supplier slow, empty or failing.

Run these commands from the project's root folder. Running `npm run dev` inside `frontend` starts only the page, so searches would fail.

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

To change a supplier's default, set `SUPPLIER_A_BEHAVIOR` or `SUPPLIER_B_BEHAVIOR` before starting the backend. This affects direct calls only, because the page always sends its own Demo options.

Prices are sample values per night and do not change with the dates. The page shows them in Indian rupees.

## Search workflow

The `searchHotels` workflow asks both suppliers in parallel and returns the cheapest hotel. Its code is in `backend/src/temporal`.

- A failed supplier call is tried up to 3 times. Rejected requests (HTTP 4xx) and malformed responses are not retried.
- Each supplier gets 5 seconds in total, including retries. After that its activity is cancelled and the search carries on without it.
- Supplier A wins a tie.
- If one supplier fails, the other's result is used, and the failed supplier is listed in `unavailableSuppliers`.
- If both suppliers fail, the workflow fails with `AllSuppliersFailed`.
- If no supplier that answered has hotels, the result is "No hotels found". This includes one supplier failing while the other is empty.
- Cancelling the workflow also cancels both supplier calls.

## Search endpoint

`POST /api/search-hotels` with a JSON body:

| Field | Meaning |
| --- | --- |
| `city` | City name, in any letter case |
| `checkIn` | `YYYY-MM-DD`, today or later on the backend's clock |
| `checkOut` | `YYYY-MM-DD`, after `checkIn` |
| `behaviors` | Optional, for demos: makes a mock supplier misbehave, such as `{"A": "error"}` |

With `npm run dev` running, try it from another terminal (PowerShell), using dates that are not in the past:

```powershell
Invoke-RestMethod http://localhost:3001/api/search-hotels -Method Post -ContentType application/json -Body '{"city":"Delhi","checkIn":"2027-01-10","checkOut":"2027-01-12"}'
```

A search that finds a hotel returns:

```json
{
  "status": "found",
  "hotel": { "hotelId": "A-DEL-1", "name": "Capital Grand", "price": 4200, "supplier": "A" },
  "unavailableSuppliers": []
}
```

If there are no hotels, `status` is `no-hotels` and `message` is "No hotels found". Errors return `{ "error": "..." }`:

| HTTP status | Reason |
| --- | --- |
| 400 | The city or dates are missing or invalid |
| 409 | The workflow was cancelled from outside, such as in the Temporal UI |
| 502 | Both suppliers failed |
| 503 | Temporal cannot be reached |
| 504 | The search took over 15 seconds, usually because no worker is running |

To cancel a search, close the request before it answers. The backend then cancels the workflow.

## Tests

```
npm test
```

This runs every test. Temporal does not need to be running, because the tests start their own server. The first run downloads it, so it needs an internet connection.

The files are in `backend/tests`:

| File | What it covers |
| --- | --- |
| `select-cheapest.test.ts` | Unit tests for picking the cheapest hotel |
| `validate-search.test.ts` | Unit tests for checking the city and dates |
| `search-workflow.test.ts` | Workflow tests for the 10 scenarios below |
| `suppliers.test.ts` | Every behavior of both mock suppliers |
| `search-endpoint.test.ts` | The endpoint, workflow and mock suppliers together |

The workflow tests are numbered to match these scenarios:

| # | Scenario | Expected |
| --- | --- | --- |
| 1 | Supplier A cheaper | A's result |
| 2 | Supplier B cheaper | B's result |
| 3 | Both return the same rate | Supplier A |
| 4 | Supplier A fails, B succeeds | B's result |
| 5 | Both fail | Error |
| 6 | One returns empty | The available result |
| 7 | Both return empty | "No hotels found" |
| 8 | One supplier takes over 5 seconds | It is cancelled, and the other result is used |
| 9 | Supplier A fails twice before success | A's result |
| 10 | User cancels mid-way | The workflow and both supplier calls stop |

## Assumptions

The assessment leaves these open, so this is what the app does:

- A search returns the single cheapest hotel, not a list from each supplier.
- The 5 seconds a supplier gets include its retries.
- If one supplier fails and the other has no hotels, the answer is "No hotels found", with the failed supplier named.
- Closing the request, which is what the page's Cancel button does, counts as the user cancelling.
- Prices are per night and in Indian rupees. The total for the stay is not calculated.

## Known limitations

- Hotels and prices are made up, and only Delhi, Mumbai and Goa have any. The dates are checked but do not affect prices or availability.
- Hotels are compared on price alone, without matching the same hotel across suppliers.
- The Temporal dev server keeps its data in memory, so workflow history is lost when it stops.
- The project is set up for local development. It has no deployment setup, sign-in or rate limiting.
- The `behavior` and `behaviors` options are for demos, and would need removing before real use.
- The page has no automated tests. It was checked by hand in a browser.
