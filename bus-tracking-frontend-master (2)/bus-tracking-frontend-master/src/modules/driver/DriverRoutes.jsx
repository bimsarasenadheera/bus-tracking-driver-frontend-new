import React from 'react';
import { Routes, Route } from 'react-router-dom';
import AuthPage from './features/auth/AuthPage';
import Home from './features/home/Home';
import Profile from './features/profile/Profile';
import Tracking from './features/tracking/Tracking';
import AddBus from './features/bus/AddBus';

const DriverRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<AuthPage />} />
      <Route path="/home" element={<Home />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/tracking" element={<Tracking />} />
      <Route path="/add-bus" element={<AddBus />} />
    </Routes>
  );
};

export default DriverRoutes;
