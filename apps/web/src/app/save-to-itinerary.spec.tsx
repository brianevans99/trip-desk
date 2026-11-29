import { fireEvent, screen } from '@testing-library/react';
import { AddItineraryItemDocument, ItineraryOptionsDocument } from '../gql/graphql';
import { renderWithProviders, type Mock } from '../testing/render';
import { SaveToItinerary } from './save-to-itinerary';

function optionsMock(itineraries: { id: string; name: string }[]) {
  return {
    request: { query: ItineraryOptionsDocument },
    result: { data: { itineraries: itineraries.map((i) => ({ __typename: 'Itinerary', ...i })) } },
  };
}

function renderSave(mocks: Mock[]) {
  return renderWithProviders(<SaveToItinerary destinationId="lisbon" destinationName="Lisbon" />, { mocks });
}

describe('SaveToItinerary', () => {
  it('links to the itineraries page when there are none to save to', async () => {
    renderSave([optionsMock([])]);

    const link = await screen.findByRole('link', { name: 'Create an itinerary' });
    expect(link.getAttribute('href')).toBe('/itineraries');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('keeps Save disabled until an itinerary is chosen', async () => {
    renderSave([optionsMock([{ id: '1', name: 'Summer' }])]);

    const save = await screen.findByRole('button', { name: 'Save' });
    expect((save as HTMLButtonElement).disabled).toBe(true);

    fireEvent.change(screen.getByLabelText('Save to'), { target: { value: '1' } });
    expect((save as HTMLButtonElement).disabled).toBe(false);
  });

  it('adds the destination to the chosen itinerary and confirms it', async () => {
    renderSave([
      optionsMock([
        { id: '1', name: 'Summer' },
        { id: '2', name: 'Winter' },
      ]),
      {
        request: { query: AddItineraryItemDocument, variables: { input: { itineraryId: '2', destinationId: 'lisbon' } } },
        result: { data: { addItineraryItem: { __typename: 'ItineraryItem', id: 'item-1', position: 0 } } },
      },
    ]);

    fireEvent.change(await screen.findByLabelText('Save to'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByRole('button', { name: 'Saving…' })).toBeTruthy();
    expect(await screen.findByText('Saved Lisbon to Winter.')).toBeTruthy();
  });

  it('clears the confirmation when a different itinerary is chosen', async () => {
    renderSave([
      optionsMock([
        { id: '1', name: 'Summer' },
        { id: '2', name: 'Winter' },
      ]),
      {
        request: { query: AddItineraryItemDocument, variables: { input: { itineraryId: '1', destinationId: 'lisbon' } } },
        result: { data: { addItineraryItem: { __typename: 'ItineraryItem', id: 'item-1', position: 0 } } },
      },
    ]);

    const select = await screen.findByLabelText('Save to');
    fireEvent.change(select, { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await screen.findByText('Saved Lisbon to Summer.');

    fireEvent.change(select, { target: { value: '2' } });
    expect(screen.queryByText('Saved Lisbon to Summer.')).toBeNull();
  });
});
