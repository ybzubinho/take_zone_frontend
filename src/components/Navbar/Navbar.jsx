import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { TrendingUp, Plus, Star, BarChart3, ChevronDown, RotateCcw, FlaskConical, Cog, Shuffle } from "lucide-react";
import "./Navbar.css";

const Navbar = ({ activeTab, onTabChange, hidePrimaryTabs = false, hideMobileDropdowns = false }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isSticky, setIsSticky] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() => {
    if (typeof window === 'undefined') return true;
    return window.innerWidth >= 992;
  });
  const [showSportDropdown, setShowSportDropdown] = useState(false);
  const [selectedSport, setSelectedSport] = useState("NFL");
  const [showCompsDropdown, setShowCompsDropdown] = useState(false);
  const sportRef = useRef(null);
  const compsRef = useRef(null);

  // Check if dropdowns should be shown
  const shouldShowDropdowns = !(hideMobileDropdowns && !isDesktop);

  useEffect(() => {
    const handleScroll = () => {
      // Only enable sticky behavior if dropdowns are present
      if (!shouldShowDropdowns) {
        setIsSticky(false);
        return;
      }

      // Get the header element
      const header = document.querySelector('.header');
      if (header) {
        const headerHeight = header.offsetHeight;
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        
        // When header is scrolled out of view, make navbar sticky
        if (scrollTop > headerHeight) {
          setIsSticky(true);
        } else {
          setIsSticky(false);
        }
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [shouldShowDropdowns]);

  useEffect(() => {
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 992);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (sportRef.current && !sportRef.current.contains(event.target)) {
        setShowSportDropdown(false);
      }
      if (compsRef.current && !compsRef.current.contains(event.target)) {
        setShowCompsDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleGoRanks = () => {
    setShowCompsDropdown(false);
    navigate('/ranks');
  };

  const handleGoHome = () => {
    setShowCompsDropdown(false);
    navigate('/');
  };

  const handleGoComps = () => {
    setShowCompsDropdown(false);
    navigate('/comps');
  };

  // Get current dropdown label and icon based on route
  // Comps are now inactive - always show Ranks
  const getCurrentDropdownInfo = () => {
    return { label: 'Ranks', icon: BarChart3 };
  };

  const currentDropdown = getCurrentDropdownInfo();

  return (
    <nav className={`navbar ${isSticky && shouldShowDropdowns ? 'navbar--sticky' : ''}`}>
      <div className="navbar__container">
        {/* Application Icon - only show when sticky and dropdowns are present */}
        {isSticky && shouldShowDropdowns && (
          <>
            <div className="navbar__app-icon" onClick={() => navigate('/')}>
              <span className="navbar__app-text--t">T</span><span className="navbar__app-text--z">Z</span>
            </div>
            <div className="navbar__divider"></div>
          </>
        )}
        
        {/* Left: Sport selector */}
        {!(hideMobileDropdowns && !isDesktop) && (
        <div className="navbar__group navbar__group--mobile" ref={sportRef}>
          <button
            className="navbar__pill navbar__pill--league"
            onClick={() => setShowSportDropdown(!showSportDropdown)}
          >
            <span className="navbar__emoji" role="img" aria-label="football">🏈</span>
            {selectedSport}
            <ChevronDown className="navbar__icon" size={16} />
          </button>
          {showSportDropdown && (
            <div className="navbar__dropdown">
              {/* Only show NFL - other sports hidden */}
              {['NFL'].map((sport) => (
                <button
                  key={sport}
                  className={`navbar__dropdown-item${selectedSport === sport ? ' is-active' : ''}`}
                  onClick={() => {
                    setSelectedSport(sport);
                    setShowSportDropdown(false);
                  }}
                >
                  {sport}
                </button>
              ))}
              {/* Hidden sports - keeping functionality intact */}
              {/* {['NBA','MLB','EPL'].map((sport) => (
                <button
                  key={sport}
                  className={`navbar__dropdown-item${selectedSport === sport ? ' is-active' : ''}`}
                  onClick={() => {
                    setSelectedSport(sport);
                    setShowSportDropdown(false);
                  }}
                >
                  {sport}
                </button>
              ))} */}
            </div>
          )}
        </div>
        )}

        {/* Center: primary tabs (optional) */}
        {/* Featured/Comps tab hidden - only showing Ranks */}
        {!hidePrimaryTabs && (
          <div className="navbar__primary">
            {/* <button
              className={`navbar__btn navbar__btn--features${activeTab === 'features' ? ' navbar__btn--active' : ''}`}
              onClick={() => onTabChange && onTabChange('features')}
            >
              <Star className="navbar__icon" size={24} color="#00ff88" fill="#00ff88" />
              Featured
            </button> */}
            <button
              className={`navbar__btn navbar__btn--rank${activeTab === 'rank' ? ' navbar__btn--active' : ''}`}
              onClick={() => onTabChange ? onTabChange('rank') : handleGoRanks()}
            >
              <img src="/Rank.png" alt="Ranks" className="navbar__icon" style={{ width: 24, height: 24 }} />
              Ranks
            </button>
          </div>
        )}

        {/* Right: Comps menu */}
        {!(hideMobileDropdowns && !isDesktop) && (
        <div className="navbar__group navbar__group--mobile" ref={compsRef}>
          <button
            className="navbar__pill navbar__pill--comps"
            onClick={() => setShowCompsDropdown(!showCompsDropdown)}
          >
            {/* Always show Ranks since Comps are inactive */}
            <img src="/Rank.png" alt="Ranks" className="navbar__icon navbar__icon--accent" style={{ width: 24, height: 24 }} />
            {currentDropdown.label}
            <ChevronDown className="navbar__icon" size={16} />
          </button>
          {showCompsDropdown && (
            <div className="navbar__dropdown navbar__dropdown--right">
              {/* Comps are now inactive - only show Ranks option */}
              <button className="navbar__dropdown-item" onClick={handleGoComps}>
                <img src="/Comp.png" alt="Comps" className="navbar__dropdown-icon" style={{ width: 20, height: 20 }} /> Comps
              </button>
              {/* Hidden features - keeping functionality intact */}
              {/* <button className="navbar__dropdown-item" onClick={() => setShowCompsDropdown(false)}>
                <RotateCcw className="navbar__dropdown-icon" size={16} /> Rewind
              </button>
              <button className="navbar__dropdown-item" onClick={() => setShowCompsDropdown(false)}>
                <FlaskConical className="navbar__dropdown-icon" size={16} /> Predict
              </button>
              <button className="navbar__dropdown-item" onClick={() => setShowCompsDropdown(false)}>
                <Cog className="navbar__dropdown-icon" size={16} /> Build
              </button> */}
            </div>
          )}
        </div>
        )}
      {/* <button
        className={`navbar__btn navbar__btn--feed${activeTab === 'home' ? ' navbar__btn--active' : ''}`}
        onClick={() => onTabChange && onTabChange('home')}
      >
        <TrendingUp className="navbar__icon" size={18} />
        Feed
      </button>
      <button
        className={`navbar__btn navbar__btn--create${activeTab === 'create' ? ' navbar__btn--active' : ''}`}
        onClick={() => onTabChange && onTabChange('create')}
      >
        <Plus className="navbar__icon" size={18} />
        Create
      </button> */}
   
    </div>
  </nav>
  );
};

export default Navbar;
