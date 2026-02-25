import React, { useState, useRef, useEffect } from "react";
import { FaTrash } from "react-icons/fa";
import { useApi } from "../../lib/hooks/useApi";
import { apis } from "../../lib/api/apis";
import ReactionSummary from "./ReactionSummary";

/*
  LinkedIn-style comment item. Keeps existing handlers intact.
  Props:
  - comment: { id, user, userId, avatar?, time, text, likes, dislikes, fire, trash, userReaction, replies? }
  - contextId: parent card/list id used by handlers
  - isReply: render as nested reply
  - expandedReplies: map of expanded reply ids
  - toggleReplies(id)
  - onStartReply(id)
  - onCancelReply()
  - onSubmitReply(contextId, commentId)
  - onReact(commentId, type, contextId)
  - onDelete(commentId, contextId) optional
  - user: current user (for delete visibility)
  - ReplyInput: optional reply input renderer when active
*/

const CommentItem = ({
  comment,
  contextId,
  isReply = false,
  expandedReplies = {},
  toggleReplies,
  onStartReply,
  onCancelReply,
  onSubmitReply,
  onReact,
  onDelete,
  replyingTo,
  replyText,
  setReplyText,
  user,
  ReplyInput // optional custom input for modal/card differences
}) => {
  const showRepliesToggle = !isReply && comment.replies && comment.replies.length > 0;
  const isActiveReply = !isReply && replyingTo === comment.id;
  const [showPicker, setShowPicker] = useState(false);
  const hoverTimer = useRef(null);
  const wrapperRef = useRef(null);
  const barRef = useRef(null);
  const [reactions, setReactions] = useState([]);
  const { Get } = useApi();

  const openPickerWithDelay = () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setShowPicker(true), 300);
  };
  const closePicker = () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    setShowPicker(false);
  };

  // Handle touch/click for mobile
  const handleTouchStart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    setShowPicker(true);
  };

  const handleClick = (e) => {
    // For mobile, only toggle if clicking the wrapper itself (not the button)
    if (window.innerWidth <= 575) {
      const target = e.target;
      // Only toggle if clicking the wrapper span, not the button
      if (target === wrapperRef.current || (target.nodeName === 'SPAN' && target.classList.contains('li-reaction-wrap'))) {
        setShowPicker(!showPicker);
      }
    }
  };

  // Fetch reactions from API
  useEffect(() => {
    const fetchReactions = async () => {
      try {
        const response = await Get(apis.reactions);
        console.log("Reactions API response:", response);
        if (response && response.status && response.data && Array.isArray(response.data)) {
          setReactions(response.data);
          console.log("Reactions set:", response.data);
        } else {
          console.warn("Unexpected reactions response format:", response);
        }
      } catch (error) {
        console.error("Error fetching reactions:", error);
      }
    };
    fetchReactions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Close popup when clicking outside on mobile
  useEffect(() => {
    if (!showPicker) return;
    
    const handleClickOutside = (e) => {
      if (window.innerWidth <= 575) {
        const target = e.target;
        if (wrapperRef.current && !wrapperRef.current.contains(target) && 
            barRef.current && !barRef.current.contains(target)) {
          closePicker();
        }
      }
    };

    // Use setTimeout to avoid immediate closure
    setTimeout(() => {
      document.addEventListener('click', handleClickOutside, true);
      document.addEventListener('touchstart', handleClickOutside, true);
    }, 100);
    
    return () => {
      document.removeEventListener('click', handleClickOutside, true);
      document.removeEventListener('touchstart', handleClickOutside, true);
    };
  }, [showPicker]);

  return (
    <div className={`li-comment ${isReply ? "li-reply" : ""}`}>
      <div className="li-avatar-col">
        <div className="li-avatar">
          {comment.avatar ? (
            <img src={comment.avatar} alt={comment.user} />
          ) : (
            (comment.user || "?").charAt(0).toUpperCase()
          )}
        </div>
      </div>
      <div className="li-content-col">
        <div className="li-header">
          <span className="li-name" aria-label="comment author">{comment.user}</span>
          <span className="li-dot">•</span>
          <span className="li-time" aria-label="comment time">{comment.time}</span>
          {onDelete && user && comment.userId === user.id && (
            <button className="li-action-right" title="Delete comment" onClick={() => onDelete(comment.id, contextId)} aria-label="Delete comment">
              <FaTrash size={12} />
            </button>
          )}
        </div>
        <div className="li-text">{comment.text}</div>
        <div className="li-actions" role="toolbar" aria-label="comment actions">
          <span
            ref={wrapperRef}
            className="li-reaction-wrap"
            onMouseEnter={openPickerWithDelay}
            onMouseLeave={closePicker}
            onFocus={openPickerWithDelay}
            onBlur={closePicker}
            onTouchStart={handleTouchStart}
            onClick={handleClick}
          >
            <button 
              className={`li-act li-like ${comment.userReaction === 'like' ? 'active' : ''}`} 
              onClick={(e) => {
                if (window.innerWidth > 575) {
                  // Desktop: directly like (popup closes on mouse leave)
                  onReact(comment.id, 'like', contextId);
                  closePicker();
                } else {
                  // Mobile: show popup on first click, like on second click if popup is open
                  e.preventDefault();
                  e.stopPropagation();
                  if (showPicker) {
                    // If popup is open, select like and close
                    onReact(comment.id, 'like', contextId);
                    closePicker();
                  } else {
                    // If popup is closed, show it
                    setShowPicker(true);
                  }
                }
              }}
              aria-label="Like comment"
            >
              Like
            </button>
            {showPicker && reactions.length > 0 && (
              <div ref={barRef} className="li-reaction-bar" role="menu" aria-label="Choose reaction">
                {reactions.map((reaction) => (
                  <button
                    key={reaction._id}
                    className={reaction.class_name}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onReact(comment.id, reaction.name, contextId);
                      closePicker();
                    }}
                    aria-label={reaction.name.charAt(0).toUpperCase() + reaction.name.slice(1)}
                  >
                    {reaction.imoji || reaction.emoji}
                  </button>
                ))}
              </div>
            )}
          </span>
          {!isReply && <span className="li-sep">•</span>}
          {!isReply && (
            <button className="li-act li-reply" onClick={() => (isActiveReply ? onCancelReply() : onStartReply(comment.id))} aria-label="Reply to comment">Reply</button>
          )}
          {/* Keep Dislike functionality available if needed */}
          <button className={`li-act li-dislike ${comment.userReaction === 'dislike' ? 'active' : ''}`} onClick={() => onReact(comment.id, 'dislike', contextId)} aria-label="Dislike comment">Dislike</button>
          {/* Display reactions using ReactionSummary component if reactionCounts is available, otherwise fallback to individual chips */}
          {comment.reactionCounts ? (
            <ReactionSummary counts={comment.reactionCounts} />
          ) : (comment.likes > 0 || comment.dislikes > 0 || comment.fire > 0 || comment.trash > 0 ? (
            <span className="li-metrics" aria-hidden>
              {comment.fire > 0 && <span className="li-chip">🔥 {comment.fire}</span>}
              {comment.likes > 0 && <span className="li-chip">👍 {comment.likes}</span>}
              {comment.dislikes > 0 && <span className="li-chip">👎 {comment.dislikes}</span>}
              {comment.trash > 0 && <span className="li-chip">🗑 {comment.trash}</span>}
            </span>
          ) : null)}
        </div>

        {isActiveReply && !isReply && (
          ReplyInput ? (
            <ReplyInput parentId={comment.id} />
          ) : (
            <div className="li-reply-composer">
              <div className="li-avatar small">
                {comment.avatar ? (
                  <img src={comment.avatar} alt={comment.user} />
                ) : (
                  (comment.user || "?").charAt(0).toUpperCase()
                )}
              </div>
              <div className="li-reply-bubble">
                <div className="li-reply-header">{comment.user}</div>
                <textarea
                  className="li-reply-textarea"
                  placeholder="Write a reply..."
                  rows={1}
                  value={replyText}
                  onChange={(e) => setReplyText && setReplyText(e.target.value)}
                />
                <div className="li-reply-footer">
                  <div className="li-reply-cta">
                    <button className="li-send" onClick={() => onSubmitReply(contextId, comment.id)}>Reply</button>
                  </div>
                </div>
              </div>
            </div>
          )
        )}

        {!isReply && showRepliesToggle && (
          <button className="li-toggle-replies" onClick={() => toggleReplies && toggleReplies(comment.id)}>
            {expandedReplies[comment.id] ? `Hide ${comment.replies.length} replies` : `View ${comment.replies.length} replies`}
          </button>
        )}

        {isReply ? null : expandedReplies[comment.id] && comment.replies && comment.replies.length > 0 ? (
          <div className="li-replies">
            {comment.replies.map((r) => (
              <CommentItem
                key={r.id}
                comment={r}
                contextId={contextId}
                isReply={true}
                onReact={onReact}
                onStartReply={onStartReply}
                onCancelReply={onCancelReply}
                onSubmitReply={onSubmitReply}
                replyingTo={replyingTo}
                replyText={replyText}
                setReplyText={setReplyText}
                onDelete={onDelete}
                user={user}
              />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default CommentItem;


