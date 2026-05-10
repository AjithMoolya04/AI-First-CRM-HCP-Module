import React from 'react';

export default function Topbar() {
  return (
    <header className="flex items-center justify-between bg-white p-4 border-b">
      <div className="flex items-center gap-4">
        <button className="md:hidden px-2 py-1 rounded bg-gray-100">Menu</button>
        <h2 className="text-lg font-semibold">CRM Dashboard</h2>
      </div>
      <div className="flex items-center gap-3">
        <button className="p-2 rounded hover:bg-gray-100">🌗</button>
        <button className="relative p-2 rounded hover:bg-gray-100">🔔</button>
        <div className="ml-2 w-8 h-8 bg-gray-200 rounded-full" />
      </div>
    </header>
  );
}
