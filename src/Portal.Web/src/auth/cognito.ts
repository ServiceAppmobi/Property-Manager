import { Amplify } from "aws-amplify";
import { confirmSignIn, confirmSignUp, fetchAuthSession, getCurrentUser, resendSignUpCode, resetPassword, confirmResetPassword, signIn, signOut, signUp } from "aws-amplify/auth";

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

export interface PortalOnboardingCountry {
  countryId: string;
  name: string;
  countryCode: string;
  dialingPrefix: string | null;
  basicAvailable: boolean;
  proAvailable: boolean;
  enterpriseAvailable: boolean;
}

export interface CreatePortalCommunityRequest {
  countryId: string;
  communityName: string;
  communityAddress: string;
  communityCity: string;
  communityRegion: string;
  communityPostalCode: string;
  managerFirstName: string;
  managerLastName: string;
  managerPhone: string;
  managerAddress: string;
  managerCity: string;
  managerRegion: string;
  managerPostalCode: string;
  managerCompanyName?: string | null;
  managerTaxNumber?: string | null;
  managerRegistryNumber?: string | null;
}

export interface PortalCommunityRegistrationResult {
  community: {
    communityId: string;
    communityName: string;
    trialEndsAt: string;
    plan: string;
    isTrial: boolean;
    alreadyExisted: boolean;
  };
  memberships: PortalMembership[];
}
export function cognitoConfigurationError(): string | null {
  if (!userPoolId || !userPoolClientId) return "Brak konfiguracji Cognito. Ustaw VITE_COGNITO_USER_POOL_ID i VITE_COGNITO_APP_CLIENT_ID.";
  if (!import.meta.env.VITE_PORTAL_API_BASE_URL) return "Brak adresu API Portalu. Ustaw VITE_PORTAL_API_BASE_URL.";
  if (!userPoolId.startsWith(region + "_")) return "Identyfikator User Pool nie odpowiada skonfigurowanemu regionowi AWS.";
  return null;
}
export async function portalSignUp(email: string, password: string) {
  return signUp({
    username: email.trim().toLowerCase(),
    password,
    options: { userAttributes: { email: email.trim().toLowerCase() }, autoSignIn: false },
  });
}

export async function portalConfirmSignUp(email: string, code: string) {
  return confirmSignUp({ username: email.trim().toLowerCase(), confirmationCode: code.trim() });
}

export async function portalResendSignUpCode(email: string) {
  return resendSignUpCode({ username: email.trim().toLowerCase() });
}

export async function portalStartPasswordReset(email: string) {
  return resetPassword({ username: email.trim().toLowerCase() });
}

export async function portalCompletePasswordReset(email: string, code: string, password: string) {
  return confirmResetPassword({
    username: email.trim().toLowerCase(),
    confirmationCode: code.trim(),
    newPassword: password,
  });
}

export async function portalSignIn(email: string, password: string) {
  return Promise.race([
    signIn({ username: email.trim(), password }),
    new Promise<never>((_, reject) => {
      window.setTimeout(
        () => reject(new Error("Logowanie do usługi uwierzytelniania trwa zbyt długo. Sprawdź połączenie i spróbuj ponownie.")),
        20000,
      );
    }),
  ]);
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
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(response.status === 401 ? "Sesja wygasła. Zaloguj się ponownie." : `Nie udało się pobrać członkostw wspólnot (HTTP ${response.status}).`);
  return { username: user.username, sub: user.userId, accessToken: token, memberships: await response.json() };
}
export async function portalSignOut() { await signOut(); }

export async function getPortalAccessToken(): Promise<string> {
  const session = await fetchAuthSession();
  const token = session.tokens?.accessToken?.toString();
  if (!token) throw new Error("Sesja wygasła. Zaloguj się ponownie.");
  return token;
}

async function portalOnboardingRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getPortalAccessToken();
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  headers.set("Authorization", `Bearer ${token}`);
  if (init.body !== undefined) headers.set("Content-Type", "application/json");
  const response = await fetch(new URL(path, import.meta.env.VITE_PORTAL_API_BASE_URL), {
    ...init,
    headers,
    credentials: "omit",
    redirect: "error",
    cache: "no-store",
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { message?: string; detail?: string; title?: string } | null;
    throw new Error(payload?.message || payload?.detail || payload?.title ||
      (response.status === 403 ? "Rejestracja lub wybrany plan nie są dostępne w tym kraju." :
       "Nie udało się wykonać operacji rejestracji."));
  }
  return response.json() as Promise<T>;
}

export function listPortalOnboardingCountries(): Promise<PortalOnboardingCountry[]> {
  return portalOnboardingRequest("/api/v1/onboarding/countries");
}

export function createPortalCommunity(
  request: CreatePortalCommunityRequest,
): Promise<PortalCommunityRegistrationResult> {
  return portalOnboardingRequest("/api/v1/onboarding/communities", {
    method: "POST",
    body: JSON.stringify(request),
  });
}
