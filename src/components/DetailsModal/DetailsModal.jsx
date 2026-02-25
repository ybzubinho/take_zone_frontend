import React from "react";
import "./DetailsModal.css";
import { formatPlayerNameFromParts } from "../../lib/utils/nameFormatter";

const DetailsModal = ({ isOpen, onClose, comparison }) => {
  if (!isOpen || !comparison) return null;

  // Modal styles
  const modalStyle = {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backdropFilter: 'blur(10px)',
    zIndex: 1000
  };

  const modalContentStyle = {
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
    flexDirection: 'column',
    margin: '20px'
  };

  const modalHeaderStyle = {
    padding: '14px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid rgba(51, 65, 85, 0.4)'
  };

  const modalTitleStyle = {
    color: '#fff',
    fontSize: '1.25rem',
    fontWeight: '600',
    margin: 0
  };

  const modalCloseBtnStyle = {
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
    fontWeight: 'bold',
    transition: 'color 0.2s ease'
  };

  const vsStyle = {
    flex: window.innerWidth <= 768 ? '1' : '0 0 auto',
    textAlign: 'center',
    margin: window.innerWidth <= 768 ? '12px 0' : '0 20px'
  };

  const vsInnerStyle = {
    background: '#8b5cf6',
    color: '#fff',
    padding: window.innerWidth <= 768 ? '8px 16px' : '12px 24px',
    borderRadius: '8px',
    fontSize: window.innerWidth <= 768 ? '1rem' : '1.25rem',
    fontWeight: 'bold'
  };

  const modalContentScrollArea = {
    padding: '24px',
    flex: 1,
    overflowY: 'auto',
    overflowX: 'hidden'
  };

  const modalCardContainer = {
    display: 'flex',
    flexDirection: window.innerWidth <= 768 ? 'column' : 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: window.innerWidth <= 768 ? '16px' : '24px',
    padding: window.innerWidth <= 768 ? '0 8px' : '0 40px'
  };

  const modalCard = {
    flex: '0 0 200px',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center'
  };

  const modalCardPink = {
    ...modalCard,
    background: 'linear-gradient(135deg, #ec4899 0%, #f97316 100%)',
  };

  const avatarStyle = {
    width: '80px',
    height: '80px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.5rem',
    fontWeight: 'bold',
    color: '#fff',
    margin: '0 auto 16px auto',
    border: '4px solid #e5e7eb'
  };

  const playerNameStyle = {
    fontSize: '1.5rem',
    fontWeight: 'bold',
    color: '#ebecefff',
    marginBottom: '4px'
  };

  const statStyle = {
    fontSize: '1rem',
    margin: '4px 0',
    color: '#e2e8f0',
    fontWeight: '600'
  };

  const analysisStyle = {
    marginTop: '20px',
    background: 'rgba(15, 23, 42, 0.6)',
    borderRadius: '12px',
    padding: '20px',
    border: '1px solid rgba(51, 65, 85, 0.4)',
    backdropFilter: 'blur(8px)'
  };

  const metadataStyle = {
    marginTop: '16px',
    padding: '16px',
    background: 'linear-gradient(135deg, #23272f 0%, #1e293b 100%)',
    borderRadius: '12px',
    border: '1px solid rgba(249, 115, 22, 0.2)',
    fontSize: '0.9rem',
    color: '#a3a3a3',
  };

  const metadataItem = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '4px 0',
    borderBottom: '1px solid rgba(249, 115, 22, 0.1)',
  };

  const metadataLabel = {
    color: '#60a5fa',
    fontWeight: '600',
  };

  const metadataValue = {
    color: '#e2e8f0',
    fontWeight: '500',
  };

  // Comments section styles
  const commentsSection = {
    marginTop: '16px',
    background: 'linear-gradient(135deg, #23272f 0%, #1e293b 100%)',
    borderRadius: '12px',
    padding: '16px',
    border: '1px solid #393e47',
    maxHeight: '300px',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column'
  };

  const commentsHeader = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px',
    paddingBottom: '8px',
    borderBottom: '1px solid #393e47'
  };

  const commentsTitle = {
    color: '#60a5fa',
    fontSize: '1.1rem',
    fontWeight: '700',
    margin: 0,
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    textAlign: 'left'
  };

  const commentsCount = {
    background: '#f97316',
    color: '#fff',
    padding: '3px 8px',
    borderRadius: '12px',
    fontSize: '0.8rem',
    fontWeight: '600'
  };

  const commentsListStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    maxHeight: '200px',
    overflowY: 'auto',
    paddingRight: '8px'
  };

  const commentItem = {
    display: 'flex',
    gap: '10px',
    padding: '12px',
    background: 'linear-gradient(135deg, #181c23 0%, #23272f 100%)',
    borderRadius: '8px',
    border: '1px solid #393e47',
    textAlign: 'left'
  };

  const commentAvatar = {
    width: '32px',
    height: '32px',
    background: 'linear-gradient(135deg, #f97316 0%, #ec4899 100%)',
    color: '#fff',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '700',
    fontSize: '0.9rem',
    flexShrink: 0
  };

  const commentContent = {
    flex: 1
  };

  const commentUser = {
    color: '#60a5fa',
    fontWeight: '600',
    fontSize: '0.9rem',
    marginBottom: '2px',
    textAlign: 'left'
  };

  const commentText = {
    color: '#fff',
    fontSize: '0.9rem',
    lineHeight: '1.4',
    marginBottom: '2px',
    textAlign: 'left'
  };

  const commentTime = {
    color: '#a3a3a3',
    fontSize: '0.75rem',
    fontWeight: '500',
    textAlign: 'left'
  };

  // Helper function to format time ago
  const formatTimeAgo = (timestamp) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInSeconds = Math.floor((now - time) / 1000);
    
    if (diffInSeconds < 60) return `${diffInSeconds} seconds ago`;
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    return `${Math.floor(diffInSeconds / 86400)} days ago`;
  };

  // Helper function to format comment time
  const formatCommentTime = (timestamp) => {
    if (typeof timestamp === 'string') {
      return formatTimeAgo(timestamp);
    }
    if (typeof timestamp === 'number') {
      return formatTimeAgo(new Date(timestamp).toISOString());
    }
    return 'Just now';
  };

  // Load comments for this comparison
  const [comments, setComments] = React.useState([]);
  
  React.useEffect(() => {
    if (comparison && comparison.id) {
      const storedComments = JSON.parse(localStorage.getItem(`comments_${comparison.id}`) || '[]');
      setComments(storedComments);
    }
  }, [comparison]);

  return (
    <div style={modalStyle} onClick={onClose}>
      <div style={modalContentStyle} onClick={(e) => e.stopPropagation()}>
        <div style={modalHeaderStyle}>
          <h2 style={modalTitleStyle}>Comparison Details</h2>
          <button 
            style={modalCloseBtnStyle} 
            onClick={onClose}
            aria-label="Close modal"
            onMouseEnter={(e) => e.target.style.color = '#fff'}
            onMouseLeave={(e) => e.target.style.color = '#94a3b8'}
          >
            ×
          </button>
        </div>
                 <div style={modalContentScrollArea} className="modal-content-hide-scrollbar">
          <div style={modalCardContainer}>
            {/* Player A */}
            <div style={modalCard}>
              <div style={avatarStyle}>
                {comparison.playerA && comparison.playerA.firstname && comparison.playerA.lastname ? 
                  `${comparison.playerA.firstname[0]}${comparison.playerA.lastname[0]}`.toUpperCase() : '👤'
                }
              </div>
              <div style={playerNameStyle}>
                {comparison.playerA ? formatPlayerNameFromParts(comparison.playerA.firstname, comparison.playerA.lastname) : 'Player A'}
              </div>
              {comparison.playerA && (
                <div style={{ marginTop: '12px' }}>
                  <div style={statStyle}>Height: {comparison.playerA.height?.feets}'{comparison.playerA.height?.inches}"</div>
                  <div style={statStyle}>Weight: {comparison.playerA.weight?.pounds} lbs</div>
                  <div style={statStyle}>Position: {comparison.playerA.leagues?.standard?.pos || 'N/A'}</div>
                </div>
              )}
            </div>

            {/* VS Divider */}
            <div style={vsStyle}>
              <div style={vsInnerStyle}>VS</div>
            </div>

            {/* Player B */}
            <div style={modalCard}>
              <div style={avatarStyle}>
                {comparison.playerB && comparison.playerB.firstname && comparison.playerB.lastname ? 
                  `${comparison.playerB.firstname[0]}${comparison.playerB.lastname[0]}`.toUpperCase() : '👤'
                }
              </div>
              <div style={playerNameStyle}>
                {comparison.playerB ? formatPlayerNameFromParts(comparison.playerB.firstname, comparison.playerB.lastname) : 'Player B'}
              </div>
              {comparison.playerB && (
                <div style={{ marginTop: '12px' }}>
                  <div style={statStyle}>Height: {comparison.playerB.height?.feets}'{comparison.playerB.height?.inches}"</div>
                  <div style={statStyle}>Weight: {comparison.playerB.weight?.pounds} lbs</div>
                  <div style={statStyle}>Position: {comparison.playerB.leagues?.standard?.pos || 'N/A'}</div>
                </div>
              )}
            </div>
          </div>
          <div style={analysisStyle}>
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
              {comparison.reason || 'No comparison reason provided.'}
            </div>
            <div style={{
              textAlign: 'right',
              marginTop: '12px',
              fontWeight: '600',
              color: '#f97316'
            }}>
              @{comparison.username || 'hoopstats24'}
            </div>
          </div>
          
          {/* Format and Creation Info */}
          <div style={{
            ...metadataStyle,
            background: 'rgba(15, 23, 42, 0.6)',
            border: '1px solid rgba(51, 65, 85, 0.4)',
            marginTop: '20px',
            borderRadius: '12px',
            padding: '20px',
            backdropFilter: 'blur(8px)'
          }}>
            <div style={{
              textAlign: 'center',
              marginBottom: '12px',
              padding: '8px',
              background: 'linear-gradient(135deg, #f97316 0%, #ec4899 100%)',
              borderRadius: '8px',
              color: '#fff',
              fontWeight: '700',
              fontSize: '0.9rem'
            }}>
              📋 Comparison Details
            </div>
            <div style={metadataItem}>
              <span style={metadataLabel}>Format:</span>
              <span style={metadataValue}>
                <span style={{ 
                  background: 'linear-gradient(135deg, #f97316 0%, #ec4899 100%)',
                  padding: '4px 8px',
                  borderRadius: '6px',
                  fontSize: '0.8rem',
                  fontWeight: '600',
                  color: '#fff'
                }}>
                  {comparison.format}
                </span>
              </span>
            </div>
            <div style={metadataItem}>
              <span style={metadataLabel}>Created:</span>
              <span style={metadataValue}>{formatTimeAgo(comparison.timestamp)}</span>
            </div>
            <div style={metadataItem}>
              <span style={metadataLabel}>ID:</span>
              <span style={metadataValue}>#{comparison.id}</span>
            </div>
          </div>

          {/* Comments Section */}
          <div style={{
            marginTop: '20px',
            background: 'rgba(15, 23, 42, 0.6)',
            borderRadius: '12px',
            padding: '20px',
            border: '1px solid rgba(51, 65, 85, 0.4)',
            backdropFilter: 'blur(8px)'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '16px'
            }}>
              <h4 style={{
                color: '#fff',
                fontSize: '1rem',
                fontWeight: '600',
                margin: 0,
                textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}>
                💬 Community Comments
              </h4>
              <span style={{
                background: '#f97316',
                color: '#fff',
                padding: '4px 8px',
                borderRadius: '12px',
                fontSize: '0.8rem',
                fontWeight: '600'
              }}>{comments.length}</span>
            </div>
            <div style={{
              maxHeight: '300px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }} className="comments-scrollbar">
              {comments.length > 0 ? (
                comments.map((comment) => (
                  <div key={comment.id} style={{
                    background: 'rgba(15, 23, 42, 0.6)',
                    borderRadius: '8px',
                    padding: '16px',
                    border: '1px solid rgba(51, 65, 85, 0.4)',
                    display: 'flex',
                    gap: '12px'
                  }}>
                    <div style={{
                      width: '32px',
                      height: '32px',
                      background: 'linear-gradient(135deg, #f97316 0%, #ec4899 100%)',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#fff',
                      fontSize: '0.9rem',
                      fontWeight: '600'
                    }}>
                      {comment.user.charAt(0)}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{
                        color: '#60a5fa',
                        fontWeight: '600',
                        fontSize: '0.9rem',
                        marginBottom: '4px'
                      }}>{comment.user}</div>
                      <div style={{
                        color: '#e2e8f0',
                        fontSize: '0.9rem',
                        lineHeight: '1.5',
                        marginBottom: '4px'
                      }}>{comment.text}</div>
                      <div style={{
                        color: '#94a3b8',
                        fontSize: '0.8rem'
                      }}>{formatCommentTime(comment.time)}</div>
                    </div>
                  </div>
                ))
              ) : (
                <div style={{
                  color: '#94a3b8',
                  fontSize: '0.9rem',
                  padding: '16px',
                  textAlign: 'center'
                }}>
                  No comments yet. Be the first to comment!
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DetailsModal; 