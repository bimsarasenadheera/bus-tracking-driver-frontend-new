import React, { useState, useEffect } from "react";
import { useNavigate } from 'react-router-dom';
import './Profile.css';
import { driverService } from '../../services';
import { API_ENDPOINTS } from '../../config/api';

const Profile = () => {
    const navigate = useNavigate();
    const [isEditing, setIsEditing] = useState(false);
    const [profileData, setProfileData] = useState(null);
    const [editData, setEditData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [saving, setSaving] = useState(false);
    const [buses, setBuses] = useState([]);
    const [routeLocations, setRouteLocations] = useState([]);
    const [citiesLoading, setCitiesLoading] = useState(true);

    useEffect(() => {
        const driverId = localStorage.getItem('user_id');
        if (!driverId) {
            navigate('/');
            return;
        }

        const fetchProfile = async () => {
            try {
                setLoading(true);
                const response = await driverService.getProfile(driverId);
                const driverData = response.driver || response;
                setProfileData(driverData);
                setEditData(driverData);
                setError(null);
            } catch (err) {
                console.error('Error fetching profile:', err);
                setError(err.message || 'Failed to load profile');
            } finally {
                setLoading(false);
            }
        };

        const fetchBuses = async () => {
            try {
                const response = await driverService.getMyBuses();
                setBuses(response.buses || []);
            } catch (err) {
                console.error('Error fetching buses:', err);
            }
        };

        const fetchCities = async () => {
            try {
                const response = await fetch(API_ENDPOINTS.getCities);
                const data = await response.json();
                if (data && data.cities && data.cities.length > 0) {
                    setRouteLocations(data.cities.map(city => city.name).sort());
                }
            } catch (error) {
                console.error("Error fetching cities:", error);
            } finally {
                setCitiesLoading(false);
            }
        };

        fetchProfile();
        fetchBuses();
        fetchCities();
    }, [navigate]);

    useEffect(() => {
        const fetchRouteNumber = async () => {
            if (isEditing && editData?.routeStartingLocation && editData?.routeEndingLocation) {
                try {
                    // Check forward direction
                    const url1 = `${API_ENDPOINTS.getPublicRoutes}?startCity=${encodeURIComponent(editData.routeStartingLocation)}&endCity=${encodeURIComponent(editData.routeEndingLocation)}`;
                    const response1 = await fetch(url1);
                    const data1 = await response1.json();
                    if (data1 && data1.routes && data1.routes.length > 0) {
                        setEditData(prev => ({
                            ...prev,
                            busRouteNumber: data1.routes[0].routeNumber
                        }));
                        return;
                    }

                    // Check reverse direction
                    const url2 = `${API_ENDPOINTS.getPublicRoutes}?startCity=${encodeURIComponent(editData.routeEndingLocation)}&endCity=${encodeURIComponent(editData.routeStartingLocation)}`;
                    const response2 = await fetch(url2);
                    const data2 = await response2.json();
                    if (data2 && data2.routes && data2.routes.length > 0) {
                        setEditData(prev => ({
                            ...prev,
                            busRouteNumber: data2.routes[0].routeNumber
                        }));
                    }
                } catch (error) {
                    console.error("Error fetching route number:", error);
                }
            }
        };
        fetchRouteNumber();
    }, [isEditing, editData?.routeStartingLocation, editData?.routeEndingLocation]);

    const handleEditChange = (e) => {
        const { name, value } = e.target;
        setEditData({
            ...editData,
            [name]: value
        });
    };

    const handleSelectActiveBus = async (busId) => {
        try {
            const response = await driverService.selectActiveBus(busId);
            const updatedDriver = response.driver || response;
            setProfileData(updatedDriver);
            setEditData(updatedDriver);
            alert('Active bus updated successfully!');
        } catch (err) {
            console.error('Error selecting active bus:', err);
            alert(err.message || 'Failed to select active bus');
        }
    };

    const handleResetActiveBus = async () => {
        try {
            const response = await driverService.resetActiveBus();
            const updatedDriver = response.driver || response;
            setProfileData(updatedDriver);
            setEditData(updatedDriver);
            alert('Reverted to original signup bus successfully!');
        } catch (err) {
            console.error('Error resetting active bus:', err);
            alert(err.message || 'Failed to revert to original bus');
        }
    };

    const handleSaveChanges = async () => {
        try {
            setSaving(true);
            const driverId = localStorage.getItem('user_id');
            const response = await driverService.updateDetails(driverId, editData);
            const updatedData = response.driver || editData;
            setProfileData(updatedData);
            setIsEditing(false);
            setError(null);
            alert('Profile updated successfully!');
        } catch (err) {
            console.error('Error saving profile:', err);
            setError(err.message || 'Failed to save profile');
        } finally {
            setSaving(false);
        }
    };

    const handleCancel = () => {
        setEditData(profileData);
        setIsEditing(false);
    };

    return (
        <div className="profile-container">
            <header className="profile-header">
                <h1>My Profile</h1>
                <button 
                    onClick={() => navigate('/home')} 
                    className="btn-back"
                >
                    ← Back to Home
                </button>
            </header>

            <main className="profile-main">
                {loading && <div className="loading-message">Loading profile...</div>}
                {error && <div className="error-message">{error}</div>}
                
                {profileData && (
                    <div className="profile-card">
                        <div className="profile-header-section">
                            <div className="profile-avatar">
                                <span>{profileData.name?.charAt(0) || 'D'}</span>
                            </div>
                            <div className="profile-intro">
                                <h2>{profileData.name || 'Driver'}</h2>
                                <p className="profile-role">Professional Bus Driver</p>
                                <p className="profile-email">{profileData.email}</p>
                            </div>
                            {!isEditing && (
                                <div className="profile-header-actions">
                                    <button 
                                        onClick={() => navigate('/add-bus')}
                                        className="btn-add-bus"
                                    >
                                        🚌 Add Bus
                                    </button>
                                    <button 
                                        onClick={() => setIsEditing(true)}
                                        className="btn-edit"
                                    >
                                        Edit Profile
                                    </button>
                                </div>
                            )}
                        </div>

                        {isEditing && editData ? (
                            <form className="profile-form">
                                <div className="form-section">
                                    <h3>Personal Information</h3>
                                    <div className="form-grid">
                                        <div className="form-group">
                                            <label>Full Name</label>
                                            <input
                                                type="text"
                                                name="name"
                                                value={editData.name || ''}
                                                onChange={handleEditChange}
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label>Email Address</label>
                                            <input
                                                type="email"
                                                name="email"
                                                value={editData.email || ''}
                                                onChange={handleEditChange}
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label>Phone Number</label>
                                            <input
                                                type="tel"
                                                name="phone"
                                                value={editData.phone || ''}
                                                onChange={handleEditChange}
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label>Bus Number</label>
                                            <input
                                                type="text"
                                                name="busNumber"
                                                value={editData.busNumber || ''}
                                                onChange={handleEditChange}
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label>Bus Route Number</label>
                                            <input
                                                type="text"
                                                name="busRouteNumber"
                                                value={editData.busRouteNumber || ''}
                                                onChange={handleEditChange}
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label>Route Starting Location</label>
                                            <select
                                                name="routeStartingLocation"
                                                value={editData.routeStartingLocation || ''}
                                                onChange={handleEditChange}
                                                disabled={citiesLoading}
                                            >
                                                <option value="">{citiesLoading ? 'Loading cities...' : 'Select starting location...'}</option>
                                                {routeLocations.map((location, index) => (
                                                    <option key={index} value={location}>
                                                        {location}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="form-group">
                                            <label>Route Ending Location</label>
                                            <select
                                                name="routeEndingLocation"
                                                value={editData.routeEndingLocation || ''}
                                                onChange={handleEditChange}
                                                disabled={citiesLoading}
                                            >
                                                <option value="">{citiesLoading ? 'Loading cities...' : 'Select ending location...'}</option>
                                                {routeLocations.map((location, index) => (
                                                    <option key={index} value={location}>
                                                        {location}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                <div className="form-section">
                                    <h3>License Information</h3>
                                    <div className="form-grid">
                                        <div className="form-group">
                                            <label>NIC Number</label>
                                            <input
                                                type="text"
                                                name="nic"
                                                value={editData.nic || ''}
                                                onChange={handleEditChange}
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label>Driving License ID</label>
                                            <input
                                                type="text"
                                                name="drivingLicenseId"
                                                value={editData.drivingLicenseId || ''}
                                                onChange={handleEditChange}
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="form-actions">
                                    <button 
                                        type="button"
                                        onClick={handleSaveChanges}
                                        className="btn-save"
                                        disabled={saving}
                                    >
                                        {saving ? 'Saving...' : 'Save Changes'}
                                    </button>
                                    <button 
                                        type="button"
                                        onClick={handleCancel}
                                        className="btn-cancel"
                                        disabled={saving}
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        ) : (
                            profileData && (
                                <div className="profile-info">
                                    <div className="info-section">
                                        <h3>Personal Information</h3>
                                        <div className="info-grid">
                                            <div className="info-item">
                                                <span className="info-label">Full Name</span>
                                                <span className="info-value">{profileData.name || 'N/A'}</span>
                                            </div>
                                            <div className="info-item">
                                                <span className="info-label">Email</span>
                                                <span className="info-value">{profileData.email || 'N/A'}</span>
                                            </div>
                                            <div className="info-item">
                                                <span className="info-label">Phone Number</span>
                                                <span className="info-value">{profileData.phone || 'N/A'}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="info-section">
                                        <h3>License Information</h3>
                                        <div className="info-grid">
                                            <div className="info-item">
                                                <span className="info-label">NIC Number</span>
                                                <span className="info-value">{profileData.nic || 'N/A'}</span>
                                            </div>
                                            <div className="info-item">
                                                <span className="info-label">Driving License ID</span>
                                                <span className="info-value">{profileData.drivingLicenseId || 'N/A'}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="info-section">
                                        <h3>Bus & Route Information</h3>
                                        <div className="info-grid">
                                            <div className="info-item">
                                                <span className="info-label">Bus Number</span>
                                                <span className="info-value">{profileData.busNumber || 'N/A'}</span>
                                            </div>
                                            <div className="info-item">
                                                <span className="info-label">Bus Route Number</span>
                                                <span className="info-value">{profileData.busRouteNumber || 'N/A'}</span>
                                            </div>
                                            <div className="info-item">
                                                <span className="info-label">Route Starting Location</span>
                                                <span className="info-value">{profileData.routeStartingLocation || 'N/A'}</span>
                                            </div>
                                            <div className="info-item">
                                                <span className="info-label">Route Ending Location</span>
                                                <span className="info-value">{profileData.routeEndingLocation || 'N/A'}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {profileData.createdAt && (
                                        <div className="info-section">
                                            <h3>Account Information</h3>
                                            <div className="info-grid">
                                                <div className="info-item">
                                                    <span className="info-label">Member Since</span>
                                                    <span className="info-value">
                                                        {new Date(profileData.createdAt).toLocaleDateString()}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                        <div className="info-section">
                                            <h3>My Registered Buses</h3>
                                            <div className="buses-list">
                                                {/* Original Signup Bus */}
                                                <div className="bus-card">
                                                    <div className="bus-card-header">
                                                        <span className="bus-card-icon">🚌</span>
                                                        <div className="bus-card-title">
                                                            <strong>{profileData.busNumber}</strong>
                                                            <span className="bus-status-badge active">
                                                                Original Default
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="bus-card-details">
                                                        <div className="bus-detail-row">
                                                            <span className="bus-detail-label">Route #</span>
                                                            <span className="bus-detail-value">{profileData.busRouteNumber || 'N/A'}</span>
                                                        </div>
                                                        <div className="bus-detail-row">
                                                            <span className="bus-detail-label">From</span>
                                                            <span className="bus-detail-value">{profileData.routeStartingLocation || 'N/A'}</span>
                                                        </div>
                                                        <div className="bus-detail-row">
                                                            <span className="bus-detail-label">To</span>
                                                            <span className="bus-detail-value">{profileData.routeEndingLocation || 'N/A'}</span>
                                                        </div>
                                                    </div>
                                                    <div className="bus-card-route-visual">
                                                        <span className="route-dot-sm start"></span>
                                                        <span className="route-line-sm"></span>
                                                        <span className="route-dot-sm end"></span>
                                                    </div>
                                                    <div className="bus-card-actions">
                                                        {!profileData.activeBus ? (
                                                            <div className="badge-active-bus">
                                                                <span className="active-icon">✓</span> Currently Driving
                                                            </div>
                                                        ) : (
                                                            <button 
                                                                className="btn-select-bus"
                                                                onClick={handleResetActiveBus}
                                                            >
                                                                Set as Active
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Newly Added Buses */}
                                                {buses.filter(b => b.busNumber !== profileData.busNumber).map((bus, index) => (
                                                    <div key={bus._id || index} className="bus-card">
                                                        <div className="bus-card-header">
                                                            <span className="bus-card-icon">🚌</span>
                                                            <div className="bus-card-title">
                                                                <strong>{bus.busNumber}</strong>
                                                                <span className={`bus-status-badge ${bus.status || 'active'}`}>
                                                                    {bus.status || 'Active'}
                                                                </span>
                                                            </div>
                                                        </div>
                                                        <div className="bus-card-details">
                                                            <div className="bus-detail-row">
                                                                <span className="bus-detail-label">Route #</span>
                                                                <span className="bus-detail-value">{bus.busRouteNumber || 'N/A'}</span>
                                                            </div>
                                                            <div className="bus-detail-row">
                                                                <span className="bus-detail-label">From</span>
                                                                <span className="bus-detail-value">{bus.routeStartingLocation || 'N/A'}</span>
                                                            </div>
                                                            <div className="bus-detail-row">
                                                                <span className="bus-detail-label">To</span>
                                                                <span className="bus-detail-value">{bus.routeEndingLocation || 'N/A'}</span>
                                                            </div>
                                                        </div>
                                                        <div className="bus-card-route-visual">
                                                            <span className="route-dot-sm start"></span>
                                                            <span className="route-line-sm"></span>
                                                            <span className="route-dot-sm end"></span>
                                                        </div>
                                                        <div className="bus-card-actions">
                                                            {profileData.activeBus?._id === bus._id || profileData.activeBus === bus._id ? (
                                                                <div className="badge-active-bus">
                                                                    <span className="active-icon">✓</span> Currently Driving
                                                                </div>
                                                            ) : (
                                                                <button 
                                                                    className="btn-select-bus"
                                                                    onClick={() => handleSelectActiveBus(bus._id)}
                                                                >
                                                                    Set as Active
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                </div>
                            )
                        )}
                    </div>
                )}
            </main>
        </div>
    );
};

export default Profile;
