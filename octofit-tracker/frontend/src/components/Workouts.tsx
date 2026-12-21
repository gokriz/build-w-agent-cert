import { useCallback } from 'react';
import { getJson } from '../api/client.js';
import { useApiData } from '../api/useApiData.js';
import { CapabilityCard } from './CapabilityCard.js';

type WorkoutSuggestion = { title: string; reason: string };

export default function Workouts() {
  const email = encodeURIComponent('mona@example.com');
  const load = useCallback(
    () => getJson<{ suggestions: WorkoutSuggestion[] }>(
      `/api/workouts/suggestions/${email}`,
    ),
    [email],
  );
  const { data, error, loading } = useApiData(load);
  const suggestions = data?.suggestions ?? [];
  return (
    <CapabilityCard
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      loading={loading}
      error={error}
      empty={!loading && !error && suggestions.length === 0}
      emptyText="No workout suggestions found."
    >
      <ul>
        {suggestions.map((suggestion, index) => (
          <li key={`${suggestion.title}-${index}`}>
            {suggestion.title}: {suggestion.reason}
          </li>
        ))}
      </ul>
    </CapabilityCard>
  );
}
