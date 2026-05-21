import apiClient from '../api/client';

export interface PlanPrice {
  id: string;
  planId: string;
  country: string;
  currency: string;
  amount: number;
  interval: string;
}

export interface Plan {
  id: string;
  name: string;
  description: string;
  features: Record<string, any>;
  isActive: boolean;
  prices: PlanPrice[];
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  features: Record<string, any>;
}

export interface SubscriptionStatus {
  id: string;
  status: "base" | "trialing" | "active" | "attention" | "cancelled" | "expired" | "non_renewing";
  plan: SubscriptionPlan;
  amount: number;
  currency: "NGN" | "USD" | "GBP" | null;
  currencySource?: string;
  interval: "monthly" | "quarterly" | "biannually" | "annually" | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  isTrial: boolean;
  daysLeft: number;
  trialEndDate: string | null;
  extraPaidSlots?: number;
  nextPlan?: {
    name: string;
    scheduledFor: string;
  } | null;
}

export interface SubscriptionStatusResponse {
  hasSubscription: boolean;
  subscription: SubscriptionStatus | null;
}

export interface InitializeSubscriptionRequest {
  planId: string;
  interval: string;
  currency: string;
  callbackUrl?: string;
}

export interface InitializeSubscriptionResponse {
  authorizationUrl?: string;
  accessCode?: string | null;
  reference?: string;
  isDirectUpgrade?: boolean;
  isScheduledDowngrade?: boolean;
  effectiveDate?: string;
  planName?: string;
}

export interface SubscriptionInvoice {
  id: string;
  amount?: number;
  currency?: string;
  status?: string;
  createdAt?: string;
  paidAt?: string;
  invoiceUrl?: string | null;
  hostedInvoiceUrl?: string | null;
  downloadUrl?: string | null;
  reference?: string;
}

const unwrapData = <T>(payload: any): T => (payload?.data ?? payload) as T;

const subscriptionService = {
  async getPlans(): Promise<Plan[]> {
    const response = await apiClient.get('/subscriptions/plans');
    const data = unwrapData<{ plans?: Plan[] } | Plan[]>(response.data);

    return Array.isArray(data) ? data : data?.plans || [];
  },
  async getStatus(): Promise<SubscriptionStatusResponse> {
    const response = await apiClient.get('/subscriptions/status');
    return unwrapData<SubscriptionStatusResponse>(response.data);
  },
  async verify(reference: string): Promise<{ status?: string; message?: string; subscription?: SubscriptionStatus | null }> {
    const response = await apiClient.get(`/subscriptions/verify?reference=${encodeURIComponent(reference)}`);
    return unwrapData(response.data);
  },
  async getInvoices(): Promise<SubscriptionInvoice[]> {
    const response = await apiClient.get("/subscriptions/invoices");
    const data = unwrapData<{ invoices?: SubscriptionInvoice[] } | SubscriptionInvoice[]>(response.data);
    return Array.isArray(data) ? data : data?.invoices || [];
  },
};

export default subscriptionService;
