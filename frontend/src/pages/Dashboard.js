import React, { useEffect } from 'react';
import Card from '../components/Card';
import { useSelector, useDispatch } from 'react-redux';
import { fetchInteractions } from '../redux/slices/interactionsSlice';

export default function Dashboard() {
  const dispatch = useDispatch();
  const interactions = useSelector(s => s.interactions.items);
  const loading = useSelector(s => s.interactions.loading);
  const error = useSelector(s => s.interactions.error);

  // Hydrate the store from the backend on first load
  useEffect(() => {
    dispatch(fetchInteractions());
  }, [dispatch]);

  const upcomingFollowUps = interactions.filter(i => i.followUp).length;
  const pendingActions = interactions.filter(i => i.status === 'Planned').length;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {error && (
        <div className="md:col-span-3 bg-red-50 text-red-600 text-sm rounded-md p-3">
          ⚠️ Could not reach backend: {error}. Showing locally saved data only.
        </div>
      )}

      <Card>
        <h4 className="text-sm text-gray-500">Total HCP Interactions</h4>
        <div className="text-2xl font-semibold">
          {loading ? '…' : interactions.length}
        </div>
      </Card>
      <Card>
        <h4 className="text-sm text-gray-500">Upcoming Follow-Ups</h4>
        <div className="text-2xl font-semibold">
          {loading ? '…' : upcomingFollowUps}
        </div>
      </Card>
      <Card>
        <h4 className="text-sm text-gray-500">Pending Actions</h4>
        <div className="text-2xl font-semibold">
          {loading ? '…' : pendingActions}
        </div>
      </Card>

      <div className="md:col-span-3">
        <Card>
          <h4 className="text-lg font-semibold mb-2">Recent Activities</h4>
          {loading ? (
            <p className="text-sm text-gray-400">Loading…</p>
          ) : interactions.length === 0 ? (
            <p className="text-sm text-gray-400">No interactions yet. Log one to get started.</p>
          ) : (
            <ul className="space-y-2 text-sm text-gray-600">
              {interactions.slice(0, 5).map(i => (
                <li key={i.id} className="border-b py-2">
                  <div className="flex justify-between">
                    <div>{i.doctorName}{i.clinic ? ` — ${i.clinic}` : ''}</div>
                    <div className="text-xs text-gray-400">{i.type}</div>
                  </div>
                  <div className="text-gray-500 text-sm">{i.notes}</div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
