import React, { useState } from 'react';
import './LoginSignup.css';
import logo from '../../assets/Logo.png';
import { driverService } from '../../services';

import { API_ENDPOINTS } from '../../config/api';

const DriverSignUp = ({ onSwitchToLogin }) => {
  const [routeLocations, setRouteLocations] = useState([]);
  const [citiesLoading, setCitiesLoading] = useState(true);

  React.useEffect(() => {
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

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    nicNumber: '',
    drivingLicenseId: '',
    phoneNumber: '',
    busNumber: '',

    busRouteNumber: '',
    routeStartingLocation: '',
    routeEndingLocation: '',
    password: '',
    confirmPassword: '',
    agreeToTerms: false
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  React.useEffect(() => {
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validation
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords don't match!");
      return;
    }

    if (!formData.agreeToTerms) {
      setError("Please agree to the terms and conditions");
      return;
    }

    if (!formData.email || !formData.password || !formData.fullName) {
      setError("Please fill in all required fields");
      return;
    }

    setLoading(true);
    try {
      // Map form fields to backend API requirements
      const signUpData = {
        name: formData.fullName,
        email: formData.email,
        phone: formData.phoneNumber,
        nic: formData.nicNumber,
        drivingLicenseId: formData.drivingLicenseId,
        busNumber: formData.busNumber,
        busRouteNumber: formData.busRouteNumber,
        routeStartingLocation: formData.routeStartingLocation,
        routeEndingLocation: formData.routeEndingLocation,
        password: formData.password
      };

      const response = await driverService.signUp(signUpData);
      
      alert('✅ Registration successful! Please login.');
      console.log('Driver Registration:', response);
      onSwitchToLogin();
    } catch (error) {
      console.error('SignUp Error:', error);
      const errorMessage = error?.message || 'Registration failed. Please try again.';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="background-logo">
        <img src={logo} alt="Bus Tracking Logo" />
      </div>
      <div className="login-box signup-box">
        <div className="header">
          <h2 className="text">Driver Registration</h2>
          <p className="subtitle">Create your driver account to get started</p>
        </div>

        {error && <div style={{ color: '#d32f2f', marginBottom: '15px', padding: '10px', backgroundColor: '#ffebee', borderRadius: '4px', fontSize: '13px' }}>{error}</div>}
        
        <form onSubmit={handleSubmit} className="login-form">
          {/* Personal Information */}
          <div className="input-group">
            <label htmlFor="fullName">Full Name *</label>
            <input
              type="text"
              id="fullName"
              name="fullName"
              placeholder="Enter your full name"
              value={formData.fullName}
              onChange={handleChange}
              required
            />
          </div>

          <div className="input-group">
            <label htmlFor="email">Email Address *</label>
            <input
              type="email"
              id="email"
              name="email"
              placeholder="Enter your email"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          {/* Driver License Information */}
          <div className="driver-fields-row">
            <div className="input-group">
              <label htmlFor="nicNumber">NIC Number</label>
              <input
                type="text"
                id="nicNumber"
                name="nicNumber"
                placeholder="National ID"
                value={formData.nicNumber}
                onChange={handleChange}
              />
            </div>

            <div className="input-group">
              <label htmlFor="drivingLicenseId">Driving License ID</label>
              <input
                type="text"
                id="drivingLicenseId"
                name="drivingLicenseId"
                placeholder="License #"
                value={formData.drivingLicenseId}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="input-group">
            <label htmlFor="phoneNumber">Phone Number</label>
            <input
              type="tel"
              id="phoneNumber"
              name="phoneNumber"
              placeholder="Enter your phone number"
              value={formData.phoneNumber}
              onChange={handleChange}
            />
          </div>

          {/* Bus Information */}
          <div className="driver-fields-row">
            <div className="input-group">
              <label htmlFor="busNumber">Bus Number</label>
              <input
                type="text"
                id="busNumber"
                name="busNumber"
                placeholder="Bus plate #"
                value={formData.busNumber}
                onChange={handleChange}
              />
            </div>

            <div className="input-group">
              <label htmlFor="busRouteNumber">Bus Route Number</label>
              <input
                type="text"
                id="busRouteNumber"
                name="busRouteNumber"
                placeholder="Route #"
                value={formData.busRouteNumber}
                onChange={handleChange}
              />
            </div>
          </div>



          {/* Route Starting and Ending Locations */}
          <div className="driver-fields-row">
            <div className="input-group">
              <label htmlFor="routeStartingLocation">Route Starting Location *</label>
              <select
                id="routeStartingLocation"
                name="routeStartingLocation"
                value={formData.routeStartingLocation}
                onChange={handleChange}
                required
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

            <div className="input-group">
              <label htmlFor="routeEndingLocation">Route Ending Location *</label>
              <select
                id="routeEndingLocation"
                name="routeEndingLocation"
                value={formData.routeEndingLocation}
                onChange={handleChange}
                required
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

          {/* Password Fields */}
          <div className="input-group">
            <label htmlFor="password">Password *</label>
            <input
              type="password"
              id="password"
              name="password"
              placeholder="Enter password"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>

          <div className="input-group">
            <label htmlFor="confirmPassword">Confirm Password *</label>
            <input
              type="password"
              id="confirmPassword"
              name="confirmPassword"
              placeholder="Confirm password"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
            />
          </div>

          {/* Terms Checkbox */}
          <div className="checkbox-group">
            <input
              type="checkbox"
              id="agreeToTerms"
              name="agreeToTerms"
              checked={formData.agreeToTerms}
              onChange={handleChange}
            />
            <label htmlFor="agreeToTerms">I agree to the Terms & Conditions</label>
          </div>

          <button type="submit" className="btn-login" disabled={loading}>
            {loading ? 'Registering...' : 'Register as Driver'}
          </button>
        </form>

        <div className="signup-link">
          <p>Already have an account? 
            <span onClick={onSwitchToLogin}> Login</span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default DriverSignUp;
