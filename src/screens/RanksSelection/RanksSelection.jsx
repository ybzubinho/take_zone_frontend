import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { List, Grid3x3, TrendingUp, Clock } from "lucide-react";
import Header from "../../components/Header/Header";
import Navbar from "../../components/Navbar/Navbar";
import "./RanksSelection.css";

const RanksSelection = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('rank');
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'grid'
  const [filterMode, setFilterMode] = useState('trending'); // 'trending' or 'recent'

  const handleTabChange = (tab) => {
    if (tab === 'features') {
      navigate('/');
      return;
    }
    setActiveTab(tab);
  };

  const handleRankingSelection = (rankingType) => {
    // Only allow navigation for NFL QB rankings
    if (rankingType === 'nfl-qb') {
      navigate(`/ranking/${rankingType}`);
    }
    // For other ranking types, do nothing (coming soon)
  };

  const rankingOptions = [
    {
      id: 'nfl-qb',
      title: 'NFL QB Tiers',
      league: 'NFL',
      description: 'Rank Quarterbacks by tiers',
      isAvailable: true,
      icon: '🏈', // Football icon
      iconColor: '#8B4513' // Brown football color
    },
    {
      id: 'nfl-wr',
      title: 'NFL WR Tiers',
      league: 'NFL',
      description: 'Rank Wide Receivers by tiers',
      isAvailable: false,
      icon: '🏈',
      iconColor: '#8B4513'
    },
    {
      id: 'nfl-rb',
      title: 'NFL RB Tiers',
      league: 'NFL',
      description: 'Rank Running Backs by tiers',
      isAvailable: false,
      icon: '🏈',
      iconColor: '#8B4513'
    },
    {
      id: 'nfl-mvp',
      title: 'NFL MVP Ballot',
      league: 'NFL',
      description: 'Vote for NFL MVP',
      isAvailable: false,
      icon: '🏈',
      iconColor: '#8B4513'
    },
    {
      id: 'nba-mvp',
      title: 'NBA MVP Ballot',
      league: 'NBA',
      description: 'Vote for NBA MVP',
      isAvailable: false,
      icon: '🏀',
      iconColor: '#FF8C00' // Orange basketball color
    }
  ];

  return (
    <>
      <Header />
      <Navbar activeTab={activeTab} onTabChange={handleTabChange} hidePrimaryTabs={true} />
      <div className="app-content">
        <div className="fc-layout">
          {/* Left Sidebar */}
          <aside className="fc-left">
            <div className="fc-league-buttons">
              <button className="fc-league active">NFL</button>
              {/* Hidden sports - keeping functionality intact */}
              {/* <button className="fc-league" disabled>NBA</button>
              <button className="fc-league" disabled>EPL</button>
              <button className="fc-league" disabled>MLB</button> */}
            </div>
            <nav className="fc-nav">
              <button className="fc-nav-item" onClick={() => navigate('/comps')}>
                <img src="/Comp.png" alt="Comps" className="fc-nav-icon" />
                <span>Comps</span>
              </button>
              <button className="fc-nav-item fc-nav-item--secondary active">
                <img src="/Rank.png" alt="Ranks" className="fc-nav-icon" />
                <span>Ranks</span>
              </button>
              {/* Hidden features - keeping functionality intact */}
              {/* <button className="fc-nav-item" disabled>
                <span className="fc-nav-icon">⏯</span>
                <span>Story</span>
              </button>
              <button className="fc-nav-item" disabled>
                <span className="fc-nav-icon">🔮</span>
                <span>Predict</span>
              </button>
              <button className="fc-nav-item" disabled>
                <span className="fc-nav-icon">⚙️</span>
                <span>Build</span>
              </button> */}
            </nav>
          </aside>

          {/* Center Content */}
          <main className="fc-center">
            <div className="ranks-selection-container">
              <div className="ranks-selection-header">
                <h1 className="ranks-selection-title">Choose Your Ranking</h1>
                <p className="ranks-selection-subtitle">Select a category to start ranking players</p>
                
                {/* View and Filter Controls */}
                <div className="ranks-controls">
                  <div className="view-toggle">
                    <button 
                      className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
                      onClick={() => setViewMode('list')}
                      aria-label="List View"
                    >
                      <List className="btn-icon" size={18} />
                      <span className="btn-text">List View</span>
                    </button>
                    <button 
                      className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
                      onClick={() => setViewMode('grid')}
                      aria-label="Grid View"
                    >
                      <Grid3x3 className="btn-icon" size={18} />
                      <span className="btn-text">Grid View</span>
                    </button>
                  </div>
                  
                  <div className="filter-toggle">
                    <button 
                      className={`filter-toggle-btn ${filterMode === 'trending' ? 'active' : ''}`}
                      onClick={() => setFilterMode('trending')}
                      aria-label="Trending"
                    >
                      <TrendingUp className="btn-icon" size={18} />
                      <span className="btn-text">Trending</span>
                    </button>
                    <button 
                      className={`filter-toggle-btn ${filterMode === 'recent' ? 'active' : ''}`}
                      onClick={() => setFilterMode('recent')}
                      aria-label="Recent"
                    >
                      <Clock className="btn-icon" size={18} />
                      <span className="btn-text">Recent</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className={`ranks-options-container ${viewMode === 'list' ? 'list-view' : 'grid-view'}`}>
                {rankingOptions.map((option, index) => (
                  <div 
                    key={option.id}
                    className={`rank-option-card ${!option.isAvailable ? 'coming-soon' : ''} ${index === 0 && option.isAvailable ? 'active' : ''}`}
                    onClick={() => handleRankingSelection(option.id)}
                  >
                    <div className="rank-option-content">
                      <div className="rank-option-text">
                        <h3 className="rank-option-title">{option.title}</h3>
                        <p className="rank-option-description">{option.description}</p>
                      </div>
                      <div className="rank-option-right">
                        <div className="rank-option-icon" style={{ color: option.iconColor }}>
                          <span className="sport-icon">{option.icon}</span>
                        </div>
                        {option.isAvailable ? (
                          <div className="rank-option-arrow">
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M9 18L15 12L9 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          </div>
                        ) : (
                          <div className="soon-badge">SOON</div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </main>

          {/* Right Sidebar */}
          <aside className="fc-right">
            <div className="fc-search">
              <span className="fc-search-icon">🔍</span>
              <input placeholder="Search players or lists" />
            </div>
            <div className="fc-placements">
              <div className="fc-place">ads/placement</div>
              <div className="fc-place">ads/placement</div>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
};

export default RanksSelection;
