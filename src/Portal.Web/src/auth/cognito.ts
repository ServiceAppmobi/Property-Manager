import { Amplify } from "aws-amplify";
import { confirmSignIn, fetchAuthSession, getCurrentUser, signIn, signOut } from "aws-amplify/auth";

const region = import.meta.env.VITE_AWS_REGION || "eu-west-2";
const userPoolId = import.meta.env.VITE_COGNITO_USER_POOL_ID;
const userPoolClientId = import.meta.env.VITE_COGNITO_APP_CLIENT_ID;

if (userPoolId && userPoolClientId) {
  Amplify.configure({ Auth: { Cognito: { userPoolId, userPoolClientId, loginWith: { email: true } } } });
}

export interface PortalMembership {
  tenantId: string;
  tenantName: string;
  countryCode: string;
  role: "manager" | "board" | "security" | "accountant" | "resident";
}
export interface PortalIdentity {
  username: string;
  sub: string;
  accessToken: string;
  memberships: PortalMembership[];
}
export function cognitoConfigurationError(): string | null {
  if (!userPoolId || !userPoolClientId) return "Brak konfiguracji Cognito. Ustaw VITE_COGNITO_USER_POOL_ID i VITE_COGNITO_APP_CLIENT_ID.";
  if (!import.meta.env.VITE_PORTAL_API_BASE_URL) return "Brak adresu API Portalu. Ustaw VITE_PORTAL_API_BASE_URL.";
  if (!userPoolId.startsWith(region + "_")) return "Identyfikator User Pool nie odpowiada skonfigurowanemu regionowi AWS.";
  return null;
}
export async function portalSignIn(email: string, password: string) {
  return signIn({ username: email.trim(), password });
}
export async function portalConfirmSignIn(code: string) {
  return confirmSignIn({ challengeResponse: code.trim() });
}
export async function loadPortalIdentity(): Promise<PortalIdentity> {
  const [user, session] = await Promise.all([getCurrentUser(), fetchAuthSession()]);
  const token = session.tokens?.accessToken?.toString();
  if (!token) throw new Error("Brak tokenu dostępu Cognito.");
  const response = await fetch(new URL("/api/v1/memberships", import.meta.env.VITE_PORTAL_API_BASE_URL), {
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    credentials: "omit", redirect: "error", cache: "no-store",
  });
  if (!response.ok) throw new Error(response.status === 401 ? "Sesja wygasła. Zaloguj się ponownie." : "Nie udało się pobrać członkostw wspólnot.");
  return { username: user.username, sub: user.userId, accessToken: token, memberships: await response.json() };
}
export async function portalSignOut() { await signOut(); }

export async function getPortalAccessToken(): Promise<string> {
  const session = await fetchAuthSession();
  const token = session.tokens?.accessToken?.toString();
  if (!token) throw new Error("Sesja wygasła. Zaloguj się ponownie.");
  return token;
}
