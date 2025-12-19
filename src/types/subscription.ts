export type SubscriptionCategory = 'Infrastructure' | 'Design' | 'Analytics' | 'Productivity';

export interface Subscription {
  id: string;
  title: string;
  category: SubscriptionCategory;
  metricValue: number;
  createdAt: string;
}
