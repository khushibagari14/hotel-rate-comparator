import type { SearchResult } from './api';

export type SearchState =
  | { status: 'idle' | 'loading' | 'cancelled' }
  | { status: 'error'; message: string }
  | { status: 'done'; result: SearchResult };

const formatPrice = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
}).format;

function Result({ result }: { result: SearchResult }) {
  return (
    <section className="card">
      {result.status === 'found' ? (
        <>
          <p className="label">Best rate</p>
          <h2>{result.hotel.name}</h2>
          <p className="price">
            {formatPrice(result.hotel.price)} <span>per night</span>
          </p>
          <p>Supplier {result.hotel.supplier}</p>
        </>
      ) : (
        <h2>{result.message}</h2>
      )}
      {result.unavailableSuppliers.length > 0 && (
        <p className="note">
          Supplier {result.unavailableSuppliers.join(' and ')} was unavailable, so this search left it
          out.
        </p>
      )}
    </section>
  );
}

export function SearchOutcome({ state }: { state: SearchState }) {
  return (
    <>
      <div role="status">
        {state.status === 'loading' && <p className="loading">Comparing rates…</p>}
        {state.status === 'cancelled' && <p>Search cancelled.</p>}
        {state.status === 'done' && <Result result={state.result} />}
      </div>
      <div role="alert">
        {state.status === 'error' && <p className="error">{state.message}</p>}
      </div>
    </>
  );
}
