import { screen } from '@testing-library/react';
import { renderWithProviders } from '../testing/render';
import { DestinationCard } from './destination-card';

const base = {
  
  id: 'lisbon',
  name: 'Lisbon',
  country: 'Portugal',
  summary: 'Hilly coastal capital.',
  summaryAttribution: null,
  photos: [],
};

describe('DestinationCard', () => {
  it('links the title to the destination page and shows the summary', () => {
    renderWithProviders(<DestinationCard d={base} />);

    const link = screen.getByRole('link', { name: 'Lisbon, Portugal' });
    expect(link.getAttribute('href')).toBe('/destinations/lisbon');
    expect(screen.getByText('Hilly coastal capital.')).toBeTruthy();
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('shows the first photo with its alt text and credits the photographer', () => {
    renderWithProviders(
      <DestinationCard
        d={{
          ...base,
          photos: [
            { url: 'https://img/1.jpg', alt: 'Tram on a hill', attribution: { author: 'Ana', url: 'https://unsplash.com/@ana' } },
            { url: 'https://img/2.jpg', alt: 'River', attribution: { author: 'Rui', url: null } },
          ],
        }}
      />,
    );

    const img = screen.getByRole('img', { name: 'Tram on a hill' });
    expect(img.getAttribute('src')).toBe('https://img/1.jpg');
    expect(screen.queryByRole('img', { name: 'River' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Ana' }).getAttribute('href')).toBe('https://unsplash.com/@ana');
  });

  it('falls back to an empty alt so screen readers skip unlabeled photos', () => {
    const { container } = renderWithProviders(
      <DestinationCard
        d={{
          ...base,
          photos: [{ url: 'https://img/1.jpg', alt: null, attribution: { author: 'Ana', url: null } }],
        }}
      />,
    );

    expect(container.querySelector('img')?.getAttribute('alt')).toBe('');
  });

  it('credits the summary source when there is one', () => {
    renderWithProviders(
      <DestinationCard
        d={{ ...base, summaryAttribution: { source: 'Wikivoyage', url: 'https://en.wikivoyage.org/wiki/Lisbon', license: 'CC BY-SA 4.0' } }}
      />,
    );

    expect(screen.getByRole('link', { name: 'Wikivoyage' }).getAttribute('href')).toBe('https://en.wikivoyage.org/wiki/Lisbon');
    expect(screen.getByText(/CC BY-SA 4\.0/)).toBeTruthy();
  });
});
