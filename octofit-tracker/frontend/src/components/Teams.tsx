import { useCallback } from 'react';
import { getJson } from '../api/client.js';
import { useApiData } from '../api/useApiData.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = { name: string; members: string[] };

export default function Teams() {
  const load = useCallback(
    () => getJson<{ teams: Team[] }>('/api/teams'),
    [],
  );
  const { data, error, loading } = useApiData(load);
  const teams = data?.teams ?? [];
  return (
    <CapabilityCard
      title="Teams"
      description="Manage teams and members."
      loading={loading}
      error={error}
      empty={!loading && !error && teams.length === 0}
      emptyText="No teams found."
    >
      <ul>
        {teams.map((team, index) => (
          <li key={`${team.name}-${index}`}>
            {team.name} — Members: {team.members.join(', ')}
          </li>
        ))}
      </ul>
    </CapabilityCard>
  );
}
