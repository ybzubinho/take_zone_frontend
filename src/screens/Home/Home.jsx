import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { TbArrowBigUp, TbArrowBigDown } from "react-icons/tb";
import { FaRegComment } from "react-icons/fa";
import Header from "../../components/Header/Header";
import Navbar from "../../components/Navbar/Navbar";
import FeaturedComparison from "../FeaturedComparison/FeaturedComparison";
import FilterBar from "../../components/FilterBar/FilterBar";
import Create from "../Create/Create";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import ShareModal from "../../components/ShareModal/ShareModal";
import DetailsModal from "../../components/DetailsModal/DetailsModal";
import ThemedModal from "../../components/ThemedModal";
import { formatPlayerNameFromParts } from "../../lib/utils/nameFormatter";
import "./Home.css";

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

// Helper function to format player comparison title
const formatComparisonTitle = (playerA, playerB, format) => {
  if (format === "A vs B") {
    return `${formatPlayerNameFromParts(playerA.firstname, playerA.lastname)} vs ${formatPlayerNameFromParts(playerB.firstname, playerB.lastname)}`;
  }
  return `${formatPlayerNameFromParts(playerA.firstname, playerA.lastname)} vs ${formatPlayerNameFromParts(playerB.firstname, playerB.lastname)}`;
};

