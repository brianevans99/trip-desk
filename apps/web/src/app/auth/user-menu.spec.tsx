import { fireEvent, screen } from '@testing-library/react';
import { MeDocument } from '../../gql/graphql';
import { renderWithProviders } from '../../testing/render';
import { startGitHubSignIn } from './pkce';
import { UserMenu } from './user-menu';

vi.mock('./pkce', () => ({ startGitHubSignIn: vi.fn() }));

function meMock(me: object | null) {
  return { request: { query: MeDocument }, result: { data: { me: me && { __typename: 'User', ...me } } } };
}

const octocat = { id: 'u1', login: 'octocat', avatarUrl: 'https://avatars/octocat.png' };

describe('UserMenu', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('renders nothing while loading', () => {
    const { container } = renderWithProviders(<UserMenu />, { mocks: [meMock(null)] });
    expect(container.querySelector('button')).toBeNull();
  });

  it('offers GitHub sign-in when signed out', async () => {
    renderWithProviders(<UserMenu />, { mocks: [meMock(null)] });

    fireEvent.click(await screen.findByRole('button', { name: 'Sign in with GitHub' }));
    expect(startGitHubSignIn).toHaveBeenCalled();
  });

  it('shows the signed-in user', async () => {
    const { container } = renderWithProviders(<UserMenu />, { mocks: [meMock(octocat)] });

    expect(await screen.findByText('octocat')).toBeTruthy();
    expect(container.querySelector('img')?.getAttribute('src')).toBe('https://avatars/octocat.png');
    expect(screen.queryByRole('button', { name: 'Sign in with GitHub' })).toBeNull();
  });

  it('leaves out the avatar when there is none', async () => {
    const { container } = renderWithProviders(<UserMenu />, { mocks: [meMock({ ...octocat, avatarUrl: null })] });

    await screen.findByText('octocat');
    expect(container.querySelector('img')).toBeNull();
  });

  it('signs out through the API and then shows the signed-out state', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);
    renderWithProviders(<UserMenu />, { mocks: [meMock(octocat), meMock(null)] });

    fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }));

    expect(await screen.findByRole('button', { name: 'Sign in with GitHub' })).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/logout', { method: 'POST', credentials: 'include' });
  });
});
