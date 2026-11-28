import { useEffect, useState } from 'react';
import { useQuery } from '@apollo/client/react';
import { useNavigate } from 'react-router-dom';
import { graphql } from '../gql';
import { useDebouncedValue } from './use-debounced-value';

const SEARCH_DESTINATIONS = graphql(`
  query SearchDestinations($query: String!) {
    searchDestinations(query: $query) {
      id name country
    }
  }
`);

const INPUT_ID = 'destination-search';
const LISTBOX_ID = 'destination-search-listbox';

export function DestinationSearch() {
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const trimmed = value.trim();
  const debounced = useDebouncedValue(trimmed, 300);
  const skip = debounced.length < 2;
  const { data, loading, error } = useQuery(SEARCH_DESTINATIONS, {
    variables: { query: debounced },
    skip,
  });

  const results = skip ? [] : (data?.searchDestinations ?? []);
  const popupOpen = open && !skip;

  useEffect(() => {
    setOpen(!skip);
    setActiveIndex(-1);
  }, [debounced, skip]);

  function select(id: string) {
    setOpen(false);
    navigate(`/destinations/${encodeURIComponent(id)}`);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!popupOpen) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (results.length === 0) return;
      setActiveIndex((i) => (i < results.length - 1 ? i + 1 : i));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (results.length === 0) return;
      setActiveIndex((i) => (i <= 0 ? 0 : i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const dest = results[activeIndex];
      if (dest) select(dest.id);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      setActiveIndex(-1);
    }
  }

  let liveMessage = '';
  if (!skip && loading) {
    liveMessage = 'Searching…';
  } else if (!skip && error) {
    liveMessage = "We couldn't search destinations. Please try again.";
  } else if (!skip && data && results.length === 0) {
    liveMessage = 'No destinations found.';
  } else if (!skip && results.length > 0) {
    liveMessage = `${results.length} destination${results.length === 1 ? '' : 's'} found.`;
  }

  const activeOptionId =
    popupOpen && activeIndex >= 0
      ? `${LISTBOX_ID}-option-${activeIndex}`
      : undefined;

  return (
    <div className="relative mt-6 max-w-xl">
      <label htmlFor={INPUT_ID} className="text-sm font-medium text-ink">
        Search destinations
      </label>
      <input
        id={INPUT_ID}
        type="text"
        role="combobox"
        autoComplete="off"
        spellCheck={false}
        aria-autocomplete="list"
        aria-expanded={popupOpen}
        aria-controls={LISTBOX_ID}
        aria-activedescendant={activeOptionId}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => {
          setOpen(false);
          setActiveIndex(-1);
        }}
        placeholder="Try a city name"
        className="mt-1 block w-full rounded-lg border border-gray-300 p-2 text-ink focus:outline-none focus:ring-4 focus:ring-ink"
      />

      {popupOpen && (
        <div className="absolute z-10 mt-1 w-full rounded-lg border border-gray-200 bg-white shadow-sm">
          {results.length > 0 ? (
            <ul id={LISTBOX_ID} role="listbox" className="max-h-80 overflow-auto py-1">
              {results.map((dest, index) => {
                const selected = index === activeIndex;
                return (
                  <li
                    key={dest.id}
                    id={`${LISTBOX_ID}-option-${index}`}
                    role="option"
                    aria-selected={selected}
                    className={`cursor-pointer px-3 py-2 text-sm text-ink ${
                      selected ? 'bg-brand-50' : 'hover:bg-gray-100'
                    }`}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => select(dest.id)}
                  >
                    {dest.name}, {dest.country}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-3 py-2 text-sm text-gray-500">
              {loading
                ? 'Searching…'
                : error
                  ? "We couldn't search destinations. Please try again."
                  : 'No destinations found.'}
            </p>
          )}
        </div>
      )}

      <div aria-live="polite" className="sr-only">
        {liveMessage}
      </div>
    </div>
  );
}
