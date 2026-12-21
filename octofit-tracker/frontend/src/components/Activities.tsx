import { useCallback } from 'react';
import { getJson } from '../api/client.js';
import { useApiData } from '../api/useApiData.js';
import { CapabilityCard } from './CapabilityCard.js';

type Activity = { type: string; minutes: number; points: number };

export default function Activities() {
  const load = useCallback(
    () => getJson<{ activities: Activity[] }>('/api/activities'),
    [],
  );
  const { data, error, loading } = useApiData(load);
  const activities = data?.activities ?? [];
  return (
    <CapabilityCard
      title="Activities"
      description="Track student activity minutes and points."
      loading={loading}
      error={error}
      empty={!loading && !error && activities.length === 0}
      emptyText="No activities found."
    >
      <ul>
        {activities.map((activity, index) => (
          <li key={`${activity.type}-${index}`}>
            {activity.type}: {activity.minutes} minutes, {activity.points} points
          </li>
        ))}
      </ul>
    </CapabilityCard>
  );
}
