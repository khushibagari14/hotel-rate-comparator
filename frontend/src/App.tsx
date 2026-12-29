import { useRef, useState, type FormEvent } from 'react';
import {
  searchHotels,
  supplierBehaviors,
  type SearchRequest,
  type SupplierBehavior,
  type SupplierId,
} from './api';
import hero from './assets/hero.svg';
import { cities } from './cities';
import { addDays, toIsoDate } from './dates';
import { SearchOutcome, type SearchState } from './SearchOutcome';

const SUPPLIERS: readonly SupplierId[] = ['A', 'B'];

const behaviorLabels: Record<SupplierBehavior, string> = {
  normal: 'Works normally',
  delay: 'Answers after 2 seconds',
  timeout: 'Takes too long',
  empty: 'Has no hotels',
  error: 'Fails',
};

export function App() {
  const [form, setForm] = useState<SearchRequest>({
    city: '',
    checkIn: '',
    checkOut: '',
    behaviors: { A: 'normal', B: 'normal' },
  });
  const [state, setState] = useState<SearchState>({ status: 'idle' });
  const activeSearch = useRef<AbortController | null>(null);

  const today = toIsoDate(new Date());
  const loading = state.status === 'loading';

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (loading) return;

    const controller = new AbortController();
    activeSearch.current = controller;
    setState({ status: 'loading' });
    try {
      const result = await searchHotels(form, controller.signal);
      setState({ status: 'done', city: form.city.trim(), result });
    } catch (error) {
      if (controller.signal.aborted) {
        setState({ status: 'cancelled' });
      } else {
        const message = error instanceof Error ? error.message : 'Something went wrong.';
        setState({ status: 'error', message });
      }
    }
  }

  return (
    <main>
      <header style={{ backgroundImage: `url("${hero}")` }}>
        <h1>Hotel Rate Comparator</h1>
        <p>Two suppliers, one search, the lower price.</p>
      </header>

      <form onSubmit={handleSubmit}>
        <fieldset disabled={loading}>
          <label>
            City
            <input
              name="city"
              list="cities"
              required
              maxLength={100}
              autoComplete="off"
              placeholder="Delhi, Mumbai or Goa"
              value={form.city}
              onChange={(event) => setForm({ ...form, city: event.target.value })}
            />
          </label>
          <datalist id="cities">
            {cities.map((city) => (
              <option key={city.name} value={city.name} />
            ))}
          </datalist>
          <label>
            Check-in date
            <input
              name="checkIn"
              type="date"
              required
              min={today}
              value={form.checkIn}
              onChange={(event) => setForm({ ...form, checkIn: event.target.value })}
            />
          </label>
          <label>
            Check-out date
            <input
              name="checkOut"
              type="date"
              required
              min={addDays(form.checkIn || today, 1)}
              value={form.checkOut}
              onChange={(event) => setForm({ ...form, checkOut: event.target.value })}
            />
          </label>

          <details className="wide">
            <summary>Demo options</summary>
            <p>Make a mock supplier misbehave to see how the search copes.</p>
            <div className="behaviors">
              {SUPPLIERS.map((supplier) => (
                <label key={supplier}>
                  Supplier {supplier}
                  <select
                    name={`behavior${supplier}`}
                    value={form.behaviors[supplier]}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        behaviors: {
                          ...form.behaviors,
                          [supplier]: event.target.value as SupplierBehavior,
                        },
                      })
                    }
                  >
                    {supplierBehaviors.map((behavior) => (
                      <option key={behavior} value={behavior}>
                        {behaviorLabels[behavior]}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </details>
        </fieldset>

        <div className="actions">
          <button type="submit" disabled={loading}>
            {loading ? 'Searching…' : 'Search'}
          </button>
          {loading && (
            <button
              type="button"
              className="secondary"
              onClick={() => activeSearch.current?.abort()}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <SearchOutcome state={state} />
    </main>
  );
}
