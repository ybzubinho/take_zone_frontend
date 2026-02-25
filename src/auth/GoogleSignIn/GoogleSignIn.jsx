import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '../../lib/contexts/AuthContext';
import api from '../../lib/api/axiosInstance';
import { apis } from '../../lib/api/apis';
import './GoogleSignIn.css';

const GoogleSignIn = ({ onSuccess, onError }) => {
  const { signIn } = useAuth();
  const [clientId, setClientId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const googleButtonRef = useRef(null);
  
  // Debug mode - can be enabled by setting localStorage.debugGoogleSignIn = 'true'
  const isDebugMode = localStorage.getItem('debugGoogleSignIn') === 'true';


  useEffect(() => {
    // Check if we're in production build
    
    // Set up global callback for production builds
    window.googleSignInCallback = handleCredentialResponse;
    
    fetchClientId();
    
    // Cleanup function to prevent memory leaks
    return () => {
      if (window.google && window.google.accounts && googleButtonRef.current) {
        try {
          window.google.accounts.id.cancel();
        } catch (error) {
          console.warn('Error during Google Sign-In cleanup:', error);
        }
      }
      // Clean up global callback
      delete window.googleSignInCallback;
    };
  }, []);

  // Additional useEffect to ensure button rendering after component mount
  useEffect(() => {
    if (clientId && window.google && window.google.accounts && googleButtonRef.current) {
    
      initializeGoogleSignIn(clientId);
    }
  }, [clientId]);

  const fetchClientId = async () => {
    try {
      setLoading(true);
      setError(null);
      if (isDebugMode) console.log('Fetching Google client ID from:', apis.google_client_id);
      
      const response = await api.get(apis.google_client_id);
      if (isDebugMode) console.log('Client ID response:', response);
      
      // Handle different response structures
      let clientIdValue;
      if (response && typeof response === 'string') {
        // Direct string response
        clientIdValue = response;
      } else if (response && response.data) {
        // Wrapped response
        clientIdValue = response.data;
      } else if (response && response.client_id) {
        // Object with client_id property
        clientIdValue = response.client_id;
      } else {
        throw new Error('Invalid client ID response format');
      }
      
      if (clientIdValue && typeof clientIdValue === 'string') {
        if (isDebugMode) console.log('Setting client ID:', clientIdValue);
        setClientId(clientIdValue);
        initializeGoogleSignIn(clientIdValue);
      } else {
        throw new Error('Client ID is not a valid string');
      }
    } catch (error) {
      console.error('Error fetching client ID:', error);
      console.error('Error details:', {
        message: error.message,
        response: error.response,
        status: error.status,
        code: error.code
      });
      
      let errorMessage = 'Failed to initialize Google Sign-In. ';
      if (error.code === 'NETWORK_ERROR' || error.message?.includes('Network Error')) {
        errorMessage += 'Please check your internet connection and try again.';
      } else if (error.status === 404) {
        errorMessage += 'Google Sign-In service is not available.';
      } else if (error.status >= 500) {
        errorMessage += 'Server error. Please try again later.';
      } else {
        errorMessage += 'Please try again.';
      }
      
      setError(errorMessage);
      if (onError) onError(error);
    } finally {
      setLoading(false);
    }
  };

  const initializeGoogleSignIn = (clientId) => {
    
    const initGoogleSignIn = () => {
      if (window.google && window.google.accounts && window.google.accounts.id) {
        try {
          // Clear any existing initialization
          window.google.accounts.id.cancel();
          
          window.google.accounts.id.initialize({
            client_id: clientId,
            callback: (response) => {
              handleCredentialResponse(response);
            },
            auto_select: false,
            cancel_on_tap_outside: true
          });
          
          // Also set up the global callback as a fallback
          window.handleGoogleCredentialResponse = handleCredentialResponse;
          

          // Render the button with retry mechanism
          const renderButton = () => {
            if (googleButtonRef.current) {
              // Clear the button container first
              googleButtonRef.current.innerHTML = '';
              
              window.google.accounts.id.renderButton(
                googleButtonRef.current,
                {
                  theme: 'filled_blue',
                  size: 'large',
                  width: '100%',
                  text: 'signin_with',
                  shape: 'rectangular'
                }
              );
              
              
              // Add click event listener for debugging
              setTimeout(() => {
                const googleButton = googleButtonRef.current?.querySelector('div[role="button"]');
                if (googleButton) {
                  googleButton.addEventListener('click', () => {
                    console.log('Google Sign-In button clicked');
                  });
                }
              }, 100);
            } else {
              setTimeout(renderButton, 100);
            }
          };
          
          renderButton();
        } catch (error) {
          console.error('Error initializing Google Sign-In:', error);
          setError('Failed to initialize Google Sign-In. Please refresh the page.');
        }
      } else {
        setTimeout(() => initGoogleSignIn(), 200);
      }
    };
    
    initGoogleSignIn();
  };

  const retryWithBackoff = async (fn, maxRetries = 3) => {
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        const isLastAttempt = attempt === maxRetries - 1;
        const isRetryableError = error.status >= 500 || error.code === 'NETWORK_ERROR' || error.message?.includes('Network Error');
        
        if (isLastAttempt || !isRetryableError) {
          throw error;
        }
        
        const delay = Math.pow(2, attempt) * 1000; // Exponential backoff: 1s, 2s, 4s
        if (isDebugMode) console.log(`Retry attempt ${attempt + 1} after ${delay}ms delay`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  };

  const handleCredentialResponse = async (response) => {
    try {
      setLoading(true);
      setError(null);
      setRetryCount(0);
      
      if (isDebugMode) console.log('Google credential response received:', {
        hasCredential: !!response.credential,
        credentialLength: response.credential?.length,
        select_by: response.select_by
      });
      
      if (!response || !response.credential) {
        throw new Error('No credential received from Google');
      }
      
      const token = response.credential;
      if (isDebugMode) console.log('Calling signIn with token...');
      
      const result = await retryWithBackoff(async () => {
        return await signIn(token);
      });
      
      if (isDebugMode) console.log('SignIn result:', result);
      
      if (result && result.success) {
        if (isDebugMode) console.log('Google Sign-In successful');
        if (onSuccess) onSuccess(result.data);
      } else {
        const errorMsg = result?.error || 'Authentication failed';
        console.error('SignIn failed:', errorMsg);
        throw new Error(errorMsg);
      }
    } catch (error) {
      console.error('Google Sign-In error:', error);
      console.error('Error details:', {
        message: error.message,
        response: error.response,
        status: error.status,
        code: error.code,
        stack: error.stack
      });
      
      let errorMessage = 'Sign-in failed. ';
      
      // Provide more specific error messages
      if (error.message?.includes('No credential received')) {
        errorMessage += 'Google authentication was cancelled or failed. Please try again.';
      } else if (error.message?.includes('Network Error') || error.code === 'NETWORK_ERROR') {
        errorMessage += 'Network error. Please check your connection and try again.';
      } else if (error.message?.includes('Invalid token') || error.message?.includes('token')) {
        errorMessage += 'Invalid authentication token. Please try signing in again.';
      } else if (error.status === 401) {
        errorMessage += 'Authentication failed. Please try again.';
      } else if (error.status >= 500) {
        errorMessage += 'Server error. Please try again later.';
      } else {
        errorMessage += 'Please try again.';
      }
      
      setError(errorMessage);
      if (onError) onError(error);
    } finally {
      setLoading(false);
    }
  };

  if (loading && !clientId) {
    return (
      <div className="google-signin-container">
        <div className="google-signin-loading">
          <div className="spinner"></div>
          <p>Initializing Google Sign-In...</p>
        </div>
      </div>
    );
  }

  const handleRetry = () => {
    setError(null);
    setRetryCount(prev => prev + 1);
    fetchClientId();
  };

  if (error) {
    return (
      <div className="google-signin-container">
        <div className="google-signin-error">
          <p>{error}</p>
          <div className="retry-actions">
            <button onClick={handleRetry} className="retry-button">
              Try Again {retryCount > 0 && `(${retryCount})`}
            </button>
            <button onClick={() => window.location.reload()} className="refresh-button">
              Refresh Page
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="google-signin-container">
      <div ref={googleButtonRef} className="google-signin-button"></div>
      {loading && (
        <div className="google-signin-loading-overlay">
          <div className="spinner"></div>
          <p>Signing in...</p>
        </div>
      )}
    </div>
  );
};

export default GoogleSignIn;
