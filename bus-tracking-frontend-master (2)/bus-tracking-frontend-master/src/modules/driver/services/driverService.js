// src/services/driverService.js
// Driver-related API calls

import apiClient from './apiClient';
import { API_ENDPOINTS } from '../config/api';

export const driverService = {
  // Driver Sign Up
  async signUp(driverData) {
    try {
      const response = await apiClient.post(API_ENDPOINTS.driverSignUp, {
        name: driverData.name,
        email: driverData.email,
        phone: driverData.phone,
        nic: driverData.nic,
        drivingLicenseId: driverData.drivingLicenseId,
        busNumber: driverData.busNumber,
        busRouteNumber: driverData.busRouteNumber,
        routeStartingLocation: driverData.routeStartingLocation,
        routeEndingLocation: driverData.routeEndingLocation,
        password: driverData.password,
      });

      if (response.token) {
        apiClient.setToken(response.token);
        localStorage.setItem('user_id', response.driver.id);
        localStorage.setItem('user_type', 'driver');
      }

      return response;
    } catch (error) {
      throw error;
    }
  },

  // Driver Login
  async login(email, password) {
    try {
      const response = await apiClient.post(API_ENDPOINTS.driverLogin, {
        email,
        password,
      });

      if (response.token) {
        apiClient.setToken(response.token);
        localStorage.setItem('user_id', response.driver.id);
        localStorage.setItem('user_type', 'driver');
      }

      return response;
    } catch (error) {
      throw error;
    }
  },

  // Driver Logout
  logout() {
    apiClient.clearToken();
  },

  // Get Driver Profile
  async getProfile(driverId) {
    try {
      return await apiClient.get(API_ENDPOINTS.driverProfile(driverId));
    } catch (error) {
      throw error;
    }
  },

  // Get Driver Details
  async getDetails(driverId) {
    try {
      return await apiClient.get(API_ENDPOINTS.driverDetails(driverId));
    } catch (error) {
      throw error;
    }
  },

  // Update Driver Details
  async updateDetails(driverId, updates) {
    try {
      return await apiClient.put(API_ENDPOINTS.updateDriverDetails(driverId), updates);
    } catch (error) {
      throw error;
    }
  },

  // Update Driver Location
  async updateLocation(driverId, longitude, latitude, status = 'on-duty') {
    try {
      return await apiClient.put(API_ENDPOINTS.updateDriverLocation(driverId), {
        longitude,
        latitude,
        status,
      });
    } catch (error) {
      throw error;
    }
  },

  // Register a new bus
  async registerBus(busData) {
    try {
      return await apiClient.post(API_ENDPOINTS.registerBus, busData);
    } catch (error) {
      throw error;
    }
  },

  // Get all buses for the current driver
  async getMyBuses() {
    try {
      return await apiClient.get(API_ENDPOINTS.getMyBuses);
    } catch (error) {
      throw error;
    }
  },

  // Get a single bus by ID
  async getBus(busId) {
    try {
      return await apiClient.get(API_ENDPOINTS.getBus(busId));
    } catch (error) {
      throw error;
    }
  },

  // Select an active bus for the driver
  async selectActiveBus(busId) {
    try {
      return await apiClient.put(API_ENDPOINTS.selectActiveBus(busId), {});
    } catch (error) {
      throw error;
    }
  },

  // Reset active bus to the original signup bus
  async resetActiveBus() {
    try {
      return await apiClient.put(API_ENDPOINTS.resetActiveBus, {});
    } catch (error) {
      throw error;
    }
  },
};

export default driverService;
