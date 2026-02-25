import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../lib/contexts/AuthContext';
import { useApi } from '../../lib/hooks/useApi';
import { apis } from '../../lib/api/apis';
import { validateEmail, validateEmailRealtime, sanitizeEmail } from '../../lib/utils/emailValidator';
import GoogleSignIn from '../../auth/GoogleSignIn/GoogleSignIn';
import './SignIn.css';

const SignIn = () => {
  const navigate = useNavigate();
  const { signIn, login } = useAuth();
  const { Post } = useApi();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Real-time email validation
    if (name === 'email') {
      setEmailTouched(true);
      const emailValidation = validateEmailRealtime(value);
      setEmailError(emailValidation.showError ? emailValidation.message : '');
    }
  };

  const handleEmailBlur = () => {
    setEmailTouched(true);
    const emailValidation = validateEmail(formData.email);
    setEmailError(emailValidation.isValid ? '' : emailValidation.error);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setEmailError('');

    try {
      // Validate required fields
      if (!formData.email || !formData.password) {
        throw new Error('Please fill in all fields.');
      }

      // Validate email format
      const emailValidation = validateEmail(formData.email);
      if (!emailValidation.isValid) {
        setEmailError(emailValidation.error);
        throw new Error(emailValidation.error);
      }

      // Prepare login data with sanitized email
      const loginData = {
        email: sanitizeEmail(formData.email),
        password: formData.password
      };

      // Call the login API
      const response = await Post(apis.login, loginData);
      
      console.log('Login successful:', response);
      console.log('Response structure:', {
        hasToken: !!response.token,
        hasUser: !!response.user,
        hasEmail: !!response.email,
        responseKeys: Object.keys(response)
      });
      
      // Show success message
      if (window.showToast) {
        window.showToast('Welcome back!', 'success', 3000);
      }
      
      // Update auth context using the new login function
      const loginResult = await login(response);
      
      if (!loginResult.success) {
        throw new Error(loginResult.error);
      }
    } catch (err) {
      console.error('Login error:', err);
      
      // Handle backend validation errors
      if (Array.isArray(err)) {
        const errorMessages = err.map(error => error.message).join(', ');
        setError(errorMessages);
      } else if (err.message) {
        setError(err.message);
      } else if (err.error) {
        setError(err.error);
      } else {
        setError('Invalid email or password. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignInSuccess = (userData) => {
    navigate('/');
  };

  const handleGoogleSignInError = (error) => {
    setError('Google Sign-In failed. Please try again.');
  };

  return (
    <div className="signin-page">
      <div className="signin-container">
        <div className="signin-card">
          <div className="signin-header">
            <h1>Welcome Back</h1>
            <p>Sign in to your TakeZone account</p>
          </div>

          <form onSubmit={handleSubmit} className="signin-form">
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                onBlur={handleEmailBlur}
                required
                placeholder="Enter your email"
                className={`form-input ${emailTouched && emailError ? 'error' : ''}`}
                autoComplete="email"
              />
              {emailTouched && emailError && (
                <div className="field-error">
                  {emailError}
                </div>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                required
                placeholder="Enter your password"
                className="form-input"
              />
            </div>

            {error && (
              <div className="error-message">
                {error}
              </div>
            )}

            <button 
              type="submit" 
              className="signin-button"
              disabled={loading}
            >
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <div className="divider">
            <span>OR</span>
          </div>

          <div className="google-signin-section">
            <GoogleSignIn 
              onSuccess={handleGoogleSignInSuccess}
              onError={handleGoogleSignInError}
            />
          </div>

          <div className="signin-footer">
            <p>
              Not a member?{' '}
              <Link to="/signup" className="signup-link">
                Sign Up
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignIn;
