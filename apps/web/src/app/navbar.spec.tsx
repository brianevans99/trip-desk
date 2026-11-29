import { fireEvent, screen } from '@testing-library/react';
import { MeDocument } from '../gql/graphql';
import { renderWithProviders } from '../testing/render';
import { Navbar } from './navbar';

const signedOut = { request: { query: MeDocument }, result: { data: { me: null } } };

function renderNavbar(route = '/') {
  renderWithProviders(<Navbar />, { route, mocks: [signedOut] });
  return screen.getByRole('button', { name: 'Open main menu' });
}

describe('Navbar', () => {
  it('toggles the mobile menu', () => {
    const toggle = renderNavbar();
    const menu = document.getElementById('navbar-main') as HTMLElement;

    expect(toggle.getAttribute('aria-controls')).toBe('navbar-main');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(menu.classList.contains('hidden')).toBe(true);

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(menu.classList.contains('block')).toBe(true);

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  it('closes the mobile menu and navigates when a link is chosen', () => {
    const toggle = renderNavbar();
    fireEvent.click(toggle);

    fireEvent.click(screen.getByRole('link', { name: 'Itineraries' }));
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByTestId('location').textContent).toBe('/itineraries');
  });

  it.each([
    ['/', 'Destinations', 'Itineraries'],
    ['/itineraries', 'Itineraries', 'Destinations'],
  ])('marks only the current page link as active on %s', (route, active, inactive) => {
    renderNavbar(route);
    expect(screen.getByRole('link', { name: active }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: inactive }).getAttribute('aria-current')).toBeNull();
  });

  it('does not mark Destinations active on a destination detail page', () => {
    renderNavbar('/destinations/lisbon');
    expect(screen.getByRole('link', { name: 'Destinations' }).getAttribute('aria-current')).toBeNull();
  });
});
