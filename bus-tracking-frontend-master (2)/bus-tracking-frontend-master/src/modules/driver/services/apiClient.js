// src/services/apiClient.js
// Handles all API requests with authentication

class APIClient {
  constructor(baseURL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:4000') {
    this.baseURL = baseURL;
  }

  // Get token from localStorage
  getToken() {
    return localStorage.getItem('auth_token');
  }

  // Set token in localStorage
  setToken(token) {
    if (token) {
      localStorage.setItem('auth_token', token);
    }
  }

  // Remove token from localStorage
  clearToken() {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_id');
    localStorage.removeItem('user_type');
  }

  // Make HTTP request
  async request(endpoint, options = {}) {
    const url = endpoint.startsWith('http') ? endpoint : `${this.baseURL}${endpoint}`;
    
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    // Add authorization token if available
    const token = this.getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      let data;
      try {
        data = await response.json();
      } catch (e) {
        // If response is not JSON, use status text
        data = { message: response.statusText || 'Unknown error' };
      }

      if (!response.ok) {
        // Handle token expiration
        if (response.status === 403 || response.status === 401) {
          this.clearToken();
          window.location.href = '/';
        }
        const errorMessage = data.message || data.error || `API request failed (${response.status})`;
        throw new Error(errorMessage);
      }

      return data;
    } catch (error) {
      // Network error or other fetch-related error
      if (error instanceof TypeError) {
        console.error('Network Error:', error.message);
        throw new Error(`Connection error: Unable to reach the server. Please check if the backend is running.`);
      }
      console.error('API Error:', error.message);
      throw error;
    }
  }

  // GET request
  get(endpoint) {
    return this.request(endpoint, { method: 'GET' });
  }

  // POST request
  post(endpoint, body) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  // PUT request
  put(endpoint, body) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  }

  // DELETE request
  delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  }
}

const apiClient = new APIClient();
export default apiClient;
