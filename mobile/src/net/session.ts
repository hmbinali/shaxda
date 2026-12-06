// The bearer session seam between L4 (sign-in) and the network clients.
// L4 registers its SecureStore-backed source at start-up. Until it does, the
// app is signed out and every client works as a guest.

export interface AuthTokenSource {
  /** The Better Auth session token, or null when signed out. */
  getToken(): Promise<string | null>;
  /** Called on a 401 from the web Worker. Clears the stored token. */
  clear(): Promise<void>;
}

export const signedOutTokenSource: AuthTokenSource = {
  getToken: async () => null,
  clear: async () => {},
};

let current: AuthTokenSource = signedOutTokenSource;

export function setAuthTokenSource(source: AuthTokenSource | null): void {
  current = source ?? signedOutTokenSource;
}

export function getAuthTokenSource(): AuthTokenSource {
  return current;
}
