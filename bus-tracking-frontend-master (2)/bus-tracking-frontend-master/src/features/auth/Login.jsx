import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './LoginSignup.css';
import logo from '../../assets/Logo.png';
import { API_ENDPOINTS } from '../../config/api';

const Login = ({ onSwitchToSignup }) => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch(API_ENDPOINTS.login, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          phoneNumber: phoneNumber.trim(),
          password,
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }

      console.log('Login successful:', data.user);
      localStorage.setItem('user_type', 'passenger');
      navigate('/home');
    } catch (error) {
      console.error(error);
      alert(error.message || 'Login failed');
    }
  };

  return (
    <div className="login-container">
      <div className="background-logo">
        <img src={logo} alt="Bus Tracking Logo" />
      </div>
      <div className="login-box">
        <div className="header">
          <h2 className="text">Login</h2>
          <p className="subtitle">Welcome back! Please login to your account</p>
        </div>
        
        <form onSubmit={handleSubmit} className="login-form">
          <div className="input-group">
            <label htmlFor="phoneNumber">Phone Number</label>
            <input
              type="tel"
              id="phoneNumber"
              placeholder="Enter your phone number"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="forgot-password">
            <a href="#forgot">Forgot Password?</a>
          </div>

          <button type="submit" className="btn-login">
            Login
          </button>
        </form>

        <div className="signup-link">
          <p>Don't have an account? 
            <span onClick={onSwitchToSignup}> Sign Up</span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
