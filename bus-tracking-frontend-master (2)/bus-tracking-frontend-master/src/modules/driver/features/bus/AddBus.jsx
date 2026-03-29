import React, { useState, useEffect } from "react";
import { useNavigate } from 'react-router-dom';
import './AddBus.css';
import { driverService } from '../../services';
import { API_ENDPOINTS } from '../../config/api';

const AddBus = () => {
    const navigate = useNavigate();
    const [routeLocations, setRouteLocations] = useState([]);
    const [citiesLoading, setCitiesLoading] = useState(true);
    const [formData, setFormData] = useState({
        busNumber: '',
        busRouteNumber: '',
        routeStartingLocation: '',
        routeEndingLocation: '',
        setAsActive: true,
    });
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);

    useEffect(() => {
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
        fetchCities();
    }, []);

    useEffect(() => {
        const fetchRouteNumber = async () => {
            if (formData.routeStartingLocation && formData.routeEndingLocation) {
                try {
                    // Check forward direction
                    const url1 = `${API_ENDPOINTS.getPublicRoutes}?startCity=${encodeURIComponent(formData.routeStartingLocation)}&endCity=${encodeURIComponent(formData.routeEndingLocation)}`;
                    const response1 = await fetch(url1);
                    const data1 = await response1.json();
                    if (data1 && data1.routes && data1.routes.length > 0) {
                        setFormData(prev => ({
                            ...prev,
                            busRouteNumber: data1.routes[0].routeNumber
                        }));
                        return;
                    }

                    // Check reverse direction
                    const url2 = `${API_ENDPOINTS.getPublicRoutes}?startCity=${encodeURIComponent(formData.routeEndingLocation)}&endCity=${encodeURIComponent(formData.routeStartingLocation)}`;
                    const response2 = await fetch(url2);
                    const data2 = await response2.json();
                    if (data2 && data2.routes && data2.routes.length > 0) {
                        setFormData(prev => ({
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
    }, [formData.routeStartingLocation, formData.routeEndingLocation]);

    const handleChange = (e) => {
        const { name, type, checked, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);

        // Validation
        if (!formData.busNumber.trim()) {
            setError('Please enter a bus number.');
            return;
        }
        if (!formData.busRouteNumber.trim()) {
            setError('Please enter a bus route number.');
            return;
        }
        if (!formData.routeStartingLocation) {
            setError('Please select a starting location.');
            return;
        }
        if (!formData.routeEndingLocation) {
            setError('Please select an ending location.');
            return;
        }
        if (formData.routeStartingLocation === formData.routeEndingLocation) {
            setError('Starting and ending locations must be different.');
            return;
        }

        try {
            setSubmitting(true);
            await driverService.registerBus(formData);
            setSuccess(true);

            setTimeout(() => {
                navigate('/profile');
            }, 2000);
        } catch (err) {
            console.error('Error registering bus:', err);
            setError(err.message || 'Failed to register bus. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="addbus-container">
            <header className="addbus-header">
                <h1>Register New Bus</h1>
                <button
                    onClick={() => navigate('/profile')}
                    className="btn-back"
                >
                    ← Back to Profile
                </button>
            </header>

            <main className="addbus-main">
                {success ? (
                    <div className="success-card">
                        <div className="success-icon-wrapper">
                            <div className="success-checkmark">✓</div>
                        </div>
                        <h2>Bus Registered Successfully!</h2>
                        <p>Your bus has been added to the system. Redirecting...</p>
                    </div>
                ) : (
                    <div className="addbus-card">
                        <div className="addbus-card-header">
                            <div className="card-header-icon">🚌</div>
                            <div>
                                <h2>Add New Bus</h2>
                                <p>Enter your bus and route details below</p>
                            </div>
                        </div>

                        {error && (
                            <div className="error-message">
                                <span className="error-icon">⚠️</span>
                                {error}
                            </div>
                        )}

                        <form className="addbus-form" onSubmit={handleSubmit}>
                            <div className="form-section">
                                <h3>Bus Information</h3>
                                <div className="form-grid">
                                    <div className="form-group">
                                        <label htmlFor="busNumber">Bus Number</label>
                                        <input
                                            id="busNumber"
                                            type="text"
                                            name="busNumber"
                                            placeholder="Bus plate #"
                                            value={formData.busNumber}
                                            onChange={handleChange}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label htmlFor="busRouteNumber">Bus Route Number</label>
                                        <input
                                            id="busRouteNumber"
                                            type="text"
                                            name="busRouteNumber"
                                            placeholder="Route #"
                                            value={formData.busRouteNumber}
                                            onChange={handleChange}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="form-section">
                                <h3>Route Details</h3>
                                <div className="form-grid">
                                    <div className="form-group">
                                        <label htmlFor="routeStartingLocation">Route Starting Location <span className="required">*</span></label>
                                        <select
                                            id="routeStartingLocation"
                                            name="routeStartingLocation"
                                            value={formData.routeStartingLocation}
                                            onChange={handleChange}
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
                                        <label htmlFor="routeEndingLocation">Route Ending Location <span className="required">*</span></label>
                                        <select
                                            id="routeEndingLocation"
                                            name="routeEndingLocation"
                                            value={formData.routeEndingLocation}
                                            onChange={handleChange}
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

                            {/* Route preview */}
                            {formData.routeStartingLocation && formData.routeEndingLocation && (
                                <div className="route-preview">
                                    <div className="route-preview-content">
                                        <span className="route-dot start"></span>
                                        <span className="route-city">{formData.routeStartingLocation}</span>
                                        <span className="route-line"></span>
                                        <span className="route-arrow">→</span>
                                        <span className="route-line"></span>
                                        <span className="route-dot end"></span>
                                        <span className="route-city">{formData.routeEndingLocation}</span>
                                    </div>
                                </div>
                            )}

                            <div className="form-group checkbox-group">
                                <label className="checkbox-label">
                                    <input
                                        type="checkbox"
                                        name="setAsActive"
                                        checked={formData.setAsActive}
                                        onChange={handleChange}
                                    />
                                    <span>Set as my currently driving bus for location tracking</span>
                                </label>
                            </div>

                            <div className="form-actions">
                                <button
                                    type="submit"
                                    className="btn-register"
                                    disabled={submitting}
                                >
                                    {submitting ? (
                                        <>
                                            <span className="spinner"></span>
                                            Registering...
                                        </>
                                    ) : (
                                        '🚌  Register Bus'
                                    )}
                                </button>
                                <button
                                    type="button"
                                    className="btn-cancel"
                                    onClick={() => navigate('/profile')}
                                    disabled={submitting}
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                )}
            </main>
        </div>
    );
};

export default AddBus;
