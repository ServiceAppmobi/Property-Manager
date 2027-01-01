export type PortalRole = "manager" | "board" | "security" | "accountant" | "resident";

export interface TenantSettings {
  tenantId: string;
  tenantName: string;
  countryCode: string;
  timeZone: string | null;
}

export interface PortalPricingPlan {
  id: string;
  pricePerUnitBrl: number;
  minimumMonthlyBrl: number;
  minimumPriceId: string | null;
  unitPriceId: string;
  taxBehavior: string;
}

export interface PortalPricingChannelRate {
  overageRateBrl: number;
  priceId: string;
}

export interface PortalPricingChannelRates {
  sms: PortalPricingChannelRate | null;
  whatsapp: PortalPricingChannelRate | null;
}

export interface PortalPricingChannelBundle {
  channel: string;
  packageSize: number;
  priceAmount: number;
  currencyCode: string;
  priceId: string;
  productName: string;
  interval: string;
}

export interface PortalPricingCatalog {
  countryCode: string;
  countryName: string;
  countryFlag: string;
  currency: string;
  pricingAvailable: boolean;
  subscriptionPricingAvailable: boolean;
  plans: PortalPricingPlan[];
  channelRates: PortalPricingChannelRates;
  channelBundles: PortalPricingChannelBundle[];
  catalogVersion: string;
  usdToLocalFxRate?: number | null;
  fxRateDate?: string | null;
  smsPricingPublishable?: boolean;
  smsPricingStatus?: string;
  whatsappPricingPublishable?: boolean;
  whatsappPricingStatus?: string;
}

export interface PortalPricingMarginAudit {
  countryCode: string;
  providerCurrency: string;
  maximumOutboundCostPerSegment: number;
  minimumRetailPerSegment: number;
  localCurrencyCode: string | null;
  fxRate: number | null;
  fxRateDate: string | null;
  minimumRetailPerSegmentLocal: number | null;
  currentOveragePriceLocal: number | null;
  estimatedGrossMargin: number | null;
  bundleEstimatesJson: string;
  isPublishable: boolean;
  targetGrossMargin: number;
  status: string;
  validationNote: string;
  calculatedAt: string;
}

export interface PortalSession {
  accessToken: string;
  tenantId: string;
}

export interface CommonAreaItem {
  id: string;
  name: string;
  description: string;
  capacity: number | null;
  requireApproval: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCommonArea {
  name: string;
  description: string;
  capacity: number | null;
  requireApproval: boolean;
}

export interface UpdateCommonArea extends CreateCommonArea {
  isActive: boolean;
}

export interface CaseItem {
  id: string;
  reference: string;
  title: string;
  status: string;
  createdAt: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  publishedAt: string;
}

export interface ProposalItem {
  id: string;
  title: string;
  description: string;
  status: string;
  createdAt: string;
}


export type CaseStatus = "open" | "in_progress" | "resolved" | "closed";
export interface CreateCase { title: string; }
export interface CreateAnnouncement { title: string; body: string; publishImmediately: boolean; }
export interface CreateProposal { title: string; description?: string; }
export interface VoteOptionItem { id: string; label: string; sortOrder: number; voteCount: number; isMyOption: boolean; }
export interface VoteItem { id: string; title: string; description: string; status: string; startsAt: string | null; endsAt: string | null; hasVoted: boolean; options: VoteOptionItem[]; }
export interface CreateVote { title: string; description?: string; options: string[]; endsAt?: string | null; }
export interface BookingItem {
  id: string;
  facilityKey: string;
  residentSub: string;
  startsAt: string;
  endsAt: string;
  status: string;
  partySize: number;
}

export interface BookingStatusHistoryItem {
  previousStatus: string | null;
  newStatus: string;
  changedBySub: string;
  changedAt: string;
}

export interface FacilityBlockItem {
  id: string;
  facilityKey: string;
  startsAt: string;
  endsAt: string;
  reason: string;
}

export interface CreateBooking {
  facilityKey: string;
  startsAt: string;
  endsAt: string;
  partySize: number;
}

export interface CreateFacilityBlock {
  facilityKey: string;
  startsAt: string;
  endsAt: string;
  reason: string;
}

export class PortalApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "PortalApiError";
  }
}

/**
 * Thin typed client for the isolated Portal API.
 *
 * The caller must obtain the Cognito access token from the authenticated
 * session provider. This module deliberately does not persist tokens or
 * infer tenant identity from local UI state.
 */
export class PortalApiClient {
  constructor(
    private readonly baseUrl: string,
    private readonly getSession: () => PortalSession | null | Promise<PortalSession | null>,
  ) {}

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const session = await this.getSession();
    if (!session?.accessToken || !session.tenantId) {
      throw new PortalApiError(401, "Zaloguj się, aby kontynuować.");
    }

