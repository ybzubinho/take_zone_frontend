import React, { useState, useRef, useEffect } from "react";
import { Share, Share2, SquareCheckBig, TrendingUp, Trash2, Flame, ThumbsUp, ThumbsDown } from "lucide-react";
import { TbArrowBigUp, TbArrowBigDown } from "react-icons/tb";
import { FaRegComment } from "react-icons/fa";
import Loader from "../../../components/Loader/Loader";
import ShareCardModal from "../../../components/ShareCardModal/ShareCardModal";
import { formatPlayerName } from "../../../lib/utils/nameFormatter";
import ReactionPicker from "../../../components/Comments/ReactionPicker";
import ReactionSummary from "../../../components/Comments/ReactionSummary";
import "../../../components/Comments/CommentSection.css";
import CommentItem from "../../../components/Comments/CommentItem";
import "../../../components/Comments/CommentSection.css";
import { useApi } from "../../../lib/hooks/useApi";
import { apis } from "../../../lib/api/apis";

const FeatureCard = ({
  featuredData,
  isLoadingFeatured,
  selectedPlayer,
  handleVote,
  getFeaturedBarColor,
  getFeaturedBarColorClass,
  shouldShowVoteDisplay,
  comments,
  showCommentsModal,
  setShowCommentsModal,
  newComment,
  setNewComment,
  activeCommentId,
  setActiveCommentId,
  handleCommentSubmit,
  replyingTo,
  setReplyingTo,
  replyText,
  setReplyText,
  replyUsername,
  setReplyUsername,
  handleReplySubmit,
  cancelReply,
  startReply,
  expandedReplies,
  toggleReplies,
  handleCommentReaction,
  handleDeleteComment,
  checkedCards,
  isFeaturedHighestVote,
  user,
  showAllComments,
  toggleShowAllComments,
  sortCommentsByReactions
}) => {
  const [showShareModal, setShowShareModal] = useState(false);
  const [globalReactions, setGlobalReactions] = useState({ like: 0, love: 0, insightful: 0, celebrate: 0, support: 0, funny: 0 });
  const [reactionsList, setReactionsList] = useState([]);
  const [totalCommentCount, setTotalCommentCount] = useState(0);
  const cardRef = useRef(null);
  const { Get, Post } = useApi();

  // Fetch reactions list to get reaction_id
  useEffect(() => {
    const fetchReactions = async () => {
      try {
        const response = await Get(apis.reactions);
        if (response && response.status && response.data && Array.isArray(response.data)) {
          setReactionsList(response.data);
        }
      } catch (error) {
        console.error("Error fetching reactions:", error);
      }
    };
    fetchReactions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch reaction aggregation data for the featured comparison
  const fetchReactionAggregation = async (comparisonId) => {
    if (!comparisonId) return;
    
    try {
      const response = await Get(`${apis.reaction_aggregation}?comparisonId=${comparisonId}`);
      if (response && response.status && response.data) {
        // API response is an array: [{_id, name, imoji, count}, ...]
        const reactionData = response.data;
        
        if (Array.isArray(reactionData)) {
          // Transform array to object: { reactionName: count, ... }
          const reactionsObj = {};
          reactionData.forEach((item) => {
            if (item.name && typeof item.count === 'number') {
              reactionsObj[item.name] = item.count;
            }
          });
          setGlobalReactions(reactionsObj);
        } else if (typeof reactionData === 'object' && !Array.isArray(reactionData)) {
          // Fallback: if response is already an object, use it directly
          setGlobalReactions(reactionData);
        }
      }
    } catch (error) {
      console.error("Error fetching reaction aggregation:", error);
    }
  };

  // Fetch total comment count for the featured comparison
  const fetchTotalComments = async (comparisonId) => {
    if (!comparisonId) return;
    
    try {
      const response = await Get(`${apis.total_comments}?comparisonId=${comparisonId}`);
      if (response && response.status && response.data !== undefined) {
        // Handle different response formats
        const count = typeof response.data === 'number' 
          ? response.data 
          : (response.data?.count || response.data?.totalComments || 0);
        setTotalCommentCount(count);
      }
    } catch (error) {
      console.error("Error fetching total comments:", error);
    }
  };

  // Fetch reaction aggregation and total comments when featuredData._id is available
  useEffect(() => {
    if (featuredData?._id && !isLoadingFeatured) {
      fetchReactionAggregation(featuredData._id);
      fetchTotalComments(featuredData._id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [featuredData?._id, isLoadingFeatured]);

  // Refresh comment count when comments change
  useEffect(() => {
    if (featuredData?._id) {
      fetchTotalComments(featuredData._id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comments]);

  // Handle reaction selection and call API
  const handleFeatureReaction = async (reactionType) => {
    if (!featuredData?._id) {
      console.error("Featured comparison ID is missing");
      return;
    }

    // Find the reaction object by name to get reaction_id
    const selectedReaction = reactionsList.find(
      (reaction) => reaction.name === reactionType
    );

    if (!selectedReaction?._id) {
      console.error("Reaction ID not found for type:", reactionType);
      return;
    }

    try {
      // Call the POST API with reaction_id and featured_com_id
      await Post(apis.feature_comparison_react, {
        reaction_id: selectedReaction._id,
        featured_com_id: featuredData._id
      });

      // Refresh reaction aggregation data after posting
      await fetchReactionAggregation(featuredData._id);
    } catch (error) {
      console.error("Error posting feature comparison reaction:", error);
    }
  };
  return (
    <section className="featured-comparison">
      <div className="featured-header featured-header-flex">
        <div className="featured-title">
          <TrendingUp className="featured-icon" />
          <h2 className="featured-heading">Featured Comparison</h2>
        </div>
        {!isLoadingFeatured && (
          <div className="featured-category-tag">
            NFL
          </div>
        )}
      </div>

      {isLoadingFeatured ? (
        <Loader message="Loading featured comparison..." />
      ) : (
        <div className="featured-card" ref={cardRef}>
          <div className="text-center">
            <div className="featured-question-button">{featuredData.title}</div>
            {featuredData.subtitle && (
              <div className="featured-question-subtitle">{featuredData.subtitle}</div>
            )}
          </div>

            <div className="player-cards-new-container">
            <div className="player-cards-new">
            {/* Dynamic Players */}
            {["playerA", "playerB", "playerC", "playerD"].map((playerKey, index) => {
              const player = featuredData[playerKey];
              if (!player?.name) return null;
              
              return (
                <div
                  key={playerKey}
                  className={`player-card-horizontal ${selectedPlayer === playerKey ? "selected" : ""} ${checkedCards.has(playerKey) ? "checked" : ""} ${isFeaturedHighestVote(featuredData, playerKey) ? "highest-vote" : ""}`}
                  onClick={() => handleVote(playerKey)}
                >
                  <div className="player-card-content">
                    <div className="player-image-container">
                      {player?.image ? (
                        <img
                          src={player.image.trim()}
                          alt={player.name}
                          className="player-img"
                        />
                      ) : (
                        <div className="player-initials">
                          {player?.shortCode || "?"}
                        </div>
                      )}
                    </div>
                    <div className="player-info">
                      <div className="player-name">{formatPlayerName(player?.name)}</div>
                      {shouldShowVoteDisplay(featuredData, playerKey) && (
                        <div className={`vote-display ${getFeaturedBarColorClass(featuredData, playerKey)}`}>
                          <span className="vote-percentage">
                            {featuredData?.votingPercent?.[playerKey] || 0}%
                          </span>
                          <div className="progress-bar-horizontal">
                            <div 
                              className="progress-fill"
                              style={{ 
                                '--progress-width': `${featuredData?.votingPercent?.[playerKey] || 0}%`
                              }}
                            ></div>
                          </div>
                        </div>
                      )}
                      {featuredData.votedFor === playerKey && <SquareCheckBig />}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
            </div>

          {/* Global Engagement Bar */}
          <div className="global-engagement-bar">
            <div className="engagement-left">
              <div className="engagement-item">
                <ReactionPicker
                  onReact={handleFeatureReaction}
                  renderTrigger={() => (
                    <ReactionSummary counts={globalReactions} showEmptyLabel={true} />
                  )}
                />
              </div>
            </div>
            <div className="engagement-right">
              <div className="engagement-item">
                <FaRegComment className="engagement-icon comment" size={20} />
                <span className="engagement-count">{totalCommentCount}</span>
              </div>
              <div className="engagement-item" onClick={() => setShowShareModal(true)}>
                <Share className="engagement-icon share" size={20} />
              </div>
            </div>
          </div>

          {/* Featured Comments - Only show if there are comments */}
          {(() => {
            const allComments = comments[featuredData._id] || [];
            if (allComments.length === 0) return null;
            
            return (
              <div className="comments-section">
                <div className="top-comment-section">
                  {/* <div className="top-comment-title">Top Comment</div> */}
                  <div className="comments-list">
                  {(() => {
                    const sortedComments = sortCommentsByReactions(allComments);
                    const isShowingAll = showAllComments[featuredData._id];
                    const commentsToShow = isShowingAll ? sortedComments : sortedComments.slice(0, 1);
                    
                    return commentsToShow.map((comment) => (
                      <CommentItem
                        key={comment.id}
                        comment={comment}
                        contextId={featuredData._id}
                        expandedReplies={expandedReplies}
                        toggleReplies={toggleReplies}
                        onStartReply={startReply}
                        onCancelReply={cancelReply}
                        onSubmitReply={handleReplySubmit}
                        onReact={handleCommentReaction}
                        onDelete={handleDeleteComment}
                        replyingTo={replyingTo}
                        replyText={replyText}
                        setReplyText={setReplyText}
                        user={user}
                      />
                    ));
                  })()}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Comment Input Section */}
          <div className="comment-input-section">
            <div className="comment-input-container bg-wth">
              <input
                type="text"
                className="comment-input"
                value={activeCommentId === featuredData._id ? newComment : ""}
                onChange={(e) => {
                  setActiveCommentId(featuredData._id);
                  setNewComment(e.target.value);
                }}
                onKeyPress={(e) => e.key === "Enter" && handleCommentSubmit(featuredData._id)}
                placeholder="Comment..."
              />
              <button className="send-button" onClick={() => handleCommentSubmit(featuredData._id)}>
                Send
              </button>
            </div>
          </div>
          
          {/* Show More Comments Button - Only show if there are comments */}
          {(() => {
            const allComments = comments[featuredData._id] || [];
            if (allComments.length === 0) return null;
            
            const isShowingAll = showAllComments[featuredData._id];
            const hasMoreComments = allComments.length > 1;
            
            if (hasMoreComments) {
              return (
                <div className="comments-control-buttons">
                  <button 
                    className="show-more-comments-btn"
                    onClick={() => toggleShowAllComments(featuredData._id)}
                  >
                    {isShowingAll ? 'Show Less' : `Show More Comments (${allComments.length - 1} more)`}
                  </button>
                </div>
              );
            }
            return null;
          })()}
        </div>
      )}
      
      {/* Share Card Modal */}
      <ShareCardModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        cardRef={cardRef}
        cardData={featuredData}
      />
    </section>
  );
};

export default FeatureCard;
