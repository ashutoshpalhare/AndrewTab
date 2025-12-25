import { describe, expect, it } from 'vitest';
import { exportToCsv } from '../utils/storage';
import { INITIAL_SUBSCRIPTIONS } from '../data/seed';

describe('Tabliss CSV exporter', () => {
  it('serializes header and all seeded rows cleanly', () => {
    const csv = exportToCsv(INITIAL_SUBSCRIPTIONS);
    const lines = csv.trim().split('\n');
    expect(lines[0]).toContain('id,title,category,status');
    expect(lines.length).toBe(INITIAL_SUBSCRIPTIONS.length + 1);
  });
});
