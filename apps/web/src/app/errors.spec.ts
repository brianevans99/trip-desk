import { CombinedGraphQLErrors, ServerError } from '@apollo/client';
import { isUnauthenticated } from './errors';

function graphQLErrors(...codes: (string | undefined)[]) {
  return new CombinedGraphQLErrors({
    errors: codes.map((code) => ({
      message: 'failed',
      extensions: code ? { code } : undefined,
    })),
  });
}

describe('isUnauthenticated', () => {
  it('is true when a GraphQL error has the UNAUTHENTICATED code', () => {
    expect(isUnauthenticated(graphQLErrors('UNAUTHENTICATED'))).toBe(true);
  });

  it('is true when any one of several GraphQL errors is UNAUTHENTICATED', () => {
    expect(isUnauthenticated(graphQLErrors('BAD_USER_INPUT', 'UNAUTHENTICATED'))).toBe(true);
  });

  it('is false for GraphQL errors with other codes or no code', () => {
    expect(isUnauthenticated(graphQLErrors('FORBIDDEN', undefined))).toBe(false);
  });

  it('is false for errors that are not GraphQL errors', () => {
    expect(isUnauthenticated(new Error('UNAUTHENTICATED'))).toBe(false);
    expect(
      isUnauthenticated(new ServerError('Unauthorized', { response: new Response(null, { status: 401 }), bodyText: '' })),
    ).toBe(false);
  });

  it('is false when there is no error', () => {
    expect(isUnauthenticated(undefined)).toBe(false);
  });
});
