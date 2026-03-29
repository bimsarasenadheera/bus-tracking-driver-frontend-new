import React from 'react';
import { Routes, Route } from 'react-router-dom';
import AuthPage from '../../features/auth/AuthPage';
import Home from '../../features/home/Home';
import Tracking from '../../features/tracking/Tracking';
import RoutesPage from '../../features/routes/Routes';
import Schedule from '../../features/schedule/Schedule';
import Notifications from '../../features/notifications/Notifications';

const PassengerRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<AuthPage />} />
      <Route path="/home" element={<Home />} />
      <Route path="/tracking" element={<Tracking />} />
      <Route path="/routes" element={<RoutesPage />} />
      <Route path="/schedule" element={<Schedule />} />
      <Route path="/notifications" element={<Notifications />} />
    </Routes>
  );
};

export default PassengerRoutes;
