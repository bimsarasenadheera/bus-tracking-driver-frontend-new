import React from "react";
import { useNavigate } from 'react-router-dom';
import './Home.css';
import logo from '../../assets/Logo.png';

const Home = () => {
    const navigate = useNavigate();

    const handleLogout = () => {
        // Add your logout logic here
        navigate('/');
    };

    const handleNavigation = (path) => {
        navigate(path);
    };

    return (
        <div className="home-container">
            
            <header className="home-header">
                <div className="header-content">
                    <div className="header-logo-section">
                        <img src={logo} alt="Logo" className="header-logo" />
                        <h1>Bus Tracking System</h1>
                    </div>
                    <button onClick={handleLogout} className="btn-logout">
                        Logout
                    </button>
                </div>
            </header>

            <main className="home-main">
                <div className="features-grid">
                    <div className="feature-card" onClick={() => handleNavigation('/tracking')}>
                        <div className="feature-icon">🚌</div>
                        <h3>Real-Time Tracking</h3>
                        <p>Track your bus location in real-time on the map</p>
                    </div>

                    <div className="feature-card" onClick={() => handleNavigation('/routes')}>
                        <div className="feature-icon">📍</div>
                        <h3>Route Information</h3>
                        <p>View complete route details and stops</p>
                    </div>

                    <div className="feature-card" onClick={() => handleNavigation('/schedule')}>
                        <div className="feature-icon">⏰</div>
                        <h3>Arrival Time</h3>
                        <p>Get estimated arrival time at your stop</p>
                    </div>

                    <div className="feature-card" onClick={() => handleNavigation('/notifications')}>
                        <div className="feature-icon">🔔</div>
                        <h3>Notifications</h3>
                        <p>Receive alerts for bus delays and updates</p>
                    </div>
                </div>

            </main>
        </div>
    );
}

export default Home;
