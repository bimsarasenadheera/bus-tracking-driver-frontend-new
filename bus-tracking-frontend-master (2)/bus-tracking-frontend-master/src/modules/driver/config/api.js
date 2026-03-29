const API_BASE_URL = process.env.REACT_APP_DRIVER_API_BASE_URL || 'http://localhost:4000/api/driver';

// API Endpoints matching the Node.js + Express backend
export const API_ENDPOINTS = {
  // Driver Authentication
  driverSignUp: `${API_BASE_URL}/drivers/signup`,
  driverLogin: `${API_BASE_URL}/drivers/login`,
  
  // Driver Management
  driverDetails: (driverId) => `${API_BASE_URL}/drivers/${driverId}`,
  driverProfile: (driverId) => `${API_BASE_URL}/drivers/${driverId}/profile`,
  updateDriverDetails: (driverId) => `${API_BASE_URL}/drivers/${driverId}`,
  updateDriverLocation: (driverId) => `${API_BASE_URL}/drivers/${driverId}/location`,
  
  // Passenger Authentication
  passengerSignUp: `${API_BASE_URL}/passengers/signup`,
  passengerLogin: `${API_BASE_URL}/passengers/login`,
  
  // Routes
  getAllRoutes: `${API_BASE_URL}/routes`,
  getRoute: (routeId) => `${API_BASE_URL}/routes/${routeId}`,
  getRoutesByDriver: (driverId) => `${API_BASE_URL}/routes/driver/${driverId}`,
  getRouteSchedule: (routeId) => `${API_BASE_URL}/routes/${routeId}/schedule`,
  getRouteStops: (routeId) => `${API_BASE_URL}/routes/${routeId}/stops`,
  
  // Bus Management
  registerBus: `${API_BASE_URL}/buses`,
  getMyBuses: `${API_BASE_URL}/buses/my-buses`,
  getBus: (busId) => `${API_BASE_URL}/buses/${busId}`,
  selectActiveBus: (busId) => `${API_BASE_URL}/buses/${busId}/select`,
  resetActiveBus: `${API_BASE_URL}/buses/reset-active`,

  // Location Tracking
  recordLocation: `${API_BASE_URL}/locations`,
  getDriverLocation: (driverId) => `${API_BASE_URL}/locations/driver/${driverId}`,
  getLocationHistory: (driverId) => `${API_BASE_URL}/locations/driver/${driverId}/history`,
  getActiveDrivers: `${API_BASE_URL}/locations/active/all`,
  findNearbyDrivers: `${API_BASE_URL}/locations/nearby/search`,
  
  // Health Check
  health: `${(process.env.REACT_APP_API_BASE_URL || 'http://localhost:4000')}/api/health`,
  
  // Public Data
  getCities: `${(process.env.REACT_APP_API_BASE_URL || 'http://localhost:4000')}/api/v1/cities`,
  getPublicRoutes: `${(process.env.REACT_APP_API_BASE_URL || 'http://localhost:4000')}/api/v1/routes`
};

export default API_BASE_URL;
