import { act, fireEvent, screen } from '@testing-library/react';
import { SearchDestinationsDocument } from '../gql/graphql';
import { renderWithProviders, type Mock } from '../testing/render';
import { DestinationSearch } from './destination-search';

const results = [
  { __typename: 'Destination', id: 'lisbon', name: 'Lisbon', country: 'Portugal' },
  { __typename: 'Destination', id: 'new york', name: 'New York', country: 'United States' },
];

function searchMock(query: string, searchDestinations: object[] = results) {
  return { request: { query: SearchDestinationsDocument, variables: { query } }, result: { data: { searchDestinations } } };
}

function renderSearch(mocks: Mock[] = []) {
  renderWithProviders(<DestinationSearch />, { mocks });
  return screen.getByRole('combobox', { name: 'Search destinations' });
}

function location() {
  return screen.getByTestId('location').textContent;
}

describe('DestinationSearch', () => {
  it('does not search until there are at least two characters', async () => {
    const input = renderSearch();

    fireEvent.change(input, { target: { value: ' l ' } });
    await act(() => new Promise((r) => setTimeout(r, 400)));

    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('searches with the trimmed text after the debounce and lists the results', async () => {
    const input = renderSearch([searchMock('li')]);

    fireEvent.change(input, { target: { value: '  li ' } });

    expect(await screen.findByRole('option', { name: 'Lisbon, Portugal' })).toBeTruthy();
    expect(screen.getAllByRole('option')).toHaveLength(2);
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('2 destinations found.')).toBeTruthy();
  });

  it('moves through options with the arrow keys and opens the chosen one with Enter', async () => {
    const input = renderSearch([searchMock('li')]);
    fireEvent.change(input, { target: { value: 'li' } });
    await screen.findAllByRole('option');

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.getAttribute('aria-activedescendant')).toBe('destination-search-listbox-option-0');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowDown' }); // stays on the last option
    expect(input.getAttribute('aria-activedescendant')).toBe('destination-search-listbox-option-1');
    expect(screen.getByRole('option', { name: 'New York, United States' }).getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    fireEvent.keyDown(input, { key: 'ArrowUp' }); // stays on the first option
    expect(input.getAttribute('aria-activedescendant')).toBe('destination-search-listbox-option-0');

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(location()).toBe('/destinations/lisbon');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('does nothing on Enter when no option is highlighted', async () => {
    const input = renderSearch([searchMock('li')]);
    fireEvent.change(input, { target: { value: 'li' } });
    await screen.findAllByRole('option');

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(location()).toBe('/');
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  it('opens a destination on click, URL-encoding its id', async () => {
    const input = renderSearch([searchMock('ne')]);
    fireEvent.change(input, { target: { value: 'ne' } });

    fireEvent.click(await screen.findByRole('option', { name: 'New York, United States' }));
    expect(location()).toBe('/destinations/new%20york');
  });

  it('closes the list on Escape', async () => {
    const input = renderSearch([searchMock('li')]);
    fireEvent.change(input, { target: { value: 'li' } });
    await screen.findAllByRole('option');

    fireEvent.keyDown(input, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(input.getAttribute('aria-expanded')).toBe('false');
  });

  it('closes the list when the input loses focus', async () => {
    const input = renderSearch([searchMock('li')]);
    fireEvent.change(input, { target: { value: 'li' } });
    await screen.findAllByRole('option');

    fireEvent.blur(input);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('says when nothing matches', async () => {
    const input = renderSearch([searchMock('zz', [])]);
    fireEvent.change(input, { target: { value: 'zz' } });

    expect(await screen.findAllByText('No destinations found.')).toHaveLength(2); // popup + live region
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('says when the search fails', async () => {
    const input = renderSearch([
      { request: { query: SearchDestinationsDocument, variables: { query: 'li' } }, error: new Error('boom') },
    ]);
    fireEvent.change(input, { target: { value: 'li' } });

    expect(await screen.findAllByText("We couldn't search destinations. Please try again.")).toHaveLength(2);
  });
});
