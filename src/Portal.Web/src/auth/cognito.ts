import type { PortalMembership } from "./cognito-types";

const apiBaseUrl = import.meta.env.VITE_PORTAL_API_BASE_URL;
const sessionKey = "serviceapp_portal_legacy_session";

export interface PortalIdentity {
  username: string;
  sub: string;
  accessToken: string;
  memberships: PortalMembership[];
}

export interface PortalMembership {
  tenantId: string;
  tenantName: string;
  countryCode: string;
  role: "manager" | "board" | "security" | "accountant" | "resident";
}

interface StoredSession {
  username: string;
  sub: string;
  accessToken: string;
}

export function cognitoConfigurationError(): string | null {
  if (!apiBaseUrl) return "Brak adresu API Portalu. Ustaw VITE_PORTAL_API_BASE_URL.";
  try {
    const url = new URL(apiBaseUrl);
    if (url.protocol !== "https:" && url.hostname !== "localhost")
      return "Portal API musi korzystać z bezpiecznego połączenia HTTPS.";
  } catch {
    return "Nieprawidłowy adres API Portalu.";
  }
  return null;
}

export async function portalSignIn(email: string, password: string) {
  const response = await fetch(new URL("/api/auth/login", apiBaseUrl), {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ email: email.trim(), password }),
    credentials: "omit",
    redirect: "error",
    cache: "no-store",
  });
  if (!response.ok) {
    if (response.status === 401 || response.status === 400)
      throw new Error("Nieprawidłowy adres email lub hasło.");
    if (response.status === 429)
      throw new Error("Zbyt wiele prób logowania. Odczekaj minutę i spróbuj ponownie.");
    throw new Error("Usługa logowania jest chwilowo niedostępna.");
  }
  const session = await response.json() as StoredSession;
  if (!session.accessToken || !session.username || !session.sub)
    throw new Error("Usługa logowania zwróciła niepełną sesję.");
  sessionStorage.setItem(sessionKey, JSON.stringify(session));
  return { isSignedIn: true, nextStep: { signInStep: "DONE" as const } };
}

export async function portalConfirmSignIn(_challengeResponse: string) {
  throw new Error("Dotychczasowe konto ServiceApp nie wymaga dodatkowego kroku logowania.");
}

export async function loadPortalIdentity(): Promise<PortalIdentity> {
  const raw = sessionStorage.getItem(sessionKey);
  if (!raw) throw new Error("Zaloguj się, aby kontynuować.");
  let stored: StoredSession;
  try {
    stored = JSON.parse(raw) as StoredSession;
  } catch {
    sessionStorage.removeItem(sessionKey);
    throw new Error("Sesja logowania jest nieprawidłowa. Zaloguj się ponownie.");
  }
  if (!stored.accessToken || !stored.username || !stored.sub) {
    sessionStorage.removeItem(sessionKey);
    throw new Error("Sesja logowania jest niepełna. Zaloguj się ponownie.");
  }
  const response = await fetch(new URL("/api/v1/memberships", apiBaseUrl), {
    headers: { Accept: "application/json", Authorization: `Bearer ${stored.accessToken}` },
    credentials: "omit",
    redirect: "error",
    cache: "no-store",
  });
  if (!response.ok) {
    if (response.status === 401) sessionStorage.removeItem(sessionKey);
    throw new Error(response.status === 401
      ? "Sesja wygasła. Zaloguj się ponownie."
      : "Nie udało się pobrać członkostw wspólnot z Dynamics CRM.");
  }
  return {
    username: stored.username,
    sub: stored.sub,
    accessToken: stored.accessToken,
    memberships: await response.json() as PortalMembership[],
  };
}

export async function portalSignOut() {
  sessionStorage.removeItem(sessionKey);
}

export async function getPortalAccessToken(): Promise<string> {
  const raw = sessionStorage.getItem(sessionKey);
  if (!raw) throw new Error("Sesja wygasła. Zaloguj się ponownie.");
  try {
    const stored = JSON.parse(raw) as StoredSession;
    if (stored.accessToken) return stored.accessToken;
  } catch { /* cleared below */ }
  sessionStorage.removeItem(sessionKey);
  throw new Error("Sesja wygasła. Zaloguj się ponownie.");
}
