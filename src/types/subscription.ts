export type SubscriptionCategory = 'Infrastructure' | 'Design' | 'Analytics' | 'Productivity';

export type SubscriptionStatus = 'active' | 'paused' | 'archived';

export interface Subscription {
  id: string;
  title: string;
  category: SubscriptionCategory;
  status: SubscriptionStatus;
  metricValue: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriptionFilter {
  query: string;
  category: SubscriptionCategory | 'All';
  status: SubscriptionStatus | 'all';
}
