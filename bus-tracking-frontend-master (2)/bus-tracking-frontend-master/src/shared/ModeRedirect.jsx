import React from 'react';
import { Navigate } from 'react-router-dom';

const getMode = () => {
  const userType = localStorage.getItem('user_type');
  if (userType === 'driver') {
    return 'driver';
  }

  const appMode = localStorage.getItem('app_mode');
  if (appMode === 'driver' || appMode === 'passenger') {
    return appMode;
  }

  return 'passenger';
};

const ModeRedirect = ({ passengerPath, driverPath }) => {
  const mode = getMode();
  const target = mode === 'driver' ? driverPath : passengerPath;
  return <Navigate to={target} replace />;
};

export default ModeRedirect;
