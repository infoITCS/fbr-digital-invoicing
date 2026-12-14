import { PublicClientApplication, EventType } from '@azure/msal-browser';

let msalInstance = null;
let authConfig = null;
let keepAliveTimer = null;

/** Renew the Microsoft token this many seconds before it expires */
const TOKEN_RENEWAL_OFFSET_SECONDS = 600; // 10 minutes

/** While the tab is open, silently refresh about every 20 minutes */
const KEEP_ALIVE_MS = 20 * 60 * 1000;

export async function loadAuthConfig() {
  const base = import.meta.env.VITE_API_BASE_URL || '/api';
  const res = await fetch(`${base}/auth/config`);
  if (!res.ok) {
    throw new Error('Failed to load Microsoft sign-in configuration');
  }
  authConfig = await res.json();
  return authConfig;
}

export function getAuthConfig() {
  return authConfig;
}

export async function initMsal() {
  const config = await loadAuthConfig();
  if (!config.enabled || !config.clientId || !config.tenantId) {
    return null;
  }

  msalInstance = new PublicClientApplication({
    auth: {
      clientId: config.clientId,
      authority: config.authority,
      redirectUri: window.location.origin,
      postLogoutRedirectUri: window.location.origin,
      navigateToLoginRequestUrl: true,
    },
    cache: {
      // localStorage keeps sign-in across tab closes / refreshes (longer session)
      cacheLocation: 'localStorage',
      storeAuthStateInCookie: true,
    },
    system: {
      // Start silent renewal earlier so API calls rarely hit an expired ID token
      tokenRenewalOffsetSeconds: TOKEN_RENEWAL_OFFSET_SECONDS,
      allowRedirectInIframe: false,
    },
  });

  await msalInstance.initialize();
  await msalInstance.handleRedirectPromise();

  // Keep active account in sync
  msalInstance.addEventCallback((event) => {
    if (
      (event.eventType === EventType.LOGIN_SUCCESS ||
        event.eventType === EventType.ACQUIRE_TOKEN_SUCCESS) &&
      event.payload?.account
    ) {
      msalInstance.setActiveAccount(event.payload.account);
    }
  });

  const accounts = msalInstance.getAllAccounts();
  if (accounts.length && !msalInstance.getActiveAccount()) {
    msalInstance.setActiveAccount(accounts[0]);
  }

  startSessionKeepAlive();

  return msalInstance;
}

export function getMsalInstance() {
  return msalInstance;
}

/** Scopes for interactive login (OpenID + profile) */
export const loginRequest = {
  scopes: ['openid', 'profile', 'email'],
};

/**
 * ID token is validated by our API (audience = app client ID, tid = our tenant).
 * Prefer silent refresh; fall back to redirect only when caller allows.
 */
export async function getApiToken() {
  const instance = getMsalInstance();
  if (!instance) return null;
  const account = instance.getActiveAccount() || instance.getAllAccounts()[0];
  if (!account) return null;

  instance.setActiveAccount(account);

  try {
    const result = await instance.acquireTokenSilent({
      ...loginRequest,
      account,
    });
    return result.idToken || result.accessToken || null;
  } catch {
    return null;
  }
}

/**
 * Periodically renew the Microsoft token while this tab stays open.
 * Does not change Entra max lifetime — it uses silent refresh so users
 * are not kicked out as soon as the 1-hour ID token expires.
 */
export function startSessionKeepAlive() {
  if (keepAliveTimer != null) return;
  keepAliveTimer = window.setInterval(() => {
    getApiToken().catch(() => {
      /* ignore — next API call / RequireAuth will handle re-login */
    });
  }, KEEP_ALIVE_MS);

  // Refresh once soon after load if already signed in
  getApiToken().catch(() => {});
}

export function stopSessionKeepAlive() {
  if (keepAliveTimer != null) {
    window.clearInterval(keepAliveTimer);
    keepAliveTimer = null;
  }
}
