import React, { useEffect, useState } from "react";
import "./Create.css";
import api from "../../lib/api/axiosInstance";
import { formatPlayerNameFromParts } from "../../lib/utils/nameFormatter";

const formats = [
  {
    title: "A vs B"
  },
  {
    title: "A > B"
  },
  {
    title: "V1 vs V2"
  },
];

const Create = ({ onTabChange }) => {
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [selected, setSelected] = useState(0);
  const [playerA, setPlayerA] = useState("");
  const [playerB, setPlayerB] = useState("");
  const [why, setWhy] = useState("");
  const [tagline, setTagline] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [isPreview, setIsPreview] = useState(false);
  const [playerAResults, setPlayerAResults] = useState([]);
  const [playerBResults, setPlayerBResults] = useState([]);
  const [showAResults, setShowAResults] = useState(false);
  const [showBResults, setShowBResults] = useState(false);
  const [loadingA, setLoadingA] = useState(false);
  const [loadingB, setLoadingB] = useState(false);
  const [rateLimited, setRateLimited] = useState(false);
  const [selectedPlayerA, setSelectedPlayerA] = useState(null);
  const [selectedPlayerB, setSelectedPlayerB] = useState(null);
  const [directComparison, setDirectComparison] = useState("");

  // Custom debounce hook
  const useDebounce = (callback, delay) => {
    const timeoutRef = React.useRef();
    
    return React.useCallback((...args) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = setTimeout(() => callback(...args), delay);
    }, [callback, delay]);
  };

  // Debounced search functions
  const debouncedSearchA = useDebounce((value) => {
    searchPlayers(value, setPlayerAResults, setLoadingA);
  }, 500);

  const debouncedSearchB = useDebounce((value) => {
    searchPlayers(value, setPlayerBResults, setLoadingB);
  }, 500);

  useEffect(() => {
    getData();
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Autofill logic for direct comparison input
  useEffect(() => {
    if (selected === 0) {
      setDirectComparison("Direct Comparison");
    } else if (selected === 1) {
      setDirectComparison("Player A is better than Player B");
    } else if (selected === 2) {
      setDirectComparison("Player B is version 2 of Player A");
    }
  }, [selected]);

  const getData = async () => {
    try {
      const data = await api.get("/players", {
        params: {
          team: 1,
          season: 2021
        },
      });
    } catch (err) {
      console.error('Error fetching data:', err);
    }
  };

  // NBA API search function
  const searchPlayers = async (name, setResults, setLoading) => {
    if (!name || name.trim().length < 2) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const response = await api.get("/players", {
        params: { 
          search: name.trim()
        }
      });
      
      // Handle successful response
      if (response && response.response) {
        setResults(response.response || []);
      } else {
        setResults([]);
      }
      
    } catch (error) {
      console.error('Search error:', error);
      
      // Check if it's a rate limit error
      if (error.message && error.message.includes('rate limit')) {
        setRateLimited(true);
      } else {
        setRateLimited(false);
        setResults([]);
      }
    } finally {
      setLoading(false);
    }
  };

  // Function to handle comparison creation
  const handleCreateComparison = () => {
    if (!selectedPlayerA || !selectedPlayerB) {
      window.showToast('Please select both players', 'warning', 4000);
      return;
    }

    setIsPreview(false);
    setModalOpen(true);
  };

  // Function to handle preview
  const handlePreview = () => {
    if (!selectedPlayerA || !selectedPlayerB) {
      window.showToast('Please select both players', 'warning', 4000);
      return;
    }

    setIsPreview(true);
    setModalOpen(true);
  };

  // Function to handle sharing comparison
  const handleShareComparison = () => {
    const comparisonData = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      playerA: selectedPlayerA,
      playerB: selectedPlayerB,
      reason: why,
      format: formats[selected].title
    };

    // Get existing comparisons from localStorage
    const existingComparisons = JSON.parse(localStorage.getItem('playerComparisons') || '[]');
    
    // Add new comparison
    existingComparisons.unshift(comparisonData);
    
    // Store back to localStorage (keep only last 50 comparisons)
    localStorage.setItem('playerComparisons', JSON.stringify(existingComparisons.slice(0, 50)));
    
    // Dispatch custom event to notify home screen
    window.dispatchEvent(new CustomEvent('comparisonShared'));
    
    // Show success toast
    window.showToast('Comparison shared successfully!', 'success', 3000);
    
    // Close modal and reset form
    handleCloseModal();
    resetForm();
    
    // Navigate to home tab after successful share
    if (onTabChange) {
      onTabChange('home');
    }
  };

  // Function to close modal and reset form
  const handleCloseModal = () => {
    setModalOpen(false);
    setIsPreview(false);
  };

  // Function to reset form
  const resetForm = () => {
    setPlayerA("");
    setPlayerB("");
    setWhy("");
    setTagline("");
    setSelectedPlayerA(null);
    setSelectedPlayerB(null);
    setShowAResults(false);
    setShowBResults(false);
  };

  // Handlers for Player A
  const handlePlayerAChange = (e) => {
    const value = e.target.value;
    setPlayerA(value);
    setShowAResults(true);
    debouncedSearchA(value);
  };
  const handlePlayerAFocus = () => {
    if (playerA) {
      setShowAResults(true);
      debouncedSearchA(playerA);
    }
  };
  const handlePlayerASelect = (player) => {
    setPlayerA(formatPlayerNameFromParts(player.firstname, player.lastname));
    setSelectedPlayerA(player); 
    setShowAResults(false);
  };

  // Handlers for Player B
  const handlePlayerBChange = (e) => {
    const value = e.target.value;
    setPlayerB(value);
    setShowBResults(true);
    debouncedSearchB(value);
  };
  const handlePlayerBFocus = () => {
    if (playerB) {
      setShowBResults(true);
      debouncedSearchB(playerB);
    }
  };
  const handlePlayerBSelect = (player) => {
    setPlayerB(formatPlayerNameFromParts(player.firstname, player.lastname));
    setSelectedPlayerB(player);
    setShowBResults(false);
  };

  return (
    <div className="create-container">
      <div className="create-card">
        <div className="create-title-row">
          <span className="create-plus">+</span>
          <span className="create-title">Create New Comparison</span>
        </div>
        <div className="format-list">
          {formats.map((f, i) => (
            <div
              key={f.title}
              className={`format-card${selected === i ? " format-card--active" : ""}`}
              onClick={() => setSelected(i)}
            >
              <div className="format-title">{f.title}</div>
              <div className="format-desc">{f.desc}</div>
            </div>
          ))}
        </div>
        <input
          className="create-input"
          type="text"
          placeholder="Direct head-to-head comparison"
          value={directComparison}
          onChange={e => setDirectComparison(e.target.value)}
        />
        
        <div className="input-label">Search Players *</div>
        {rateLimited && (
          <div className="rate-limit-warning">
            Rate limit exceeded. Showing cached results.
          </div>
        )}
        
        <div style={{ position: 'relative' }}>
          <input
            className="create-input"
            type="text"
            placeholder="Search player 1..."
            value={playerA}
            onChange={handlePlayerAChange}
            onFocus={handlePlayerAFocus}
            onBlur={() => setTimeout(() => setShowAResults(false), 200)}
            autoComplete="off"
          />
          {showAResults && (
            <div className="dropdown-results enhanced-dropdown-results">
              {loadingA ? (
                <div className="dropdown-item enhanced-dropdown-item">Loading...</div>
              ) : playerAResults.length > 0 ? (
                playerAResults.map((p) => (
                  <div
                    key={p.id}
                    className="dropdown-item enhanced-dropdown-item"
                    onMouseDown={() => handlePlayerASelect(p)}
                  >
                    <span className="dropdown-avatar">
                      {p.firstname && p.lastname ? `${p.firstname[0]}${p.lastname[0]}`.toUpperCase() : '👤'}
                    </span>
                    <span className="dropdown-player-name">{formatPlayerNameFromParts(p.firstname, p.lastname)}</span>
                    {p.team && <span className="dropdown-team-badge">{p.team.name}</span>}
                  </div>
                ))
              ) : (
                <div className="dropdown-item enhanced-dropdown-item no-results">No results</div>
              )}
            </div>
          )}
        </div>
        
        <div style={{ position: 'relative' }}>
          <input
            className="create-input"
            type="text"
            placeholder="Search player 2..."
            value={playerB}
            onChange={handlePlayerBChange}
            onFocus={handlePlayerBFocus}
            onBlur={() => setTimeout(() => setShowBResults(false), 200)}
            autoComplete="off"
          />
          {showBResults && (
            <div className="dropdown-results enhanced-dropdown-results">
              {loadingB ? (
                <div className="dropdown-item enhanced-dropdown-item">Loading...</div>
              ) : playerBResults.length > 0 ? (
                playerBResults.map((p) => (
                  <div
                    key={p.id}
                    className="dropdown-item enhanced-dropdown-item"
                    onMouseDown={() => handlePlayerBSelect(p)}
                  >
                    <span className="dropdown-avatar">
                      {p.firstname && p.lastname ? `${p.firstname[0]}${p.lastname[0]}`.toUpperCase() : '👤'}
                    </span>
                    <span className="dropdown-player-name">{formatPlayerNameFromParts(p.firstname, p.lastname)}</span>
                    {p.team && <span className="dropdown-team-badge">{p.team.name}</span>}
                  </div>
                ))
              ) : (
                <div className="dropdown-item enhanced-dropdown-item no-results">No results</div>
              )}
            </div>
          )}
        </div>
        
        <div className="input-label">Tagline <span className="optional-text">(optional)</span></div>
        <input
          className="create-input"
          type="text"
          placeholder="e.g., The Splash Brothers Showdown"
          value={tagline}
          onChange={e => setTagline(e.target.value)}
          maxLength={30}
        />
        {tagline.length > 0 && (
          <div className="char-count" style={{ 
            fontSize: '0.8rem', 
            color: tagline.length >= 30 ? '#ef4444' : '#6b7280',
            textAlign: 'right',
            marginTop: '4px'
          }}>
            {tagline.length}/30
          </div>
        )}
        
        <div className="input-label">Your Analysis <span className="optional-text">(optional)</span></div>
        <textarea
          className="create-input"
          placeholder="e.g., Both are elite shooters, but Curry's volume and efficiency give him the edge."
          value={why}
          onChange={e => setWhy(e.target.value)}
          rows={4}
          maxLength={200}
        />
        {why.length > 0 && (
          <div className="char-count" style={{ 
            fontSize: '0.8rem', 
            color: why.length >= 200 ? '#ef4444' : '#6b7280',
            textAlign: 'right',
            marginTop: '4px'
          }}>
            {why.length}/200
          </div>
        )}
        
        <div className="button-container">
          <button className="create-submit-btn" onClick={handleCreateComparison}>Create Comparison</button>
          <button className="preview-btn" onClick={handlePreview}>Preview</button>
        </div>
      </div>
      
      {modalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          // background: 'linear-gradient(135deg, rgba(15, 26, 58, 0.95) 0%, rgba(30, 58, 138, 0.95) 50%, rgba(15, 26, 58, 0.95) 100%)',
          backdropFilter: 'blur(10px)',
          zIndex: 1000
        }}>
          <div style={{
            background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.4) 0%, rgba(15, 23, 42, 0.4) 100%)',
            borderRadius: '24px',
            width: '90%',
            maxWidth: '800px',
            maxHeight: '90vh',
            overflow: 'hidden',
            position: 'relative',
            border: '1px solid rgba(51, 65, 85, 0.4)',
            backdropFilter: 'blur(16px)',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{
              padding: '14px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: '1px solid rgba(51, 65, 85, 0.4)'
            }}>
              <div style={{
                color: '#fff',
                fontSize: '1.25rem',
                fontWeight: '600'
              }}>Player Comparison</div>
              <button 
                onClick={handleCloseModal}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  padding: '8px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.5rem',
                  fontWeight: 'bold'
                }}
                onMouseEnter={(e) => e.target.style.color = '#fff'}
                onMouseLeave={(e) => e.target.style.color = '#94a3b8'}
              >
                ×
              </button>
            </div>

            <div style={{ 
              padding: isMobile ? '16px 12px' : '24px', 
              flex: 1, 
              overflowY: 'auto',
              overflowX: 'hidden' 
            }}>
              <div style={{
                display: 'flex',
                flexDirection: isMobile ? 'column' : 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: isMobile ? '16px' : '24px',
                padding: isMobile ? '0 8px' : '0 40px'
              }}>
                {/* Player A */}
                <div style={{ textAlign: 'center', flex: '0' }}>
                  <div style={{
                    width: '80px',
                    height: '80px',
                    borderRadius: '50%',
                    // background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.5rem',
                    fontWeight: 'bold',
                    color: '#fff',
                    margin: '0 auto 16px auto',
                    border: '4px solid #e5e7eb'
                  }}>
                    {selectedPlayerA && selectedPlayerA.firstname && selectedPlayerA.lastname ? 
                      `${selectedPlayerA.firstname[0]}${selectedPlayerA.lastname[0]}`.toUpperCase() : 'LJ'
                    }
                  </div>
                  <div style={{
                    fontSize: '1.5rem',
                    fontWeight: 'bold',
                    color: '#1f2937',
                    textDecorationColor: '#3b82f6',
                    marginBottom: '4px',
                    color: '#ebecefff'
                  }}>
                    {selectedPlayerA ? formatPlayerNameFromParts(selectedPlayerA.firstname, selectedPlayerA.lastname) : 'LeBron James'}
                  </div>
                </div>

                {/* VS Divider */}
                <div style={{
                  flex: isMobile ? '1' : '0 0 auto',
                  textAlign: 'center',
                  margin: isMobile ? '12px 0' : '0 20px'
                }}>
                  <div style={{
                    background: '#8b5cf6',
                    color: '#fff',
                    padding: isMobile ? '8px 16px' : '12px 24px',
                    borderRadius: '8px',
                    fontSize: isMobile ? '1rem' : '1.25rem',
                    fontWeight: 'bold'
                  }}>
                    VS
                  </div>
                </div>

                {/* Player B */}
                <div style={{ textAlign: 'center', flex: '0 0 200px' }}>
                  <div style={{
                    width: '80px',
                    height: '80px',
                    borderRadius: '50%',
                    // background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.5rem',
                    fontWeight: 'bold',
                    color: '#fff',
                    margin: '0 auto 16px auto',
                    border: '4px solid #e5e7eb'
                  }}>
                    {selectedPlayerB && selectedPlayerB.firstname && selectedPlayerB.lastname ? 
                      `${selectedPlayerB.firstname[0]}${selectedPlayerB.lastname[0]}`.toUpperCase() : 'MJ'
                    }
                  </div>
                  <div style={{
                    fontSize: '1.5rem',
                    fontWeight: 'bold',
                    color: '#ebecefff',
                    marginBottom: '4px'
                  }}>
                    {selectedPlayerB ? formatPlayerNameFromParts(selectedPlayerB.firstname, selectedPlayerB.lastname) : 'Michael Jordan'}
                  </div>
                </div>
              </div>

              {/* Stats Comparison Table */}
              <div style={{
                border: '2px solid #374151',
                borderRadius: '8px',
                overflow: 'hidden',
                background: 'rgba(255, 255, 255, 0.95)'
              }}>
                {/* Table Header */}
                <div style={{
                  background: '#dc2626',
                  color: '#fff',
                  padding: '12px',
                  textAlign: 'center',
                  fontSize: '1.25rem',
                  fontWeight: 'bold'
                }}>
                  Overall Stats
                </div>

                {/* Stats Rows */}
                {[
                  { 
                    stat: 'G', 
                    playerA: selectedPlayerA?.games_played || '1562', 
                    playerB: selectedPlayerB?.games_played || '1072',
                    highlight: 'A'
                  },
                  { 
                    stat: 'PTS/G', 
                    playerA: selectedPlayerA?.points || '27.0', 
                    playerB: selectedPlayerB?.points || '30.1',
                    highlight: 'B'
                  },
                  { 
                    stat: 'TRB/G', 
                    playerA: selectedPlayerA?.rebounds || '7.5', 
                    playerB: selectedPlayerB?.rebounds || '6.2',
                    highlight: 'A'
                  },
                  { 
                    stat: 'AST/G', 
                    playerA: selectedPlayerA?.assists || '7.4', 
                    playerB: selectedPlayerB?.assists || '5.3',
                    highlight: 'A'
                  },
                  { 
                    stat: 'STL/G', 
                    playerA: selectedPlayerA?.steals || '1.5', 
                    playerB: selectedPlayerB?.steals || '2.3',
                    highlight: 'B'
                  },
                  { 
                    stat: 'BLK/G', 
                    playerA: selectedPlayerA?.blocks || '0.7', 
                    playerB: selectedPlayerB?.blocks || '0.8',
                    highlight: 'B'
                  },
                  { 
                    stat: 'FG%', 
                    playerA: selectedPlayerA?.fg_pct || '.506', 
                    playerB: selectedPlayerB?.fg_pct || '.497',
                    highlight: 'A'
                  },
                  { 
                    stat: '3P%', 
                    playerA: selectedPlayerA?.fg3_pct || '.349', 
                    playerB: selectedPlayerB?.fg3_pct || '.327',
                    highlight: 'A'
                  },
                  { 
                    stat: 'FT%', 
                    playerA: selectedPlayerA?.ft_pct || '.737', 
                    playerB: selectedPlayerB?.ft_pct || '.835',
                    highlight: 'B'
                  },
                  { 
                    stat: 'eFG%', 
                    playerA: selectedPlayerA?.efg_pct || '.548', 
                    playerB: selectedPlayerB?.efg_pct || '.509',
                    highlight: 'A'
                  }
                ].map((row, index) => (
                  <div key={index} style={{
                    display: 'flex',
                    borderBottom: index < 9 ? '1px solid #d1d5db' : 'none'
                  }}>
                    {/* Player A Stats */}
                    <div style={{
                      flex: 1,
                      padding: isMobile ? '8px 4px' : '12px',
                      textAlign: 'center',
                      fontSize: isMobile ? '0.875rem' : '1.1rem',
                      fontWeight: '600',
                      color: '#374151',
                      background: row.highlight === 'A' ? '#dcfce7' : 'rgba(255, 255, 255, 0.8)'
                    }}>
                      {row.playerA}
                    </div>
                    
                    {/* Stat Label */}
                    <div style={{
                      flex: '0 0 70px',
                      padding: isMobile ? '8px 4px' : '12px',
                      textAlign: 'center',
                      fontSize: isMobile ? '0.875rem' : '1.1rem',
                      fontWeight: 'bold',
                      color: '#374151',
                      background: '#f9fafb',
                      border: '1px solid #d1d5db',
                      borderTop: 'none',
                      borderBottom: 'none'
                    }}>
                      {row.stat}
                    </div>
                    
                    {/* Player B Stats */}
                    <div style={{
                      flex: 1,
                      padding: isMobile ? '8px 4px' : '12px',
                      textAlign: 'center',
                      fontSize: isMobile ? '0.875rem' : '1.1rem',
                      fontWeight: '600',
                      color: '#374151',
                      background: row.highlight === 'B' ? '#dcfce7' : 'rgba(255, 255, 255, 0.8)'
                    }}>
                      {row.playerB}
                    </div>
                  </div>
                ))}
              </div>

              {/* Tagline */}
              {tagline && (
                <div style={{
                  textAlign: 'center',
                  fontSize: '1.5rem',
                  fontWeight: 'bold',
                  color: '#fff',
                  margin: '24px 0 16px 0',
                  padding: '16px',
                  background: 'rgba(15, 23, 42, 0.6)',
                  borderRadius: '8px',
                  border: '1px solid rgba(51, 65, 85, 0.4)',
                  backdropFilter: 'blur(8px)'
                }}>
                  {tagline}
                </div>
              )}

              {/* Analysis section */}
              {why && (
                <div style={{ 
                  background: 'rgba(15, 23, 42, 0.6)', 
                  borderRadius: '8px', 
                  padding: '20px',
                  border: '1px solid rgba(51, 65, 85, 0.4)',
                  marginTop: '20px',
                  backdropFilter: 'blur(8px)'
                }}>
                  <div style={{ 
                    fontSize: '1rem', 
                    fontWeight: '600', 
                    color: '#fff', 
                    marginBottom: '12px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}>
                    ANALYSIS
                  </div>
                  <div style={{ 
                    fontSize: '1rem', 
                    color: 'rgba(226, 232, 240, 0.9)', 
                    lineHeight: '1.6',
                    fontWeight: '400'
                  }}>
                    {why}
                  </div>
                </div>
              )}
            </div>

            {/* Footer with action buttons */}
            {!isPreview && (
              <div style={{
                padding: '20px 24px',
                borderTop: '1px solid rgba(51, 65, 85, 0.4)',
                display: 'flex',
                justifyContent: 'center',
                gap: '16px',
                background: 'rgba(0, 0, 0, 0.1)',
                backdropFilter: 'blur(8px)'
              }}>
                <button
                  style={{
                  background: 'linear-gradient(135deg, #f97316 0%, #ec4899 100%)',
                  color: '#fff',
                  border: 'none',
                  padding: '12px 32px',
                  borderRadius: '8px',
                  fontSize: '1rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                }}
                onClick={handleShareComparison}
                onMouseEnter={(e) => {
                  e.target.style.transform = 'translateY(-1px)';
                  e.target.style.boxShadow = '0 6px 20px rgba(249, 115, 22, 0.4)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
                }}
              >
                Share Comparison
              </button>
              
              <button
                style={{
                  background: 'linear-gradient(135deg, #f97316 0%, #ec4899 100%)',
                  color: '#fff',
                  border: 'none',
                  padding: '12px 32px',
                  borderRadius: '8px',
                  fontSize: '1rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                }}
                onClick={handleCloseModal}
                onMouseEnter={(e) => {
                  e.target.style.transform = 'translateY(-1px)';
                  e.target.style.boxShadow = '0 6px 20px rgba(249, 115, 22, 0.4)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
                }}
              >
                Confirm
              </button>
            </div>
              )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Create;