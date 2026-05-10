import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import Card from '../components/Card';
import { fetchInteractions } from '../redux/slices/interactionsSlice';

export default function InteractionHistory() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const interactions = useSelector(s => s.interactions.items);
  const loading = useSelector(s => s.interactions.loading);
  const [q, setQ] = useState('');

  // Hydrate the store from the backend on first load
  useEffect(() => {
    dispatch(fetchInteractions());
  }, [dispatch]);

  // Guard against undefined clinic to avoid .toLowerCase() crash
  const filtered = interactions.filter(i => {
    const name = (i.doctorName || '').toLowerCase();
    const clinic = (i.clinic || '').toLowerCase();
    return name.includes(q.toLowerCase()) || clinic.includes(q.toLowerCase());
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Interaction History</h3>
        <input
          value={q}
          onChange={e => setQ(e.target.value)}
          placeholder="Search by doctor or clinic…"
          className="border p-2 rounded text-sm"
        />
      </div>

      <Card>
        {loading ? (
          <p className="text-sm text-gray-400 py-4 text-center">Loading…</p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-gray-400 py-4 text-center">No interactions found.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500">
                <th className="py-2">Doctor</th>
                <th>Clinic</th>
                <th>Type</th>
                <th>Priority</th>
                <th>Follow-Up</th>
                <th>Sentiment</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(i => (
                <tr key={i.id} className="border-t">
                  <td className="py-2">{i.doctorName}</td>
                  <td>{i.clinic || '—'}</td>
                  <td>{i.type}</td>
                  <td>
                    <span className="px-2 py-1 bg-yellow-100 rounded text-xs">
                      {i.priority}
                    </span>
                  </td>
                  <td>{i.followUp || '—'}</td>
                  <td>{i.sentiment || '—'}</td>
                  <td>
                    <button
                      className="text-sm text-blue-600 hover:underline"
                      onClick={() => navigate(`/hcp/${encodeURIComponent(i.doctorName)}`)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