const Card = ({ comparison, onShare, onShowDetails }) => {
  const [showCommentBox, setShowCommentBox] = React.useState(false);
  const [showComments, setShowComments] = React.useState(false);
  const [showAllComments, setShowAllComments] = React.useState(false);
  const [newComment, setNewComment] = React.useState("");
  const [commentUsername, setCommentUsername] = React.useState("");
  const [comments, setComments] = React.useState([]);
  const [likes, setLikes] = React.useState(0);
  const [isLiked, setIsLiked] = React.useState(false);

  // Load comments and likes for this comparison from localStorage
  React.useEffect(() => {
    const storedComments = JSON.parse(localStorage.getItem(`comments_${comparison.id}`) || '[]');
    setComments(storedComments);
    
    const storedLikes = JSON.parse(localStorage.getItem(`likes_${comparison.id}`) || '0');
    setLikes(storedLikes);
    
    // Check if current user has liked this comparison
    const likedByUser = JSON.parse(localStorage.getItem(`liked_${comparison.id}`) || 'false');
    setIsLiked(likedByUser);
  }, [comparison.id]);

  const handleCommentSubmit = () => {
    if (newComment.trim()) {
      const newCommentObj = {
        id: Date.now(),
        user: commentUsername.trim() || "Anonymous",
        text: newComment.trim(),
        time: new Date().toISOString(),
        timestamp: Date.now()
      };

      const updatedComments = [newCommentObj, ...comments];
      setComments(updatedComments);
      
      // Store comments in localStorage
      localStorage.setItem(`comments_${comparison.id}`, JSON.stringify(updatedComments));
      
      setNewComment("");
      setCommentUsername("");
      setShowCommentBox(false);
      
      // Show success toast
      window.showToast('Comment added successfully!', 'success', 2000);
    }
  };

  const handleLike = () => {
    if (isLiked) {
      // Unlike
      const newLikes = likes - 1;
      setLikes(newLikes);
      setIsLiked(false);
      localStorage.setItem(`likes_${comparison.id}`, JSON.stringify(newLikes));
      localStorage.setItem(`liked_${comparison.id}`, JSON.stringify(false));
      window.showToast('Removed from likes', 'info', 2000);
    } else {
      // Like
      const newLikes = likes + 1;
      setLikes(newLikes);
      setIsLiked(true);
      localStorage.setItem(`likes_${comparison.id}`, JSON.stringify(newLikes));
      localStorage.setItem(`liked_${comparison.id}`, JSON.stringify(true));
      window.showToast('Added to likes!', 'success', 2000);
    }
  };

  // Get recent 3 comments for initial display
  const recentComments = comments.slice(0, 3);
  const hasMoreComments = comments.length > 3;

  // Comment section styles
  const commentsSection = {
    marginTop: '16px',
    background: 'linear-gradient(135deg, #23272f 0%, #1e293b 100%)',
    borderRadius: '12px',
    padding: '16px',
    border: '1px solid #393e47',
    animation: 'slideDown 0.3s ease-out',
    maxHeight: '500px',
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
    color: '#f97316',
    fontSize: '1.1rem',
    fontWeight: '700',
    margin: 0,
    display: 'flex',
    alignItems: 'center',
    gap: '6px'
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
    maxHeight: '300px',
    overflowY: 'auto',
    paddingRight: '8px'
  };

  const commentItem = {
    display: 'flex',
    gap: '10px',
    padding: '12px',
    background: 'linear-gradient(135deg, #181c23 0%, #23272f 100%)',
    borderRadius: '8px',
    border: '1px solid #393e47'
  };

  const commentAvatar = {
    width: '32px',
    height: '32px',
    background: 'linear-gradient(135deg, #f97316 0%, #fb923c 100%)',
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
    color: '#f97316',
    fontWeight: '600',
    fontSize: '0.9rem',
    marginBottom: '2px'
  };

  const commentText = {
    color: '#fff',
    fontSize: '0.9rem',
    lineHeight: '1.4',
    marginBottom: '2px'
  };

  const commentTime = {
    color: '#a3a3a3',
    fontSize: '0.75rem',
    fontWeight: '500'
  };

  const viewAllButton = {
    background: 'linear-gradient(135deg, #f97316 0%, #fb923c 100%)',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    padding: '8px 16px',
    fontSize: '0.9rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.2s',
    marginTop: '8px',
    width: '100%'
  };

  const handleViewAllComments = () => {
    setShowAllComments(true);
  };

  const handleCloseComments = () => {
    setShowComments(false);
    setShowAllComments(false);
  };

  return (
    <section className="featured">
      <div className="featured__label">
        <span className="featured__icon">⚡</span> {comparison.format}
      </div>
      <div className="featured__time">
        <span role="img" aria-label="time">⏰</span> {formatTimeAgo(comparison.timestamp)}
      </div>
      <div 
        className="featured__title" 
        style={{ 
          cursor: 'pointer',
          transition: 'color 0.2s ease',
          userSelect: 'none'
        }}
        onClick={() => onShowDetails(comparison)}
        onMouseEnter={(e) => {
          e.target.style.color = '#f97316';
        }}
        onMouseLeave={(e) => {
          e.target.style.color = '#fff';
        }}
      >
        {formatComparisonTitle(comparison.playerA, comparison.playerB, comparison.format)}
      </div>
      <div className="featured__subtitle">{comparison.reason}</div>
      <div className="featured__stats">
        <span className="featured__stat"><span role="img" aria-label="views">👁️</span> 0</span>
        <span 
          className="featured__stat" 
          style={{ 
            cursor: 'pointer',
            color: isLiked ? '#f97316' : 'inherit',
            fontWeight: isLiked ? '600' : 'normal',
            display: 'flex',
            alignItems: 'center',
            gap: '4px'
          }}
          onClick={handleLike}
        >
          <TbArrowBigUp size={16} />
          {likes}
          <TbArrowBigDown size={16} />
        </span>
        <span className="featured__stat" style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }} onClick={() => setShowComments(!showComments)}>
          <FaRegComment size={16} />
          {comments.length}
        </span>
        <button 
          className="featured__share" 
          style={{ marginLeft: 'auto' }}
          onClick={() => onShare(comparison)}
        >
          Share
        </button>
      </div>
      <div style={{ fontSize: '0.8rem', color: '#a3a3a3', marginTop: '8px' }}>
        by @{comparison.username}
      </div>
      
      {/* Add new comment */}
      {showCommentBox && (
        <div className="featured__commentbox">
          <div className="featured__commentrow">
            <span className="featured__avatar">
              {commentUsername.trim() ? (
                commentUsername.charAt(0).toUpperCase()
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                </svg>
              )}
            </span>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <input
                className="featured__input"
                placeholder="Your username (optional)"
                value={commentUsername}
                onChange={(e) => setCommentUsername(e.target.value)}
                style={{ 
                  fontSize: '0.9rem', 
                  padding: '8px 12px',
                  height: 'auto',
                  minHeight: '36px'
                }}
              />
              <textarea
                className="featured__input"
                placeholder="Add a comment..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                rows={2}
                style={{ resize: 'vertical', minHeight: '38px', maxHeight: '120px' }}
              />
            </div>
          </div>
          <button className="featured__commentbtn" onClick={handleCommentSubmit}>Comment</button>
        </div>
      )}

      {/* Toggle comment input */}
      <button 
        className="featured__add-comment-btn" 
        onClick={() => setShowCommentBox(!showCommentBox)}
      >
        {showCommentBox ? 'Cancel' : 'Add Comment'}
      </button>

      {/* Comments Section - Separate from comment input */}
      {showComments && (
        <div style={commentsSection}>
          <div style={commentsHeader}>
            <h4 style={commentsTitle}>
              <FaRegComment size={16} style={{ display: 'inline-block', marginRight: '6px' }} />
              {showAllComments ? 'All Comments' : 'Recent Comments'}
            </h4>
            <span style={commentsCount}>{comments.length}</span>
          </div>
          <div style={commentsListStyle}>
            {(showAllComments ? comments : recentComments).map((comment) => (
              <div key={comment.id} style={commentItem}>
                <div style={commentAvatar}>
                  {comment.user.charAt(0)}
                </div>
                <div style={commentContent}>
                  <div style={commentUser}>{comment.user}</div>
                  <div style={commentText}>{comment.text}</div>
                  <div style={commentTime}>{formatCommentTime(comment.time)}</div>
                </div>
              </div>
            ))}
          </div>
          {!showAllComments && hasMoreComments && (
            <button 
              style={viewAllButton}
              onClick={handleViewAllComments}
              onMouseEnter={(e) => {
                e.target.style.transform = 'translateY(-1px)';
                e.target.style.boxShadow = '0 4px 12px 0 rgba(249, 115, 22, 0.3)';
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = 'none';
              }}
            >
              View All Comments ({comments.length})
            </button>
          )}
          {showAllComments && (
            <button 
              style={{...viewAllButton, background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)'}}
              onClick={handleCloseComments}
              onMouseEnter={(e) => {
                e.target.style.transform = 'translateY(-1px)';
                e.target.style.boxShadow = '0 4px 12px 0 rgba(239, 68, 68, 0.3)';
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = 'none';
              }}
            >
              Close Comments
            </button>
          )}
        </div>
      )}
    </section>
  );
};

