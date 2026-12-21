import { useCallback } from 'react';
import { getJson } from '../api/client.js';
import { useApiData } from '../api/useApiData.js';
import { CapabilityCard } from './CapabilityCard.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const load = useCallback(
    () => getJson<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard'),
    [],
  );
  const { data, error, loading } = useApiData(load);
  const leaderboard = data?.leaderboard ?? [];
  return (
    <CapabilityCard
      title="Leaderboard"
      description="Compare team point totals."
      loading={loading}
      error={error}
      empty={!loading && !error && leaderboard.length === 0}
      emptyText="No leaderboard rankings found."
    >
      <ol>
        {leaderboard.map((entry) => (
          <li key={entry.rank}>
            {entry.teamName}: {entry.totalPoints} points
          </li>
        ))}
      </ol>
    </CapabilityCard>
  );
}
