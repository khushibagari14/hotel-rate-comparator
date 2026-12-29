import { useRef, useState, type KeyboardEvent } from 'react';
import { cities } from './cities';

interface CityFieldProps {
  value: string;
  onChange: (city: string) => void;
}

/** A text field that also suggests cities. Any other city can still be typed. */
export function CityField({ value, onChange }: CityFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  // The arrow lists every city, while typing narrows the list down.
  const [filtering, setFiltering] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const typed = value.trim().toLowerCase();
  const options = filtering
    ? cities.filter((city) => city.name.toLowerCase().includes(typed))
    : cities;
  const expanded = open && options.length > 0;

  function show(filter: boolean) {
    setFiltering(filter);
    setActiveIndex(-1);
    setOpen(true);
  }

  function choose(city: string) {
    onChange(city);
    setOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!expanded) {
        show(false);
        return;
      }
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const from = activeIndex === -1 && step === -1 ? 0 : activeIndex;
      setActiveIndex((from + step + options.length) % options.length);
    } else if (event.key === 'Enter' && expanded && options[activeIndex]) {
      // Choose the highlighted city instead of submitting the form.
      event.preventDefault();
      choose(options[activeIndex].name);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div className="field">
      <label htmlFor="city">City</label>
      <div className="combobox">
        <input
          ref={input}
          id="city"
          name="city"
          required
          maxLength={100}
          autoComplete="off"
          placeholder="Choose or type a city"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls="city-options"
          aria-activedescendant={expanded && activeIndex >= 0 ? `city-${activeIndex}` : undefined}
          value={value}
          onChange={(event) => {
            onChange(event.target.value);
            show(true);
          }}
          onKeyDown={handleKeyDown}
          onBlur={() => setOpen(false)}
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label="Show cities"
          aria-expanded={expanded}
          // Keeps the focus in the text field, which would otherwise close the list.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            input.current?.focus();
            if (expanded) setOpen(false);
            else show(false);
          }}
        >
          <svg viewBox="0 0 12 8" width="12" height="8" aria-hidden="true">
            <path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
        </button>
        <ul id="city-options" role="listbox" aria-label="Cities" hidden={!expanded}>
          {options.map((city, index) => (
            <li
              key={city.name}
              id={`city-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => choose(city.name)}
            >
              {city.name}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
