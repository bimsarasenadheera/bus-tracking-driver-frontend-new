import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../tracking/Tracking.css';
import logo from '../../assets/Logo.png';

const Notifications = () => {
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
                        <h1>Notifications & Alerts</h1>
                    </div>
                    <div className="header-actions">
                        <button onClick={handleBack} className="btn-back">Back</button>
                        <button onClick={handleLogout} className="btn-logout">Logout</button>
                    </div>
                </div>
            </header>

            <main className="page-content">
                <div className="content-card">
                    <div className="page-icon">🔔</div>
                    <h2>Stay Updated with Alerts</h2>
                    <p>Receive real-time notifications about bus delays, changes, and updates.</p>
                    
                    <div className="info-section">
                        <h3>Notification Types:</h3>
                        <ul>
                            <li>Bus delay and cancellation alerts</li>
                            <li>Route change notifications</li>
                            <li>Custom alerts for your favorite routes</li>
                            <li>Arrival reminders</li>
                            <li>Emergency and weather alerts</li>
                            <li>Service announcements</li>
                        </ul>
                    </div>

                    <div className="map-placeholder">
                        <p>🔔 Notification list will be displayed here</p>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Notifications;
