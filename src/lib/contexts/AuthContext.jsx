import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axiosInstance';
import { apis } from '../api/apis';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user is already authenticated on app load
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (token && userData) {
      try {
        setUser(JSON.parse(userData));
        // Optionally fetch fresh user data from profile API
        // fetchUserProfile();
      } catch (error) {
        console.error('Error parsing user data:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    // Listen for token expiration events from axios interceptor
    const handleTokenExpired = () => {
      setUser(null);
      // Don't navigate here as the interceptor already shows a toast
    };

    window.addEventListener('auth:tokenExpired', handleTokenExpired);
    
    return () => {
      window.removeEventListener('auth:tokenExpired', handleTokenExpired);
    };
  }, []);

  const signIn = async (token) => {
    try {
      setLoading(true);
      const isDebugMode = localStorage.getItem('debugGoogleSignIn') === 'true';
      
      if (isDebugMode) console.log('AuthContext signIn called with token:', token ? 'Token present' : 'No token');
      if (isDebugMode) console.log('Calling API:', apis.google_validate_token);
      
      const response = await api.post(apis.google_validate_token, { token });
      if (isDebugMode) console.log('Google signIn API response:', response);
      
      // Handle different response structures
      let jwtToken, userData;
      
      if (response && response.token && response.user) {
        // Direct response: {token, user}
        jwtToken = response.token;
        userData = response.user;
      } else if (response && response.data && response.data.token && response.data.user) {
        // Wrapped response: {data: {token, user}}
        jwtToken = response.data.token;
        userData = response.data.user;
      } else if (response && response.status && response.data) {
        // Status wrapper: {status, data: {token, user}}
        jwtToken = response.data.token;
        userData = response.data.user;
      } else {
        console.error('Unexpected response structure:', response);
        throw new Error(response?.message || response?.error || 'Invalid response from server');
      }
      
      if (!jwtToken || !userData) {
        throw new Error('Missing token or user data in response');
      }
      
      if (isDebugMode) console.log('Setting user data:', userData);
      setUser(userData);
      localStorage.setItem('token', jwtToken);
      localStorage.setItem('user', JSON.stringify(userData));
      
      if (isDebugMode) console.log('Navigation to home page');
      navigate('/');
      return { success: true, data: userData };
      
    } catch (error) {
      console.error('Sign in error:', error);
      console.error('Error details:', {
        message: error.message,
        response: error.response,
        status: error.status,
        code: error.code
      });
      
      let errorMessage = 'Authentication failed';
      
      if (error.message) {
        errorMessage = error.message;
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.status === 401) {
        errorMessage = 'Invalid Google token. Please try signing in again.';
      } else if (error.status === 403) {
        errorMessage = 'Access denied. Please contact support.';
      } else if (error.status >= 500) {
        errorMessage = 'Server error. Please try again later.';
      } else if (error.code === 'NETWORK_ERROR' || error.message?.includes('Network Error')) {
        errorMessage = 'Network error. Please check your connection.';
      }
      
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  const login = async (loginResponse) => {
    try {
      setLoading(true);
      
      console.log('AuthContext login called with:', loginResponse);
      
      let token, user;
      
      // Handle both wrapped and unwrapped response structures
      if (loginResponse.status && loginResponse.data && loginResponse.data.token) {
        // Wrapped response: {status, message, data: {token, user}}
        token = loginResponse.data.token;
        user = loginResponse.data.user;
      } else if (loginResponse.token) {
        // Unwrapped response: {token, user}
        token = loginResponse.token;
        user = loginResponse.user;
      } else {
        console.error('Invalid login response structure:', loginResponse);
        throw new Error('Invalid login response structure');
      }
      
      const userData = user || { email: loginResponse.data?.email || loginResponse.email };
      console.log('Setting user data:', userData);
      
      setUser(userData);
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(userData));
      
      console.log('User state updated, navigating to home');
      navigate('/');
      return { success: true, data: userData };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: error.message || 'Login failed' };
    } finally {
      setLoading(false);
    }
  };

  const fetchUserProfile = async () => {
    try {
      const response = await api.get(apis.user_profile);
      console.log('fetchUserProfile response:', response);
      
      // Handle unwrapped response from axios interceptor
      if (response) {
        setUser(response);
        localStorage.setItem('user', JSON.stringify(response));
        return { success: true, data: response };
      } else {
        throw new Error('Failed to fetch profile');
      }
    } catch (error) {
      console.error('Profile fetch error:', error);
      return { success: false, error: error.message || 'Failed to fetch profile' };
    }
  };

  const signOut = () => {
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  const value = {
    user,
    loading,
    signIn,
    login,
    signOut,
    fetchUserProfile,
    isAuthenticated: !!user
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
