import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Login from '../pages/Login';
import Dashboard from '../pages/Dashboard';
import LogInteraction from '../pages/LogInteraction';
import InteractionHistory from '../pages/InteractionHistory';
import HcpDetails from '../pages/HcpDetails';
import MainLayout from '../layouts/MainLayout';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login/>} />
      <Route path="/" element={<MainLayout />}>
        <Route index element={<Dashboard/>} />
        <Route path="log" element={<LogInteraction/>} />
        <Route path="history" element={<InteractionHistory/>} />
        <Route path="hcp/:id" element={<HcpDetails/>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
