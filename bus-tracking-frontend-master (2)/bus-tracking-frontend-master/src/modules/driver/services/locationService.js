// src/services/locationService.js
// Location tracking API calls

import apiClient from './apiClient';
import { API_ENDPOINTS } from '../config/api';

export const locationService = {
  watchId: null,

  // Start tracking driver location
  startTracking(driverId) {
    if ('geolocation' in navigator) {
      this.watchId = navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          this.recordLocation(driverId, longitude, latitude);
        },
        (error) => {
          console.error('Geolocation error:', error);
        },
        {
          enableHighAccuracy: true,
          timeout: 5000,
          maximumAge: 0,
        }
      );
    } else {
      console.error('Geolocation not supported on this device');
    }
  },

  // Stop tracking location
  stopTracking() {
    if (this.watchId) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
  },

  // Record location to backend
  async recordLocation(driverId, longitude, latitude, speed = 0, heading = 0) {
    try {
      await apiClient.post(API_ENDPOINTS.recordLocation, {
        driverId,
        longitude,
        latitude,
        speed,
        heading,
      });
      console.log(`📍 Location recorded: ${latitude}, ${longitude}`);
    } catch (error) {
      console.error('Failed to record location:', error.message);
    }
  },

  // Get current location
  async getCurrentLocation(driverId) {
    try {
      return await apiClient.get(API_ENDPOINTS.getDriverLocation(driverId));
    } catch (error) {
      throw error;
    }
  },

  // Get location history
  async getLocationHistory(driverId, limit = 50, skip = 0) {
    try {
      return await apiClient.get(
        `${API_ENDPOINTS.getLocationHistory(driverId)}?limit=${limit}&skip=${skip}`
      );
    } catch (error) {
      throw error;
    }
  },

  // Get all active drivers
  async getActiveDrivers() {
    try {
      return await apiClient.get(API_ENDPOINTS.getActiveDrivers);
    } catch (error) {
      throw error;
    }
  },

  // Find nearby drivers
  async findNearbyDrivers(longitude, latitude, maxDistance = 5000) {
    try {
      return await apiClient.get(
        `${API_ENDPOINTS.findNearbyDrivers}?longitude=${longitude}&latitude=${latitude}&maxDistance=${maxDistance}`
      );
    } catch (error) {
      throw error;
    }
  },
};

export default locationService;
