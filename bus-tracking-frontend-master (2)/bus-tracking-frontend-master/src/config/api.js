const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:4000';

export const API_ENDPOINTS = {
  register: `${API_BASE_URL}/api/passenger/v1/users/register`,
  login: `${API_BASE_URL}/api/passenger/v1/users/login`,
  cities: `${API_BASE_URL}/api/passenger/v1/cities`,
  routes: `${API_BASE_URL}/api/passenger/v1/routes`,
  routeFilters: `${API_BASE_URL}/api/passenger/v1/routes/filters`
};

export default API_BASE_URL;
