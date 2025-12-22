import { useState } from 'react';
import { Subscription } from '../types/subscription';
import { INITIAL_SUBSCRIPTIONS } from '../data/seed';

export function useSubscriptionStore() {
  const [items, setItems] = useState<Subscription[]>(INITIAL_SUBSCRIPTIONS);

  function addItem(entry: Omit<Subscription, 'id' | 'createdAt' | 'updatedAt'>) {
    const now = new Date().toISOString();
    setItems((prev) => [
      { ...entry, id: crypto.randomUUID(), createdAt: now, updatedAt: now },
      ...prev,
    ]);
  }

  return { items, addItem };
}
