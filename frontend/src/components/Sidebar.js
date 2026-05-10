import React from 'react';
import { NavLink } from 'react-router-dom';

const items = [
  { to: '/', label: 'Dashboard', emoji: '🏠' },
  { to: '/log', label: 'Log Interaction', emoji: '💬' },
  { to: '/history', label: 'History', emoji: '📋' },
  { to: '/hcp/doc_1', label: 'HCPs', emoji: '🩺' },
];

export default function Sidebar() {
  return (
    <aside className="w-64 bg-white border-r p-4 hidden md:block">
      <div className="mb-6">
        <h3 className="text-xl font-semibold">AI-CRM HCP</h3>
        <p className="text-sm text-gray-500">Healthcare interactions</p>
      </div>
      <nav className="space-y-2">
        {items.map(it => (
          <NavLink key={it.to} to={it.to} className={({isActive}) => `flex items-center gap-3 p-2 rounded-md ${isActive? 'bg-gray-100 font-medium':''}`}>
            <span className="text-lg">{it.emoji}</span>
            <span>{it.label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
