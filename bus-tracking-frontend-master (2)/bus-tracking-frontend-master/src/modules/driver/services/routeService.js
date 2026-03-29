// src/services/routeService.js
// Routes API calls

import apiClient from './apiClient';
import { API_ENDPOINTS } from '../config/api';

export const routeService = {
  // Get all routes
  async getAllRoutes() {
    try {
      return await apiClient.get(API_ENDPOINTS.getAllRoutes);
    } catch (error) {
      throw error;
    }
  },

  // Get single route by ID
  async getRoute(routeId) {
    try {
      return await apiClient.get(API_ENDPOINTS.getRoute(routeId));
    } catch (error) {
      throw error;
    }
  },

  // Get routes assigned to a driver
  async getRoutesByDriver(driverId) {
    try {
      return await apiClient.get(API_ENDPOINTS.getRoutesByDriver(driverId));
    } catch (error) {
      throw error;
    }
  },

  // Get route schedule
  async getSchedule(routeId) {
    try {
      return await apiClient.get(API_ENDPOINTS.getRouteSchedule(routeId));
    } catch (error) {
      throw error;
    }
  },

  // Get route stops
  async getStops(routeId) {
    try {
      return await apiClient.get(API_ENDPOINTS.getRouteStops(routeId));
    } catch (error) {
      throw error;
    }
  },
};

export default routeService;
