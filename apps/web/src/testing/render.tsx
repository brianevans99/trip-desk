import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { MockedProvider } from '@apollo/client/testing/react';
import type { MockLink } from '@apollo/client/testing';
import type { ReactElement } from 'react';

// Prints the current path so tests can assert on navigation without mocking the router.
function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
}

export type Mock = MockLink.MockedResponse;

type Options = {
  mocks?: Mock[];
  route?: string;
  path?: string;
};

export function renderWithProviders(ui: ReactElement, { mocks = [], route = '/', path = '*' }: Options = {}) {
  return render(
    <MockedProvider mocks={mocks}>
      <MemoryRouter initialEntries={[route]}>
        <Routes>
          <Route path={path} element={ui} />
          <Route path="*" element={null} />
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    </MockedProvider>,
  );
}