    const headers = new Headers(init.headers);
    headers.set("Accept", "application/json");
    headers.set("Authorization", `Bearer ${session.accessToken}`);
    headers.set("X-Tenant-Id", session.tenantId);
    if (init.body !== undefined) headers.set("Content-Type", "application/json");

    const response = await fetch(new URL(path, this.baseUrl), {
      ...init,
      headers,
      credentials: "omit",
      redirect: "error",
      cache: "no-store",
    });

    if (!response.ok) {
      const safeMessages: Record<number, string> = {
        400: "Dane żądania są nieprawidłowe.",
        401: "Sesja wygasła. Zaloguj się ponownie.",
        403: "Nie masz uprawnień do tej operacji.",
        404: "Nie znaleziono wskazanego elementu.",
        409: "Wybrany termin lub operacja są niedostępne.",
        429: "Zbyt wiele żądań. Spróbuj ponownie za chwilę.",
      };
      throw new PortalApiError(
        response.status,
        safeMessages[response.status] ?? "Nie udało się wykonać operacji.",
      );
    }

    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }

  getTenantSettings(): Promise<TenantSettings> {
    return this.request("/api/v1/tenant-settings");
  }

  getPricingCatalog(): Promise<PortalPricingCatalog> {
    return this.request("/api/v1/pricing/catalog");
  }

  getPricingMarginAudit(): Promise<PortalPricingMarginAudit> {
    return this.request("/api/v1/pricing/margin-audit");
  }

  updateTenantTimeZone(timeZone: string): Promise<void> {
    return this.request("/api/v1/tenant-settings/time-zone", {
      method: "PUT",
      body: JSON.stringify({ timeZone }),
    });
  }

  listCommonAreas(): Promise<CommonAreaItem[]> {
    return this.request("/api/v1/common-areas");
  }

  createCommonArea(input: CreateCommonArea): Promise<CommonAreaItem> {
    return this.request("/api/v1/common-areas", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  updateCommonArea(id: string, input: UpdateCommonArea): Promise<void> {
    return this.request(`/api/v1/common-areas/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(input),
    });
  }

  deactivateCommonArea(id: string): Promise<void> {
    return this.request(`/api/v1/common-areas/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  }

  createCase(input: CreateCase): Promise<unknown> {
    return this.request("/api/v1/cases", { method: "POST", body: JSON.stringify(input) });
  }

  listCases(): Promise<CaseItem[]> {
    return this.request("/api/v1/cases");
  }

  updateCaseStatus(caseId: string, status: CaseStatus): Promise<{ id: string; previousStatus: CaseStatus; status: CaseStatus }> {
    return this.request(`/api/v1/cases/${encodeURIComponent(caseId)}/status`, {
      method: "POST",
      body: JSON.stringify({ status }),
    });
  }

  listAnnouncements(): Promise<AnnouncementItem[]> {
    return this.request("/api/v1/announcements");
  }

  createAnnouncement(input: CreateAnnouncement): Promise<unknown> {
    return this.request("/api/v1/announcements", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  listProposals(): Promise<ProposalItem[]> {
    return this.request("/api/v1/proposals");
  }

  createProposal(input: CreateProposal): Promise<unknown> {
    return this.request("/api/v1/proposals", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  listBookings(): Promise<BookingItem[]> {
    return this.request("/api/v1/bookings");
  }

  updateBookingStatus(bookingId: string, status: "approved" | "rejected" | "cancelled"): Promise<unknown> {
    return this.request(`/api/v1/bookings/${encodeURIComponent(bookingId)}/status`, {
      method: "POST",
      body: JSON.stringify({ status }),
    });
  }

  listBookingHistory(bookingId: string): Promise<BookingStatusHistoryItem[]> {
    return this.request(`/api/v1/bookings/${encodeURIComponent(bookingId)}/history`);
  }

  createBooking(input: CreateBooking): Promise<unknown> {
    return this.request("/api/v1/bookings", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  listFacilityBlocks(): Promise<FacilityBlockItem[]> {
    return this.request("/api/v1/facility-blocks");
  }

  deleteFacilityBlock(id: string): Promise<void> {
    return this.request(`/api/v1/facility-blocks/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  }

  createFacilityBlock(input: CreateFacilityBlock): Promise<unknown> {
    return this.request("/api/v1/facility-blocks", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }
  listVotes(): Promise<VoteItem[]> {
    return this.request("/api/v1/votes");
  }

  createVote(input: CreateVote): Promise<unknown> {
    return this.request("/api/v1/votes", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  castVote(voteId: string, optionId: string): Promise<unknown> {
    return this.request(`/api/v1/votes/${encodeURIComponent(voteId)}/ballots`, {
      method: "POST",
      body: JSON.stringify({ optionId }),
    });
  }
}
