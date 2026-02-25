import React, { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../lib/contexts/AuthContext";
import "./Header.css";
import CompareProIcon from "./CompareProIcon";

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, signOut } = useAuth();
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);
  
  const isInnerPage = location.pathname === '/about' || location.pathname === '/faq';

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const toggleDropdown = () => {
    setShowDropdown(!showDropdown);
  };

  const handleSignInClick = () => {
    navigate('/signin');
  };

  const handleLogoClick = () => {
    navigate('/');
  };

  return (
    <header className="header">
      <div className="header__container">
        <div className="header__left">
          {isInnerPage && (
            <button 
              className="header__back-button"
              onClick={() => navigate('/')}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M20 11H7.83L13.42 5.41L12 4L4 12L12 20L13.41 18.59L7.83 13H20V11Z" fill="currentColor"/>
              </svg>
            </button>
          )}
          <button className="header__logo" onClick={handleLogoClick}>
            <div className="header__icon">
              <CompareProIcon width={32} height={32} />
            </div>
            <div className="header__brand">
              <div className="header__title">
                Take<span className="header__title-accent">Zone</span>
              </div>
              <div className="header__subtitle">The platform for the ultimate fan enjoyment</div>
            </div>
          </button>
        </div>
        <div className="header__right">
          {isAuthenticated ? (
            <div className="profile-menu" ref={dropdownRef}>
              <button className="profile-icon" onClick={toggleDropdown}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 12C14.21 12 16 10.21 16 8C16 5.79 14.21 4 12 4C9.79 4 8 5.79 8 8C8 10.21 9.79 12 12 12ZM12 14C9.33 14 4 15.34 4 18V20H20V18C20 15.34 14.67 14 12 14Z" fill="currentColor"/>
                </svg>
                <span className="profile-name">{user?.name || user?.email || 'User'}</span>
              </button>
              {showDropdown && (
                <div className="profile-dropdown">
                  <div className="profile-info">
                    <div className="profile-info-name">{user?.name || 'User'}</div>
                    <div className="profile-info-email">{user?.email}</div>
                  </div>
                  <button onClick={() => {
                    signOut();
                    setShowDropdown(false);
                  }} className="signout-button">Sign Out</button>
                </div>
              )}
            </div>
          ) : (
            <button className="header__signin-button" onClick={handleSignInClick}>
              Sign In
            </button>
          )}
        </div>
      </div>
      
      <div className="header__accent-line"></div>
    </header>
  );
};

export default Header;
