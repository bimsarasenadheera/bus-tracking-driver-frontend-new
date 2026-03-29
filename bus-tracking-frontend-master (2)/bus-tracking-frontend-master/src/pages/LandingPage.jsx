import React from 'react';
import { useNavigate } from 'react-router-dom';
import './LandingPage.css';

const LandingPage = () => {
  const navigate = useNavigate();

  const goToPassenger = () => {
    localStorage.setItem('app_mode', 'passenger');
    navigate('/passenger');
  };

  const goToDriver = () => {
    localStorage.setItem('app_mode', 'driver');
    navigate('/driver');
  };

  return (
    <div className="landing-page">
      <div className="landing-card">
        <h1>Welcome Route Lanka !</h1>
        <p>Select how you want to continue.</p>
        <div className="landing-actions">
          <button type="button" onClick={goToPassenger}>Passenger</button>
          <button type="button" onClick={goToDriver}>Driver</button>
        </div>
      </div>
    </div>
  );
};

export default LandingPage;
