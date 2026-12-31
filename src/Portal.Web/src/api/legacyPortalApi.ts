/**
 * Compatibility client for the currently deployed /portal/ session and CRM API.
 *
 * The legacy UI's sessionStorage flag is only a navigation hint. It is NOT
 * authentication. Every request relies on the existing same-origin server
 * session cookie and treats HTTP 401 as the authoritative session failure.
 *
 * Account IDs are selectors only. The server must validate the caller's
 * access to the selected CRM account on every request.
 */
export interface LegacyCrmAccount {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  unitsCount: number;
  buildings: unknown[];
  source: "live";
}

export interface LegacyCrmAccountsResponse {
  accounts: LegacyCrmAccount[];
}


export interface PortalBillingStatus {
  billingStatus: string;
  accessMode: "full" | "billing_only";
  trialStartedAt: string;
  trialEndsAt: string;
  remainingDays: number;
  reminder: "none" | "seven_days" | "one_day" | "expired";
  canStartTrialWithoutPaymentMethod: boolean;
  mustOfferCardPayment: boolean;
}

export interface PortalBillingCheckoutSession {
  checkoutUrl: string;
}

export class LegacyPortalApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "LegacyPortalApiError";
  }
}

const AUTH_HINT_KEY = "serviceapp_auth";
const SELECTED_ACCOUNT_KEY = "serviceapp_selected_crm_account_id_v1";

function readSessionStorage(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * This only detects whether the old UI would attempt to open the portal.
 * It must never be used as proof that the caller is authenticated.
 */
export function hasLegacyPortalSessionHint(): boolean {
  return readSessionStorage(AUTH_HINT_KEY) === "1";
}

export function getLegacySelectedAccountId(): string | null {
  try {
    return window.localStorage.getItem(SELECTED_ACCOUNT_KEY);
  } catch {
    return null;
  }
}

export function setLegacySelectedAccountId(accountId: string): void {
  if (!accountId.trim()) throw new Error("Wybierz prawidłowe konto CRM.");
  window.localStorage.setItem(SELECTED_ACCOUNT_KEY, accountId);
}

export class LegacyPortalApiClient {
  private async request<T>(
    path: string,
    init: RequestInit = {},
  ): Promise<T> {
    const headers = new Headers(init.headers);
    headers.set("Accept", "application/json");

    if (init.body !== undefined) headers.set("Content-Type", "application/json");

    const response = await fetch(path, {
      ...init,
      headers,
      credentials: "same-origin",
      redirect: "error",
      cache: "no-store",
    });

    if (response.status === 401) {
      throw new LegacyPortalApiError(401, "Sesja Portalu wygasła. Zaloguj się ponownie.");
    }
    if (!response.ok) {
      throw new LegacyPortalApiError(
        response.status,
        response.status === 403
          ? "Serwer odmówił dostępu do wybranego konta."
          : "Nie udało się pobrać danych Portalu.",
      );
    }
    if (response.status === 204) return undefined as T;
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) return undefined as T;
    return (await response.json()) as T;
  }

  async listMyAccounts(): Promise<LegacyCrmAccount[]> {
    const result = await this.request<LegacyCrmAccountsResponse>("/api/crm/my-accounts");
    if (!result || !Array.isArray(result.accounts)) {
      throw new LegacyPortalApiError(502, "Serwer zwrócił nieprawidłową listę kont CRM.");
    }
    return result.accounts.map((account) => ({
      ...account,
      phone: account.phone || "",
      email: account.email || "",
      address: account.address || "",
      unitsCount: typeof account.unitsCount === "number" ? account.unitsCount : 0,
      buildings: Array.isArray(account.buildings) ? account.buildings : [],
      source: "live",
    }));
  }

  postCrmModule<T = unknown>(
    module: "contact" | "case" | "announcement" | "booking" | "voting" | "settings",
    payload: Record<string, unknown>,
    accountId = getLegacySelectedAccountId(),
  ): Promise<T> {
    if (!accountId) throw new Error("Brak wybranego konta CRM dla tej operacji.");
    return this.request<T>(`/api/crm/modules/${module}`, {
      method: "POST",
      body: JSON.stringify({ ...payload, accountId }),
    });
  }

  getAccountState<T = { entries?: Record<string, string> }>(accountId: string): Promise<T> {
    if (!accountId.trim()) throw new Error("Brak wybranego identyfikatora konta CRM.");
    return this.request<T>(`/api/portal/account-state?accountId=${encodeURIComponent(accountId)}`);
  }

  saveAccountState<T = unknown>(accountId: string, entries: Record<string, string>): Promise<T> {
    if (!accountId.trim()) throw new Error("Brak wybranego identyfikatora konta CRM.");
    return this.request<T>("/api/portal/account-state", {
      method: "POST",
      body: JSON.stringify({ accountId, entries }),
    });
  }


  getBillingStatus(accountId: string): Promise<PortalBillingStatus> {
    if (!accountId.trim()) throw new Error("Brak wybranego identyfikatora konta CRM.");
    return this.request<PortalBillingStatus>(`/api/billing/status?accountId=${encodeURIComponent(accountId)}`);
  }

  createBillingCheckoutSession(accountId: string): Promise<PortalBillingCheckoutSession> {
    if (!accountId.trim()) throw new Error("Brak wybranego identyfikatora konta CRM.");
    return this.request<PortalBillingCheckoutSession>("/api/billing/checkout", {
      method: "POST",
      body: JSON.stringify({ accountId }),
    });
  }

  getBillingCatalog<T = unknown>(currency?: string): Promise<T> {
    const query = currency ? `?currency=${encodeURIComponent(currency)}` : "";
    return this.request<T>(`/api/billing/catalog${query}`);
  }

  getBillingUsage<T = unknown>(accountId: string): Promise<T> {
    if (!accountId.trim()) throw new Error("Brak wybranego identyfikatora konta CRM.");
    return this.request<T>(`/api/billing/usage?accountId=${encodeURIComponent(accountId)}`);
  }

  getAccountWorkspace<T = unknown>(accountId: string, refresh = false): Promise<T> {
    if (!accountId.trim()) throw new Error("Brak wybranego identyfikatora konta CRM.");
    const query = new URLSearchParams({ accountId });
    if (refresh) query.set("refresh", "true");
    return this.request<T>(`/api/crm/account-workspace?${query.toString()}`);
  }

  postLegacyAction<T = unknown>(payload: unknown): Promise<T> {
    const accountId = getLegacySelectedAccountId();
    if (!accountId) throw new Error("Brak wybranego konta CRM dla tej operacji.");
    return this.request<T>("/portal/actions", {
      method: "POST",
      headers: { "X-ServiceApp-Account-Id": accountId },
      body: JSON.stringify(payload),
    });
  }

  async logout(): Promise<void> {
    try {
      await this.request<void>("/api/auth/logout", { method: "POST" });
    } finally {
      try {
        window.sessionStorage.removeItem(AUTH_HINT_KEY);
      } catch {
        // Storage may be unavailable in restricted browser contexts.
      }
    }
  }
}
