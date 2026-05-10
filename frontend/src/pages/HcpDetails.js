import React from 'react';
import { useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Card from '../components/Card';

export default function HcpDetails(){
  const { id } = useParams();
  const interactions = useSelector(s => s.interactions.items || []);
  // Try to treat the route `id` as the doctor's name when possible; otherwise show placeholder
  const docName = id || (interactions[0] && interactions[0].doctorName) || 'Unknown Doctor';
  const doc = {
    id: id,
    name: docName,
    speciality: '—',
    clinic: '',
    phone: '',
    email: '',
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-semibold">{doc.name}</h3>
          <div className="text-sm text-gray-500">{doc.speciality} — {doc.clinic}</div>
        </div>
        <div className="text-sm text-gray-500">Next follow-up: 2026-05-18</div>
      </div>

      <Card>
        <h4 className="font-semibold mb-2">Contact</h4>
        <div className="text-sm text-gray-700">Phone: {doc.phone}</div>
        <div className="text-sm text-gray-700">Email: {doc.email}</div>
      </Card>

      <Card>
        <h4 className="font-semibold mb-2">Previous Interactions</h4>
        <ul className="space-y-2 text-sm text-gray-600">
          {interactions.filter(i=> i.doctorName===doc.name).map(i=> (
            <li key={i.id} className="border-b py-2">{i.type} — {i.notes}</li>
          ))}
          {interactions.filter(i=> i.doctorName===doc.name).length===0 && <li className="text-gray-400">No interactions yet</li>}
        </ul>
      </Card>
    </div>
  );
}
