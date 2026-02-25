import React, { useState, useRef } from "react";
import { Share2, SquareCheckBig } from "lucide-react";
import Loader from "../../../components/Loader/Loader";
import ShareCardModal from "../../../components/ShareCardModal/ShareCardModal";
import { formatPlayerName } from "../../../lib/utils/nameFormatter";
import CommentItem from "../../../components/Comments/CommentItem";
import "../../../components/Comments/CommentSection.css";

const FeatureLists = ({
  featuredList,
  isLoadingList,
  expandedCards,
  listVotes,
  handleListVote,
  getListBarColor,
  getListBarColorClass,
  shouldShowVoteDisplay,
  toggleExpansion,
  comments,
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
  isListHighestVote,
  user,
  showAllComments,
  toggleShowAllComments,
  sortCommentsByReactions
}) => {
  const [showShareModal, setShowShareModal] = useState(false);
  const [selectedCardData, setSelectedCardData] = useState(null);
  const cardRefs = useRef({});

  const handleShareCard = (cardData) => {
    setSelectedCardData(cardData);
    setShowShareModal(true);
  };

  return (
    <>
      {isLoadingList ? (
        <Loader message="Loading comparison list..." />
      ) : (
        featuredList.map((item) => (
          <div key={item._id} className="featured-comparison">
            <div 
              className={`expandable-comparison-card ${expandedCards[item._id] ? "expanded" : ""}`}
              ref={(el) => (cardRefs.current[item._id] = el)}
            >
              <div className="text-center">
                <div className="featured-question-button">{item.title}</div>
              </div>

<div className="player-cards-new-container">
              {/* Players */}
              <div className="player-cards-new">
                {["playerA", "playerB", "playerC", "playerD"].map((playerKey, index) => {
                  const player = item[playerKey];
                  if (!player?.name) return null;
                  
                  return (
                    <div
                      key={playerKey}
                      className={`player-card-horizontal ${listVotes[item._id] === playerKey ? "selected" : ""} ${checkedCards.has(`${item._id}-${playerKey}`) ? "checked" : ""} ${isListHighestVote(item, playerKey) ? "highest-vote" : ""}`}
                      onClick={() => handleListVote(item._id, playerKey)}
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
                              {player?.name || "?"}
                            </div>
                          )}
                        </div>
                        <div className="player-info">
                          <div className="player-name">{formatPlayerName(player?.name) || "N/A"}</div>
                          {shouldShowVoteDisplay(item, playerKey) && (
                            <div className={`vote-display ${getListBarColorClass(item, playerKey)}`}>
                              <span className="vote-percentage">
                                {item?.votingPercent?.[playerKey] || 0}%
                              </span>
                              <div className="progress-bar-horizontal">
                                <div 
                                  className="progress-fill"
                                  style={{ 
                                    '--progress-width': `${item?.votingPercent?.[playerKey] || 0}%`
                                  }}
                                ></div>
                              </div>
                            </div>
                          )}
                          {item.votedFor === playerKey && <SquareCheckBig />}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              </div>

              {/* Comments Section - Always visible like FeatureCard */}
              {/* Featured Comments - Only show if there are comments */}
              {(() => {
                const allComments = comments[item._id] || [];
                if (allComments.length === 0) return null;
                
                return (
                  <div className="comments-section">
                    <div className="top-comment-section">
                      <div className="comments-list">
                      {(() => {
                        const sortedComments = sortCommentsByReactions(allComments);
                        const isShowingAll = showAllComments[item._id];
                        const commentsToShow = isShowingAll ? sortedComments : sortedComments.slice(0, 1);
                        
                        return commentsToShow.map((comment) => (
                          <CommentItem
                            key={comment.id}
                            comment={comment}
                            contextId={item._id}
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

              {/* Comment Input Section - Always visible like FeatureCard */}
              <div className="comment-input-section">
                <div className="comment-input-container bg-wth">
                  <input
                    type="text"
                    className="comment-input"
                    value={activeCommentId === item._id ? newComment : ""}
                    onChange={(e) => {
                      setActiveCommentId(item._id);
                      setNewComment(e.target.value);
                    }}
                    onKeyPress={(e) => e.key === "Enter" && handleCommentSubmit(item._id)}
                    placeholder="Comment..."
                  />
                  <button className="send-button" onClick={() => handleCommentSubmit(item._id)}>
                    Send
                  </button>
                </div>
              </div>
              
              {/* Show More Comments Button - Only show if there are comments */}
              {(() => {
                const allComments = comments[item._id] || [];
                if (allComments.length === 0) return null;
                
                const isShowingAll = showAllComments[item._id];
                const hasMoreComments = allComments.length > 1;
                
                if (hasMoreComments) {
                  return (
                    <div className="comments-control-buttons">
                      <button 
                        className="show-more-comments-btn"
                        onClick={() => toggleShowAllComments(item._id)}
                      >
                        {isShowingAll ? 'Show Less' : `Show More Comments (${allComments.length - 1} more)`}
                      </button>
                    </div>
                  );
                }
                return null;
              })()}
              
              {/* Share Button */}
              <button 
                className="share-button"
                onClick={() => handleShareCard(item)}
              >
                Share <Share2 size={16} />
              </button>
            </div>
          </div>
        ))
      )}
      
      {/* Share Card Modal */}
      <ShareCardModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        cardRef={selectedCardData ? { current: cardRefs.current[selectedCardData._id] } : null}
        cardData={selectedCardData}
      />
    </>
  );
};

export default FeatureLists;
