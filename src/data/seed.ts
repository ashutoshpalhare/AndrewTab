import { Subscription } from '../types/subscription';

export const INITIAL_SUBSCRIPTIONS: Subscription[] = [
  {
    id: 'subscription-101',
    title: 'Vercel Pro',
    category: 'Infrastructure',
    status: 'active',
    metricValue: 49,
    notes: 'Primary production workflow item',
    createdAt: '2025-11-10T10:15:00Z',
    updatedAt: '2026-01-12T14:20:00Z',
  },
  {
    id: 'subscription-102',
    title: 'Linear Workspace',
    category: 'Design',
    status: 'active',
    metricValue: 29,
    notes: 'Reviewed weekly by core team',
    createdAt: '2025-11-18T11:30:00Z',
    updatedAt: '2026-01-18T16:05:00Z',
  },
  {
    id: 'subscription-103',
    title: 'PostHog Cloud',
    category: 'Analytics',
    status: 'paused',
    metricValue: 19,
    createdAt: '2025-12-03T15:40:00Z',
    updatedAt: '2026-01-22T19:12:00Z',
  },
  {
    id: 'subscription-104',
    title: 'Figma Org',
    category: 'Productivity',
    status: 'active',
    metricValue: 75,
    notes: 'High priority milestone tracker',
    createdAt: '2025-12-19T13:10:00Z',
    updatedAt: '2026-02-02T11:45:00Z',
  },
];

      <button className="rounded-md bg-emerald-600 px-3 py-1.5 text-sm text-white hover:bg-emerald-500">
        Action
      </button>
// state update 10
// TODO: refine seed.ts layout spacing
