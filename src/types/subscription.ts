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

      <section className="mt-6 rounded-lg border border-zinc-800 bg-zinc-900/50 p-5">
        <h3 className="text-sm font-medium text-zinc-200">New section</h3>
        <p className="mt-1 text-xs text-zinc-400">Added in recent update</p>
      </section>
// Tabliss update
