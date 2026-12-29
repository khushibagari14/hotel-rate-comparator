import type { SearchResult } from './api';
import { findCity } from './cities';

export type SearchState =
  | { status: 'idle' | 'loading' | 'cancelled' }
  | { status: 'error'; message: string }
  | { status: 'done'; city: string; result: SearchResult };

const formatPrice = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
}).format;

function Result({ city, result }: { city: string; result: SearchResult }) {
  const knownCity = findCity(city);
  return (
    <section className="result">
      {result.status === 'found' && knownCity && <img src={knownCity.image} alt="" />}
      <div className="result-text">
        {result.status === 'found' ? (
          <>
            <p className="muted">Best rate in {knownCity?.name ?? city}</p>
            <h2>{result.hotel.name}</h2>
            <p className="price">
              {formatPrice(result.hotel.price)} <span className="muted">per night</span>
            </p>
            <p className="supplier">Supplier {result.hotel.supplier}</p>
          </>
        ) : (
          <>
            <h2>{result.message}</h2>
            <p className="muted">Try Delhi, Mumbai or Goa.</p>
          </>
        )}
        {result.unavailableSuppliers.length > 0 && (
          <p className="muted">
            Supplier {result.unavailableSuppliers.join(' and ')} was unavailable, so this search left
            it out.
          </p>
        )}
      </div>
    </section>
  );
}

export function SearchOutcome({ state }: { state: SearchState }) {
  return (
    <>
      <div role="status">
        {state.status === 'loading' && <p className="message">Comparing rates…</p>}
        {state.status === 'cancelled' && <p className="message">Search cancelled.</p>}
        {state.status === 'done' && <Result city={state.city} result={state.result} />}
      </div>
      <div role="alert">
        {state.status === 'error' && <p className="message error">{state.message}</p>}
      </div>
    </>
  );
}
