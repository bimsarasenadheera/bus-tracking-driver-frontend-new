import React, { useState, useEffect } from "react";
import { useNavigate } from 'react-router-dom';
import './Home.css';
import logo from '../../assets/Logo.png';
import { driverService } from '../../services';

const Home = () => {
    const navigate = useNavigate();
    const [driverInfo, setDriverInfo] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const driverId = localStorage.getItem('user_id');
        if (!driverId) {
            navigate('/');
            return;
        }

        const fetchDriverInfo = async () => {
            try {
                setLoading(true);
                const response = await driverService.getProfile(driverId);
                const driverData = response.driver || response;
                setDriverInfo(driverData);
                setError(null);
            } catch (err) {
                console.error('Error fetching driver info:', err);
                setError(err.message || 'Failed to load driver information');
            } finally {
                setLoading(false);
            }
        };

        fetchDriverInfo();
    }, [navigate]);

    const handleLogout = () => {
        // Stop background location sharing when logging out
        if (window.geoWatchId) {
            navigator.geolocation.clearWatch(window.geoWatchId);
            window.geoWatchId = null;
        }

        localStorage.removeItem('auth_token');
        localStorage.removeItem('user_id');
        localStorage.removeItem('user_type');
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
                {loading && <div className="loading-message">Loading driver information...</div>}
                {error && <div className="error-message">{error}</div>}
                
                {driverInfo && (
                    <>
                        <div className="welcome-section">
                            <div className="welcome-card">
                                <h2>Welcome {driverInfo.name ? driverInfo.name.split(' ')[0] : 'Driver'}</h2>
                                <div className="bus-status">
                                    <span className="status-badge active">● Active</span>
                                </div>

                                <div className="bus-info-grid">
                                    <div className="info-item">
                                        <div className="info-label">Email</div>
                                        <div className="info-value">{driverInfo.email}</div>
                                    </div>
                                    <div className="info-item">
                                        <div className="info-label">Phone</div>
                                        <div className="info-value">{driverInfo.phone || 'N/A'}</div>
                                    </div>
                                </div>

                                <img src={logo} alt="Bus" className="bus-image" />
                            </div>
                        </div>

                        <div className="features-container">
                            <div className="features-section">
                                <h3 className="section-title">Quick Actions</h3>
                                <div className="features-grid">
                                    <div className="feature-card" onClick={() => handleNavigation('/tracking')}>
                                        <div className="feature-icon">📍</div>
                                        <h4>Share Location</h4>
                                        <p>Enable real-time location tracking</p>
                                    </div>

                                    <div className="feature-card" onClick={() => handleNavigation('/profile')}>
                                        <div className="feature-icon">👤</div>
                                        <h4>My Profile</h4>
                                        <p>View and edit your profile</p>
                                    </div>

                                    <div className="feature-card" onClick={() => handleNavigation('/home')}>
                                        <div className="feature-icon">🕐</div>
                                        <h4>Schedule</h4>
                                        <p>View your daily schedule</p>
                                    </div>

                                    <div className="feature-card" onClick={() => handleNavigation('/home')}>
                                        <div className="feature-icon">📢</div>
                                        <h4>Announcements</h4>
                                        <p>Important updates and alerts</p>
                                    </div>
                                </div>
                            </div>

                            <div className="stats-section">
                                <h3 className="section-title">Profile Details</h3>
                                <div className="stats-card">
                                    <div className="stat-item">
                                        <div className="stat-label">License ID</div>
                                        <div className="stat-value">{driverInfo.drivingLicenseId || 'N/A'}</div>
                                    </div>
                                    <div className="stat-item">
                                        <div className="stat-label">NIC Number</div>
                                        <div className="stat-value">{driverInfo.nic || 'N/A'}</div>
                                    </div>
                                    <div className="stat-item">
                                        <div className="stat-label">Status</div>
                                        <div className="stat-value">{driverInfo.status || 'Active'}</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </main>
        </div>
    );
}

export default Home;
