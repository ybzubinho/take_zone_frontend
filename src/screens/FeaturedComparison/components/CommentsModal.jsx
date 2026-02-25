import React from "react";
import { X } from "lucide-react";
import { TbArrowBigUp, TbArrowBigDown } from "react-icons/tb";
import { FaRegComment, FaFire, FaTrash } from "react-icons/fa";
import CommentItem from "../../../components/Comments/CommentItem";
import "../../../components/Comments/CommentSection.css";

const CommentsModal = ({
  showCommentsModal,
  setShowCommentsModal,
  featuredData,
  comments,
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
  handleCommentReaction
}) => {
  if (!showCommentsModal) return null;

  return (
    <div className="comments-modal-overlay" onClick={() => setShowCommentsModal(false)}>
      <div className="comments-modal" onClick={(e) => e.stopPropagation()}>
        <div className="comments-modal-header">
          <h3>All Comments ({(comments[featuredData._id] || []).length})</h3>
          <button 
            className="comments-modal-close"
            onClick={() => setShowCommentsModal(false)}
          >
            <X size={20} />
          </button>
        </div>
        <div className="comments-modal-content">
          {(comments[featuredData._id] || []).map((comment) => (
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
              replyingTo={replyingTo}
              replyText={replyText}
              setReplyText={setReplyText}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default CommentsModal;

