import { screen, waitFor } from '@testing-library/react';
import { renderWithProviders } from '../../testing/render';
import { AuthCallback } from './auth-callback';

function arriveWith(search: string, saved: { verifier?: string; state?: string } = {}) {
  window.history.replaceState(null, '', `/auth/callback${search}`);
  if (saved.verifier) sessionStorage.setItem('pkce_verifier', saved.verifier);
  if (saved.state) sessionStorage.setItem('oauth_state', saved.state);
  renderWithProviders(<AuthCallback />, { route: '/auth/callback' });
}

describe('AuthCallback', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    sessionStorage.clear();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState(null, '', '/');
  });

  it('exchanges the code and verifier for a session, then goes to itineraries', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 200 }));
    arriveWith('?code=abc&state=s1', { verifier: 'v1', state: 's1' });

    expect(screen.getByRole('status').textContent).toBe('Signing you in…');
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/itineraries'));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/github', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'abc', codeVerifier: 'v1' }),
    });
  });

  it('clears the saved verifier and state so they cannot be reused', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 200 }));
    arriveWith('?code=abc&state=s1', { verifier: 'v1', state: 's1' });

    expect(sessionStorage.getItem('pkce_verifier')).toBeNull();
    expect(sessionStorage.getItem('oauth_state')).toBeNull();
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/itineraries'));
  });

  it.each([
    ['the state does not match', '?code=abc&state=forged', { verifier: 'v1', state: 's1' }],
    ['there is no code', '?state=s1', { verifier: 'v1', state: 's1' }],
    ['there is no saved verifier', '?code=abc&state=s1', { state: 's1' }],
  ])('stops without calling the API when %s', (_label, search, saved) => {
    arriveWith(search, saved);

    expect(screen.getByRole('status').textContent).toBe('Sign-in was interrupted. Please try again.');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByTestId('location').textContent).toBe('/auth/callback');
  });

  it('shows an error when the API rejects the sign-in', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 401 }));
    arriveWith('?code=abc&state=s1', { verifier: 'v1', state: 's1' });

    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toBe('GitHub sign-in failed. Please try again.'),
    );
    expect(screen.getByTestId('location').textContent).toBe('/auth/callback');
  });

  it('shows an error when the request itself fails', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    arriveWith('?code=abc&state=s1', { verifier: 'v1', state: 's1' });

    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toBe('GitHub sign-in failed. Please try again.'),
    );
  });
});
