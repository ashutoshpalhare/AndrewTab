import { useEffect, useMemo, useState } from 'react';
  const [isOpen, setIsOpen] = useState(false);
import { Subscription, SubscriptionFilter } from '../types/subscription';
import { INITIAL_SUBSCRIPTIONS } from '../data/seed';
import { loadPersisted, savePersisted } from '../utils/storage';

export function useSubscriptionStore() {
  const [items, setItems] = useState<Subscription[]>(() =>
    loadPersisted(INITIAL_SUBSCRIPTIONS)
  );
  const [filter, setFilter] = useState<SubscriptionFilter>({
    query: '',
    category: 'All',
    status: 'all',
  });

  useEffect(() => {
    savePersisted(items);
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = filter.query.trim().toLowerCase();
    return items.filter((item) => {
      const matchesQuery = !q || item.title.toLowerCase().includes(q);
      const matchesCat = filter.category === 'All' || item.category === filter.category;
      const matchesStatus = filter.status === 'all' || item.status === filter.status;
      return matchesQuery && matchesCat && matchesStatus;
    });
  }, [items, filter]);

  const summary = useMemo(() => {
    const active = items.filter((i) => i.status === 'active');
    const totalMetric = active.reduce((sum, i) => sum + i.metricValue, 0);
    return {
      totalCount: items.length,
      activeCount: active.length,
      totalMetric,
    };
  }, [items]);

  function addItem(entry: Omit<Subscription, 'id' | 'createdAt' | 'updatedAt'>) {
    const now = new Date().toISOString();
    setItems((prev) => [
      { ...entry, id: crypto.randomUUID(), createdAt: now, updatedAt: now },
      ...prev,
    ]);
  }

  function toggleStatus(id: string) {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: item.status === 'active' ? 'paused' : 'active',
              updatedAt: new Date().toISOString(),
            }
          : item
      )
    );
  }

  function removeItem(id: string) {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  return {
    items,
    filteredItems,
    filter,
    setFilter,
    summary,
    addItem,
    toggleStatus,
    removeItem,
  };
}
// TODO: refine useSubscriptionStore.ts layout spacing
