import React, { useState, useEffect, useRef } from "react";
import { TrendingUp, Clock, Filter, ChevronDown } from "lucide-react";
import "./FilterBar.css";

const FilterBar = ({ onFilterChange }) => {
  const [activeFilter, setActiveFilter] = useState("trending");
  const [showSportDropdown, setShowSportDropdown] = useState(false);
  const [selectedSport, setSelectedSport] = useState("NFL");
  const dropdownRef = useRef(null);

  const sports = [
    // Only show NFL - other sports hidden
    { id: "NFL", name: "NFL", available: true }
    // Hidden sports - keeping functionality intact
    // { id: "NBA", name: "NBA", available: true },
    // { id: "MLB", name: "MLB", available: false },
    // { id: "NHL", name: "NHL", available: false },
    // { id: "SOCCER", name: "Soccer", available: false },
    // { id: "TENNIS", name: "Tennis", available: false }
  ];

  const handleFilterClick = (filter) => {
    setActiveFilter(filter);
    if (onFilterChange) {
      onFilterChange(filter);
    }
  };

  const handleSportSelect = (sport) => {
    if (sport.available) {
      setSelectedSport(sport.name);
      setShowSportDropdown(false);
      if (onFilterChange) {
        onFilterChange(`sport-${sport.id}`);
      }
    }
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowSportDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <div className="filter-bar">
      <div className="filter-bar__container">
        <div className="filter-bar__title">
          <h2 className="filter-bar__heading">Community Comparisons</h2>
        </div>
        <div className="filter-bar__buttons">
          <button 
            className={`filter-btn ${activeFilter === "trending" ? "filter-btn--active" : ""}`}
            onClick={() => handleFilterClick("trending")}
          >
            <TrendingUp className="filter-icon" size={16} />
            Trending
          </button>
          <button 
            className={`filter-btn ${activeFilter === "latest" ? "filter-btn--active" : ""}`}
            onClick={() => handleFilterClick("latest")}
          >
            <Clock className="filter-icon" size={16} />
            Latest
          </button>
          <div className="sport-filter-container" ref={dropdownRef}>
            <button 
              className={`filter-btn sport-filter-btn ${activeFilter.startsWith("sport-") ? "filter-btn--active" : ""}`}
              onClick={() => setShowSportDropdown(!showSportDropdown)}
            >
              <Filter className="filter-icon" size={16} />
              {selectedSport}
              <ChevronDown className="filter-icon" size={16} />
            </button>
            {showSportDropdown && (
              <div className="sport-dropdown">
                {sports.map((sport) => (
                  <button
                    key={sport.id}
                    className={`sport-option ${sport.available ? "" : "sport-option--disabled"} ${selectedSport === sport.name ? "sport-option--active" : ""}`}
                    onClick={() => handleSportSelect(sport)}
                    disabled={!sport.available}
                  >
                    <span className="sport-name">{sport.name}</span>
                    {!sport.available && <span className="coming-soon">Coming Soon</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FilterBar; 