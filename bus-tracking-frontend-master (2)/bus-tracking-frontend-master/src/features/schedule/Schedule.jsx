import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../tracking/Tracking.css';
import logo from '../../assets/Logo.png';

const Schedule = () => {
    const navigate = useNavigate();

    const handleLogout = () => {
        navigate('/');
    };

    const handleBack = () => {
        navigate('/home');
    };

    return (
        <div className="page-container">
            
            <header className="page-header">
                <div className="header-content">
                    <div className="header-logo-section">
                        <img src={logo} alt="Logo" className="header-logo" />
                        <h1>Arrival Time & Schedule</h1>
                    </div>
                    <div className="header-actions">
                        <button onClick={handleBack} className="btn-back">Back</button>
                        <button onClick={handleLogout} className="btn-logout">Logout</button>
                    </div>
                </div>
            </header>

            <main className="page-content">
                <div className="content-card">
                    <div className="page-icon">⏰</div>
                    <h2>Bus Schedule & Timing</h2>
                    <p>Get estimated arrival times and view complete bus schedules.</p>
                    
                    <div className="info-section">
                        <h3>Schedule Features:</h3>
                        <ul>
                            <li>Real-time estimated arrival times</li>
                            <li>Daily schedule for all routes</li>
                            <li>First and last bus timings</li>
                            <li>Delay notifications and updates</li>
                            <li>Weekend and holiday schedules</li>
                            <li>Set alerts for specific times</li>
                        </ul>
                    </div>

                    <div className="map-placeholder">
                        <p>⏱️ Schedule table will be displayed here</p>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Schedule;
