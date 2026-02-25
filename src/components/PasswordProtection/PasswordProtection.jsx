import React, { useState, useEffect } from 'react';
import './PasswordProtection.css';

// Demo password - can be changed or moved to environment variable
const DEMO_PASSWORD = import.meta.env.VITE_DEMO_PASSWORD || 'demo123';

const PasswordProtection = ({ children, sectionName = 'this section' }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check if user is already authenticated for this section
    const authKey = `demo_auth_${sectionName}`;
    const isAuth = sessionStorage.getItem(authKey) === 'true';
    setIsAuthenticated(isAuth);
    setIsLoading(false);
  }, [sectionName]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (password === DEMO_PASSWORD) {
      const authKey = `demo_auth_${sectionName}`;
      sessionStorage.setItem(authKey, 'true');
      setIsAuthenticated(true);
      setPassword('');
    } else {
      setError('Incorrect password. Please try again.');
      setPassword('');
    }
  };

  if (isLoading) {
    return (
      <div className="password-protection-loading">
        <div className="password-protection-spinner"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="password-protection-overlay">
        <div className="password-protection-modal">
          <div className="password-protection-header">
            <h2 className="password-protection-title">Demo Access Required</h2>
          </div>
          <div className="password-protection-content">
            <div className="password-protection-icon">🔒</div>
            <p className="password-protection-message">
              This section is protected for demo purposes. Please enter the password to continue.
            </p>
            <form onSubmit={handleSubmit} className="password-protection-form">
              <div className="password-protection-input-group">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError('');
                  }}
                  placeholder="Enter password"
                  className="password-protection-input"
                  autoFocus
                />
                {error && <p className="password-protection-error">{error}</p>}
              </div>
              <button type="submit" className="password-protection-submit">
                Access {sectionName}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

export default PasswordProtection;