const Home = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('features');
  const [showComingSoon, setShowComingSoon] = useState(false);
  const [comingSoonTab, setComingSoonTab] = useState('');
  const [activeFilter, setActiveFilter] = useState('trending');
  const [comparisons, setComparisons] = useState([]);
  const [shareModal, setShareModal] = useState({ isOpen: false, comparison: null });
  const [detailsModal, setDetailsModal] = useState({ isOpen: false, comparison: null });

  // Function to load comparisons from localStorage
  const loadComparisons = () => {
    const storedComparisons = JSON.parse(localStorage.getItem('playerComparisons') || '[]');
    setComparisons(storedComparisons);
  };

  // Load comparisons from localStorage on component mount
  useEffect(() => {
    loadComparisons();
  }, []);

  // Listen for localStorage changes
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'playerComparisons') {
        loadComparisons();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    
    // Also listen for custom event when comparison is shared
    const handleComparisonShared = () => {
      loadComparisons();
    };

    window.addEventListener('comparisonShared', handleComparisonShared);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('comparisonShared', handleComparisonShared);
    };
  }, []);

  // Handle comparison deletion
  const handleDeleteComparison = (comparisonId) => {
    const updatedComparisons = comparisons.filter(comp => comp.id !== comparisonId);
    setComparisons(updatedComparisons);
    localStorage.setItem('playerComparisons', JSON.stringify(updatedComparisons));
    window.showToast('Comparison deleted successfully!', 'success', 3000);
  };

  // Handle share modal
  const handleShare = (comparison) => {
    // Small delay to prevent flickering
    setTimeout(() => {
      setShareModal({ isOpen: true, comparison });
    }, 10);
  };

  const handleCloseShareModal = () => {
    setShareModal({ isOpen: false, comparison: null });
  };

  // Handle details modal
  const handleShowDetails = (comparison) => {
    setDetailsModal({ isOpen: true, comparison });
  };

  const handleCloseDetailsModal = () => {
    setDetailsModal({ isOpen: false, comparison: null });
  };

  const getComingSoonMessage = (tab) => {
    switch (tab) {
      case 'rank':
        return "Coming soon! Rank your favorite players, create and share tiers, and see what the consensus is.";
      case 'home':
        return "The TakeZone in real time. Watch takes roll in, comment, like, and see how your takes stack up.";
      case 'create':
        return "Create your own shareable player comparisons and takes. Unique, customizable, and easy.";
      default:
        return "This feature is coming soon!";
    }
  };

  const handleTabChange = (tab) => {
    if (tab === 'home' || tab === 'create') {
      setComingSoonTab(tab);
      setShowComingSoon(true);
      return;
    }
    if (tab === 'rank') {
      navigate('/ranks');
      return;
    }
    setActiveTab(tab);
  };

  return (
    <>
      <Header />
      <Navbar activeTab={activeTab} onTabChange={handleTabChange} hidePrimaryTabs={activeTab === 'features'} />
      <div className="app-content">
        {activeTab === 'features' && (
          <div className="card-list">
            <FeaturedComparison />
          </div>
        )}
      </div>
      <ThemedModal
        isOpen={showComingSoon}
        onClose={() => {
          setShowComingSoon(false);
          setComingSoonTab('');
        }}
        title="Coming Soon"
        message={getComingSoonMessage(comingSoonTab)}
        icon="🚧"
      />
      {/* Share Modal - rendered at the top level */}
      {shareModal.isOpen && shareModal.comparison && (
        <ShareModal 
          isOpen={shareModal.isOpen}
          onClose={handleCloseShareModal}
          comparison={shareModal.comparison}
        />
      )}
      {/* Details Modal - rendered at the top level */}
      {detailsModal.isOpen && detailsModal.comparison && (
        <DetailsModal 
          isOpen={detailsModal.isOpen}
          onClose={handleCloseDetailsModal}
          comparison={detailsModal.comparison}
        />
      )}
    </>
  );
};

export default Home;