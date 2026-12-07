export interface UserProfile {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
  memberships: MembershipItem[];
}

export interface MembershipItem {
  id: string;
  role: string;
  organizationId: string;
  organization: {
    id: string;
    name: string;
    slug: string;
    country: string;
    currency: string;
    plan: string;
    brandColor: string;
    subscription?: {
      plan: string;
      status: string;
      billingCycle: string;
      amountInr: number;
      currentPeriodEnd: string;
    } | null;
  };
}

export interface EventSummary {
  id: string;
  organizationId: string;
  title: string;
  slug: string;
  category: string;
  status: string;
  description?: string | null;
  venue: string;
  city: string;
  country: string;
  startDate: string;
  endDate: string;
  capacity: number;
  targetBudget: number;
  currency: string;
  isPublic: boolean;
  _count?: {
    chapters: number;
    tasks: number;
    guests: number;
    ticketTiers: number;
    passes: number;
    eventVendors: number;
    expenses: number;
  };
}
