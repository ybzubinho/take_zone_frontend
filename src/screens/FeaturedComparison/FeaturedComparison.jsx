import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { IoChevronDown } from "react-icons/io5";
import { apis } from "../../lib/api/apis";
import { useApi } from "../../lib/hooks/useApi";
import { useAuth } from "../../lib/contexts/AuthContext";
import FeatureCard from "./components/FeatureCard";
import FeatureLists from "./components/FeatureLists";
import CommentsModal from "./components/CommentsModal";
import "./FeaturedComparison.css";

const FeaturedComparison = () => {
  const navigate = useNavigate();
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [hasVoted, setHasVoted] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [commentUsername, setCommentUsername] = useState("");
  const [comments, setComments] = useState({});
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [replyUsername, setReplyUsername] = useState(""); 
  const [featuredData, setFeaturedData] = useState({});
  const [featuredList, setFeaturedList] = useState([]);
  const [expandedCards, setExpandedCards] = useState({});
  const [listVotes, setListVotes] = useState({});
  const [activeCommentId, setActiveCommentId] = useState(null);
  const [showCommentsModal, setShowCommentsModal] = useState(false);
  const [expandedReplies, setExpandedReplies] = useState({});
  const [isLoadingFeatured, setIsLoadingFeatured] = useState(true);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [checkedCards, setCheckedCards] = useState(new Set());
  const [showAllComments, setShowAllComments] = useState({});
  // Dynamic scroll height calculation to ensure bottom remains visible
  const centerRef = useRef(null);
  const [scrollHeight, setScrollHeight] = useState(null);
  const [isMobile, setIsMobile] = useState(false);

  const { Get, Post, Delete } = useApi();
  const { user, isAuthenticated } = useAuth();
  const { featured_comparison, featured_comparison_list, create_comment, get_comment, vote, react, comment_delete, comment_react, comment_reaction_aggregation, reactions } = apis;
  const [reactionsList, setReactionsList] = useState([]);

  useEffect(() => {
    GetFeature();
    GetFeatureList();
    fetchReactions();
  }, []);

  // Fetch reactions list to get reaction_id
  const fetchReactions = async () => {
    try {
      const response = await Get(reactions);
      if (response && response.status && response.data && Array.isArray(response.data)) {
        setReactionsList(response.data);
      }
    } catch (error) {
      console.error("Error fetching reactions:", error);
    }
  };

  // Lock page scroll on desktop so only center content scrolls
  // On mobile, allow normal scrolling for navbar sticky behavior
  useEffect(() => {
    const applyScrollLock = () => {
      const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 901;
      if (isDesktop) {
        const prevBodyOverflow = document.body.style.overflow;
        const prevHtmlOverflow = document.documentElement.style.overflow;
        document.body.setAttribute('data-prev-overflow-fc', prevBodyOverflow || '');
        document.documentElement.setAttribute('data-prev-overflow-fc', prevHtmlOverflow || '');
        document.body.style.overflow = 'hidden';
        document.documentElement.style.overflow = 'hidden';
      } else {
        // On mobile, restore any previous overflow settings but don't interfere with navbar
        const prevBodyOverflow = document.body.getAttribute('data-prev-overflow-fc') || '';
        const prevHtmlOverflow = document.documentElement.getAttribute('data-prev-overflow-fc') || '';
        document.body.style.overflow = prevBodyOverflow;
        document.documentElement.style.overflow = prevHtmlOverflow;
      }
    };

    applyScrollLock();
    const onResize = () => applyScrollLock();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      // Only restore overflow on desktop, leave mobile alone for navbar
      const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 901;
      if (isDesktop) {
        const prevBodyOverflow = document.body.getAttribute('data-prev-overflow-fc') || '';
        const prevHtmlOverflow = document.documentElement.getAttribute('data-prev-overflow-fc') || '';
        document.body.style.overflow = prevBodyOverflow;
        document.documentElement.style.overflow = prevHtmlOverflow;
      }
    };
  }, []);

  // Compute available height for the scroll area so bottom isn't cut off
  useEffect(() => {
    const computeHeight = () => {
      if (!centerRef.current) return;
      
      const mobileCheck = window.innerWidth < 901;
      setIsMobile(mobileCheck);
      
      // On mobile, completely disable height calculation to prevent scroll issues
      if (mobileCheck) {
        setScrollHeight(null);
        return;
      }
      
      // Only for desktop: calculate fixed height
      const rect = centerRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
      const paddingAllowance = 12;
      const available = Math.max(200, viewportHeight - rect.top - paddingAllowance);
      setScrollHeight(available);
    };
    
    // Debounce the resize event to prevent excessive calculations
    let resizeTimeout;
    const debouncedComputeHeight = () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(computeHeight, 100);
    };
    
    computeHeight();
    window.addEventListener('resize', debouncedComputeHeight);
    
    return () => {
      window.removeEventListener('resize', debouncedComputeHeight);
      clearTimeout(resizeTimeout);
    };
  }, []);

  useEffect(() => {
    if (featuredData && featuredData._id) {
      GetComments(featuredData._id);
    }
  }, [featuredData]);

  // Fetch comment reaction aggregation for a specific commentId
  const fetchCommentReactionAggregation = async (commentId) => {
    if (!commentId) return null;
    
    try {
      const response = await Get(`${comment_reaction_aggregation}?commentId=${commentId}`);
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
          return reactionsObj;
        } else if (typeof reactionData === 'object' && !Array.isArray(reactionData)) {
          // Fallback: if response is already an object, use it directly
          return reactionData;
        }
      }
    } catch (error) {
      console.error("Error fetching comment reaction aggregation:", error);
    }
    return null;
  };

  // Fetch comments for a specific comparisonId
  const GetComments = async (comparisonId) => {
    if (!comparisonId) return;
    try {
      const data = await Get(`${get_comment}?comparisonId=${comparisonId}`);
     
      
      if (data?.data && Array.isArray(data.data)) {
        // Separate parent comments and replies
        const parentComments = data.data.filter(item => !item.parentId);
        const replies = data.data.filter(item => item.parentId);
        
        
        // Structure comments with nested replies
        const structuredComments = await Promise.all(parentComments.map(async (item) => {
          // Fetch reaction aggregation for each comment
          const reactionAggregation = await fetchCommentReactionAggregation(item._id);
          
          // Store the full reaction aggregation object for ReactionSummary component
          // Also keep individual counts for backward compatibility
          const reactionCounts = reactionAggregation || {
            like: item.likes || 0,
            dislike: item.dislikes || 0,
            fire: item.fire || 0,
            trash: item.trash || 0,
            celebrate: 0,
            insightful: 0,
            love: 0,
            support: 0,
            funny: 0
          };
          
          return {
            id: item._id,
            user: item.userId.name || "Anonymous",
            userId: item.userId._id || item.userId,
            text: item.text,
            time: new Date(item.createdAt).toLocaleString('en-US', { 
              hour: '2-digit', 
              minute: '2-digit',
              hour12: true 
            }),
            likes: reactionCounts.like || item.likes || 0,
            dislikes: reactionCounts.dislike || item.dislikes || 0,
            fire: reactionCounts.fire || item.fire || 0,
            trash: reactionCounts.trash || item.trash || 0,
            reactionCounts, // Store full reaction aggregation for ReactionSummary
            userReaction: item.userReaction || null,
            replies: await Promise.all(replies
              .filter(reply => {
                // Handle parentId as object or string
                const parentIdValue = typeof reply.parentId === 'object' ? reply.parentId._id : reply.parentId;
                return parentIdValue === item._id;
              })
              .map(async (reply) => {
                // Fetch reaction aggregation for each reply
                const replyReactionAggregation = await fetchCommentReactionAggregation(reply._id);
                
                // Store the full reaction aggregation object for ReactionSummary component
                const replyReactionCounts = replyReactionAggregation || {
                  like: reply.likes || 0,
                  dislike: reply.dislikes || 0,
                  fire: reply.fire || 0,
                  trash: reply.trash || 0,
                  celebrate: 0,
                  insightful: 0,
                  love: 0,
                  support: 0,
                  funny: 0
                };
                
                return {
                  id: reply._id,
                  user: reply.userId.name || "Anonymous",
                  userId: reply.userId._id || reply.userId,
                  text: reply.text,
                  time: new Date(reply.createdAt).toLocaleString('en-US', { 
                    hour: '2-digit', 
                    minute: '2-digit',
                    hour12: true 
                  }),
                  likes: replyReactionCounts.like || reply.likes || 0,
                  dislikes: replyReactionCounts.dislike || reply.dislikes || 0,
                  fire: replyReactionCounts.fire || reply.fire || 0,
                  trash: replyReactionCounts.trash || reply.trash || 0,
                  reactionCounts: replyReactionCounts, // Store full reaction aggregation for ReactionSummary
                  userReaction: reply.userReaction || null
                };
              }))
          };
        }));
        
        setComments((prev) => ({
          ...prev,
          [comparisonId]: structuredComments,
        }));

        // Subcomments are hidden by default and will be shown when user clicks "View X replies"
      }
    } catch (error) {
      console.error("Error fetching comments:", error);
    }
  };

  // Handle comment reaction (like/dislike)
  const handleCommentReaction = async (commentId, reaction) => {
    if (!isAuthenticated) {
      window.showToast("Please sign in to react to comments!", "error", 3000);
      return;
    }
    
    // Find the reaction object by name to get reaction_id
    const selectedReaction = reactionsList.find(
      (r) => r.name === reaction
    );

    if (!selectedReaction?._id) {
      console.error("Reaction ID not found for type:", reaction);
      window.showToast("Error: Reaction not found", "error", 3000);
      return;
    }
    
    try {
      // Call the new POST API with reaction_id and comment_id
      await Post(comment_react, {
        reaction_id: selectedReaction._id,
        comment_id: commentId
      });

      // Check if user is still authenticated after API call (in case token expired)
      // Check both state and localStorage to ensure accuracy
      const token = localStorage.getItem('token');
      if (!isAuthenticated || !token) {
        return; // Don't show success toast or update state if user was signed out
      }

      // Fetch updated reaction aggregation after posting
      const reactionAggregation = await fetchCommentReactionAggregation(commentId);
      
      // Update the comment's reaction locally
      setComments(prevComments => {
        const updatedComments = { ...prevComments };
        
        // Find and update the comment across all comparison IDs
        Object.keys(updatedComments).forEach(comparisonId => {
          updatedComments[comparisonId] = updatedComments[comparisonId].map(comment => {
            // Check if this is the main comment
            if (comment.id === commentId) {
              const updatedComment = { ...comment };
              
              // Update reaction counts from API response if available
              if (reactionAggregation) {
                updatedComment.reactionCounts = reactionAggregation;
                updatedComment.likes = reactionAggregation.like || 0;
                updatedComment.dislikes = reactionAggregation.dislike || 0;
                updatedComment.fire = reactionAggregation.fire || 0;
                updatedComment.trash = reactionAggregation.trash || 0;
                // Update userReaction based on the reaction type
                if (reaction !== comment.userReaction) {
                  updatedComment.userReaction = reaction;
                } else {
                  // User clicked same reaction, so remove it
                  updatedComment.userReaction = null;
                }
              } else {
                // Fallback to local update if API response is not available
                // Remove previous reaction counts
                if (comment.userReaction === 'like') {
                  updatedComment.likes = Math.max(0, updatedComment.likes - 1);
                } else if (comment.userReaction === 'dislike') {
                  updatedComment.dislikes = Math.max(0, updatedComment.dislikes - 1);
                } else if (comment.userReaction === 'fire') {
                  updatedComment.fire = Math.max(0, updatedComment.fire - 1);
                } else if (comment.userReaction === 'trash') {
                  updatedComment.trash = Math.max(0, updatedComment.trash - 1);
                }
                
                // Add new reaction if different from current
                if (reaction !== comment.userReaction) {
                  if (reaction === 'like') {
                    updatedComment.likes += 1;
                  } else if (reaction === 'dislike') {
                    updatedComment.dislikes += 1;
                  } else if (reaction === 'fire') {
                    updatedComment.fire = (updatedComment.fire || 0) + 1;
                  } else if (reaction === 'trash') {
                    updatedComment.trash = (updatedComment.trash || 0) + 1;
                  }
                  updatedComment.userReaction = reaction;
                } else {
                  // User clicked same reaction, so remove it
                  updatedComment.userReaction = null;
                }
                
                // Update reactionCounts object for ReactionSummary component
                updatedComment.reactionCounts = {
                  ...(comment.reactionCounts || {}),
                  like: updatedComment.likes || 0,
                  dislike: updatedComment.dislikes || 0,
                  fire: updatedComment.fire || 0,
                  trash: updatedComment.trash || 0
                };
              }
              
              return updatedComment;
            }
            
            // Check if this is a reply within the comment
            if (comment.replies && comment.replies.length > 0) {
              const updatedComment = { ...comment };
              updatedComment.replies = comment.replies.map(reply => {
                if (reply.id === commentId) {
                  const updatedReply = { ...reply };
                  
                  // Use the same reaction aggregation for replies (since we already fetched it)
                  if (reactionAggregation) {
                    updatedReply.reactionCounts = reactionAggregation;
                    updatedReply.likes = reactionAggregation.like || 0;
                    updatedReply.dislikes = reactionAggregation.dislike || 0;
                    updatedReply.fire = reactionAggregation.fire || 0;
                    updatedReply.trash = reactionAggregation.trash || 0;
                    // Update userReaction based on the reaction type
                    if (reaction !== reply.userReaction) {
                      updatedReply.userReaction = reaction;
                    } else {
                      // User clicked same reaction, so remove it
                      updatedReply.userReaction = null;
                    }
                  } else {
                    // Fallback to local update if API response is not available
                    // Remove previous reaction counts
                    if (reply.userReaction === 'like') {
                      updatedReply.likes = Math.max(0, updatedReply.likes - 1);
                    } else if (reply.userReaction === 'dislike') {
                      updatedReply.dislikes = Math.max(0, updatedReply.dislikes - 1);
                    } else if (reply.userReaction === 'fire') {
                      updatedReply.fire = Math.max(0, updatedReply.fire - 1);
                    } else if (reply.userReaction === 'trash') {
                      updatedReply.trash = Math.max(0, updatedReply.trash - 1);
                    }
                    
                    // Add new reaction if different from current
                    if (reaction !== reply.userReaction) {
                      if (reaction === 'like') {
                        updatedReply.likes += 1;
                      } else if (reaction === 'dislike') {
                        updatedReply.dislikes += 1;
                      } else if (reaction === 'fire') {
                        updatedReply.fire = (updatedReply.fire || 0) + 1;
                      } else if (reaction === 'trash') {
                        updatedReply.trash = (updatedReply.trash || 0) + 1;
                      }
                      updatedReply.userReaction = reaction;
                    } else {
                      // User clicked same reaction, so remove it
                      updatedReply.userReaction = null;
                    }
                    
                    // Update reactionCounts object for ReactionSummary component
                    updatedReply.reactionCounts = {
                      ...(reply.reactionCounts || {}),
                      like: updatedReply.likes || 0,
                      dislike: updatedReply.dislikes || 0,
                      fire: updatedReply.fire || 0,
                      trash: updatedReply.trash || 0
                    };
                  }
                  
                  return updatedReply;
                }
                return reply;
              });
              return updatedComment;
            }
            
            return comment;
          });
        });
        
        return updatedComments;
      });

      // Double-check authentication before showing success toast
      const currentToken = localStorage.getItem('token');
      if (currentToken) {
        window.showToast("Reaction updated successfully!", "success", 3000);
      }
    } catch (error) {
      // Only show error toast if user is still authenticated
      const token = localStorage.getItem('token');
      if (isAuthenticated && token) {
        window.showToast("Failed to update reaction", "error", 3000);
      }
    }
  };

  // Delete a comment or reply
  const handleDeleteComment = async (commentId, comparisonId) => {
    if (!isAuthenticated) {
      window.showToast("Please sign in to delete comments!", "error", 3000);
      return;
    }

    try {
      // Use HTTP DELETE with query param, matching backend contract
      const response = await Delete(`${comment_delete}?commentId=${encodeURIComponent(commentId)}`);

      const token = localStorage.getItem('token');
      if (!isAuthenticated || !token) {
        return;
      }

      await GetComments(comparisonId);

      const currentToken = localStorage.getItem('token');
      if (currentToken) {
        const successMsg = response?.data?.message || response?.message || "Comment deleted successfully!";
        window.showToast(successMsg, "success", 3000);
      }
    } catch (error) {
      const token = localStorage.getItem('token');
      if (isAuthenticated && token) {
        const errorMsg = error?.response?.data?.message || error?.message || "Failed to delete comment";
        window.showToast(errorMsg, "error", 3000);
      }
    }
  };

const GetFeature = async () => {
  try {
    setIsLoadingFeatured(true);
    const userId = isAuthenticated ? user.id : null;
    let data = await Get(`${featured_comparison}${userId ? `?userId=${userId}` : ''}`);
    if (data?.data) {
      setFeaturedData({
        ...data.data,              
        votingPercent: data.votingPercent, 
        isVoted: data.isVoted,
        votedFor: data.votedFor
      });
      // Set the selected player based on votedFor from API response
      if (data.votedFor) {
        setSelectedPlayer(data.votedFor);
        setHasVoted(true);
        // Add the voted card to checkedCards to show progress bars
        setCheckedCards(prev => new Set([...prev, data.votedFor]));
      }
    }
  } catch (error) {
    console.error("Error fetching feature:", error);
  } finally {
    setIsLoadingFeatured(false);
  }
};

const GetFeatureList = async () => {
  try {
    setIsLoadingList(true);
    const userId = isAuthenticated ? user.id : null;
    let data = await Get(`${featured_comparison_list}${userId ? `?userId=${userId}` : ''}`);
    if (data?.data?.length > 0) {
      setFeaturedList(data.data);
      // Set the list votes based on votedFor from API response
      const initialListVotes = {};
      const initialCheckedCards = new Set();
      data.data.forEach(item => {
        if (item.votedFor) {
          initialListVotes[item._id] = item.votedFor;
          const cardKey = `${item._id}-${item.votedFor}`;
          initialCheckedCards.add(cardKey);
        }
      });
      setListVotes(initialListVotes);
      setCheckedCards(prev => new Set([...prev, ...initialCheckedCards]));
    }
  } catch (error) {
    console.error("Error fetching feature list:", error);
  } finally {
    setIsLoadingList(false);
  }
};

// Refresh featured data without loading state (for after voting)
const refreshFeaturedData = async () => {
  try {
    const userId = isAuthenticated ? user.id : null;
    let data = await Get(`${featured_comparison}${userId ? `?userId=${userId}` : ''}`);
    if (data?.data) {
      setFeaturedData({
        ...data.data,              
        votingPercent: data.votingPercent, 
        isVoted: data.isVoted,
        votedFor: data.votedFor
      });
      // Set the selected player based on votedFor from API response
      if (data.votedFor) {
        setSelectedPlayer(data.votedFor);
        setHasVoted(true);
        setCheckedCards(prev => new Set([...prev, data.votedFor]));
      }
    }
  } catch (error) {
    console.error("Error refreshing featured data:", error);
  }
};

// Refresh feature list without loading state (for after voting)
const refreshFeatureList = async () => {
  try {
    const userId = isAuthenticated ? user.id : null;
    let data = await Get(`${featured_comparison_list}${userId ? `?userId=${userId}` : ''}`);
    if (data?.data?.length > 0) {
      setFeaturedList(data.data);
      // Set the list votes based on votedFor from API response
      const initialListVotes = {};
      const initialCheckedCards = new Set();
      data.data.forEach(item => {
        if (item.votedFor) {
          initialListVotes[item._id] = item.votedFor;
          // Ensure the voted card remains in checkedCards to show progress bars
          const cardKey = `${item._id}-${item.votedFor}`;
          initialCheckedCards.add(cardKey);
        }
      });
      setListVotes(initialListVotes);
      setCheckedCards(prev => new Set([...prev, ...initialCheckedCards]));
    }
  } catch (error) {
    console.error("Error refreshing feature list:", error);
  }
};

  // Create comment for specific comparisonId
  const CreateComment = async (comparisonId) => {
    if (!newComment.trim() || !comparisonId) return;
    
    if (!isAuthenticated) {
      console.warn("User must be authenticated to create comments");
      return;
    }

    try {
      const response = await Post(`${create_comment}`, {
        comparisonId,
        comment: newComment.trim()
      });

      // Check if user is still authenticated after API call (in case token expired)
      // Check both state and localStorage to ensure accuracy
      const token = localStorage.getItem('token');
      if (!isAuthenticated || !token) {
        return; // Don't show success toast or update state if user was signed out
      }

      if (response?.data) {
        // Double-check authentication before showing success toast
        const currentToken = localStorage.getItem('token');
        if (currentToken) {
          window.showToast("Comment added successfully!", "success", 3000);
        }
        await GetComments(comparisonId);
        setNewComment("");
        setCommentUsername("");
        setActiveCommentId(null);
      }
    } catch (error) {
      console.error("Error creating comment:", error);
    }
  };

  const handleCommentSubmit = (comparisonId) => {
    // Check authentication first
    if (!isAuthenticated) {
      window.showToast("Please sign in to comment!", "error", 3000);
      return;
    }
    CreateComment(comparisonId);
  };

  // Create reply for a specific comment
  const CreateReply = async (comparisonId, parentCommentId) => {
    if (!replyText.trim() || !comparisonId || !parentCommentId) return;
    
    if (!isAuthenticated) {
      console.warn("User must be authenticated to create replies");
      return;
    }

    try {
      const response = await Post(`${create_comment}`, {
        comparisonId,
        comment: replyText.trim(),
        parentId: parentCommentId
      });

      // Check if user is still authenticated after API call (in case token expired)
      // Check both state and localStorage to ensure accuracy
      const token = localStorage.getItem('token');
      if (!isAuthenticated || !token) {
        return; // Don't show success toast or update state if user was signed out
      }

      if (response?.data) {
        // Double-check authentication before showing success toast
        const currentToken = localStorage.getItem('token');
        if (currentToken) {
          window.showToast("Reply added successfully!", "success", 3000);
        }
        await GetComments(comparisonId);
        setReplyText("");
        setReplyUsername("");
        setReplyingTo(null);
      }
    } catch (error) {
      // Only show error toast if user is still authenticated
      const token = localStorage.getItem('token');
      if (isAuthenticated && token) {
        window.showToast("Failed to add reply", "error", 3000);
      }
    }
  };

  const handleReplySubmit = (comparisonId, parentCommentId) => {
    // Check authentication first
    if (!isAuthenticated) {
      window.showToast("Please sign in to reply!", "error", 3000);
      return;
    }
    CreateReply(comparisonId, parentCommentId);
  };

  const startReply = (commentId) => {
    // Check authentication first
    if (!isAuthenticated) {
      window.showToast("Please sign in to reply!", "error", 3000);
      return;
    }
    setReplyingTo(commentId);
    setReplyText("");
    setReplyUsername("");
  };

  const cancelReply = () => {
    setReplyingTo(null);
    setReplyText("");
    setReplyUsername("");
  };

  const toggleReplies = (commentId) => {
    setExpandedReplies(prev => ({
      ...prev,
      [commentId]: !prev[commentId]
    }));
  };

  // Sort comments by total reactions (likes + fire + trash - dislikes)
  const sortCommentsByReactions = (comments) => {
    return [...comments].sort((a, b) => {
      const aTotal = (a.likes || 0) + (a.fire || 0) + (a.trash || 0) - (a.dislikes || 0);
      const bTotal = (b.likes || 0) + (b.fire || 0) + (b.trash || 0) - (b.dislikes || 0);
      return bTotal - aTotal;
    });
  };

  // Toggle show all comments for a specific comparison
  const toggleShowAllComments = (comparisonId) => {
    setShowAllComments(prev => ({
      ...prev,
      [comparisonId]: !prev[comparisonId]
    }));
  };

  const voteForPlayer = async (comparisonId, votedFor) => {
    if (!isAuthenticated) {
      console.warn("User must be authenticated to vote");
      return;
    }
    
    try {
      await Post(vote, {
        comparisonId,
        votedFor
      });
    } catch (error) {
      console.error("Error voting:", error);
    }
  };

const handleVote = async (playerKey) => {
  if (!featuredData || !featuredData._id) return;
  
  // Check authentication first
  if (!isAuthenticated) {
    window.showToast("Please sign in to vote!", "error", 3000);
    return;
  }
  
  if (selectedPlayer === playerKey) {
    window.showToast("You have already voted for this player.", "warning", 3000);
    return;
  }

  try {
    await voteForPlayer(featuredData._id, playerKey);

    // Check if user is still authenticated after API call (in case token expired)
    // Check both state and localStorage to ensure accuracy
    const token = localStorage.getItem('token');
    if (!isAuthenticated || !token) {
      return; // Don't show success toast or update state if user was signed out
    }

    // Update local state to show vote icon immediately
    setSelectedPlayer(playerKey);
    setHasVoted(true);
    
    // Add the card to checked set (permanently)
    setCheckedCards(prev => new Set([...prev, playerKey]));
    
    // Update featuredData to show the vote icon
    setFeaturedData(prev => ({
      ...prev,
      votedFor: playerKey
    }));

    // Refresh featured data to get updated voting percentages
    await refreshFeaturedData();

    // Double-check authentication before showing success toast
    const currentToken = localStorage.getItem('token');
    if (currentToken) {
      window.showToast("Your vote has been submitted successfully!", "success", 3000);
    }
  } catch (error) {
    // Only show error toast if user is still authenticated
    const token = localStorage.getItem('token');
    if (isAuthenticated && token) {
      window.showToast("Failed to submit vote", "error", 3000);
    }
  }
};

const handleListVote = async (comparisonId, playerKey) => {
  // Check authentication first
  if (!isAuthenticated) {
    window.showToast("Please sign in to vote!", "error", 3000);
    return;
  }
  
  if (listVotes[comparisonId] === playerKey) {
    window.showToast("You have already voted for this player.", "warning", 3000);
    return;
  }

  try {
    await voteForPlayer(comparisonId, playerKey);

    // Check if user is still authenticated after API call (in case token expired)
    // Check both state and localStorage to ensure accuracy
    const token = localStorage.getItem('token');
    if (!isAuthenticated || !token) {
      return; // Don't show success toast or update state if user was signed out
    }

    // Update local state to show vote icon immediately
    setListVotes(prev => ({
      ...prev,
      [comparisonId]: playerKey
    }));

    // Add the card to checked set (permanently) - using combination of comparisonId and playerKey
    const cardKey = `${comparisonId}-${playerKey}`;
    setCheckedCards(prev => new Set([...prev, cardKey]));

    // Update featuredList to show the vote icon
    setFeaturedList(prev => prev.map(item => 
      item._id === comparisonId 
        ? { ...item, votedFor: playerKey }
        : item
    ));

    // Refresh featured list to get updated voting percentages
    await refreshFeatureList();

    // Double-check authentication before showing success toast
    const currentToken = localStorage.getItem('token');
    if (currentToken) {
      window.showToast("Your vote has been submitted successfully!", "success", 3000);
    }
  } catch (error) {
    // Only show error toast if user is still authenticated
    const token = localStorage.getItem('token');
    if (isAuthenticated && token) {
      window.showToast("Failed to submit vote", "error", 3000);
    }
  }
};

  const toggleExpansion = (cardId) => {
    setExpandedCards((prev) => ({
      ...prev,
      [cardId]: !prev[cardId],
    }));

    if (!expandedCards[cardId]) {
      GetComments(cardId);
    }
  };

  // Determine bar color for featured card
  const getFeaturedBarColor = (playerKey) => {
    const percentages = [
      featuredData?.votingPercent?.playerA || 0,
      featuredData?.votingPercent?.playerB || 0,
      featuredData?.votingPercent?.playerC || 0,
      featuredData?.votingPercent?.playerD || 0
    ].filter(p => p > 0); 

    const maxPercent = Math.max(...percentages);
    const playerPercent = featuredData?.votingPercent?.[playerKey] || 0;

    const getPlayerCardColor = (playerPercent, maxPercent) => {
      if (playerPercent === maxPercent && percentages.filter(p => p === maxPercent).length > 1) {
        return '#22c55e'; // Equal votes (tie for highest) - green
      }
      return playerPercent === maxPercent ? '#22c55e' : '#f97316'; // Green for highest, orange for others
    };

    return getPlayerCardColor(playerPercent, maxPercent);
  };

  // Determine bar color class for featured card
  const getFeaturedBarColorClass = (featuredData, playerKey) => {
    const percentages = [
      featuredData?.votingPercent?.playerA || 0,
      featuredData?.votingPercent?.playerB || 0,
      featuredData?.votingPercent?.playerC || 0,
      featuredData?.votingPercent?.playerD || 0
    ].filter(p => p > 0); 

    const maxPercent = Math.max(...percentages);
    const playerPercent = featuredData?.votingPercent?.[playerKey] || 0;

    if (playerPercent === maxPercent && percentages.filter(p => p === maxPercent).length > 1) {
      return 'progress-fill-tie'; // Equal votes (tie for highest)
    }
    return playerPercent === maxPercent ? 'progress-fill-winner' : 'progress-fill-loser'; // Winner or loser
  };

  // Determine bar color for list card
  const getListBarColor = (item, playerKey) => {
    const percentages = [
      item?.votingPercent?.playerA || 0,
      item?.votingPercent?.playerB || 0,
      item?.votingPercent?.playerC || 0,
      item?.votingPercent?.playerD || 0
    ].filter(p => p > 0); 

    const maxPercent = Math.max(...percentages);
    const playerPercent = item?.votingPercent?.[playerKey] || 0;

    const getPlayerCardColor = (playerPercent, maxPercent) => {
      if (playerPercent === maxPercent && percentages.filter(p => p === maxPercent).length > 1) {
        return '#22c55e'; // Equal votes (tie for highest) - green
      }
      return playerPercent === maxPercent ? '#22c55e' : '#f97316'; // Green for highest, orange for others
    };

    return getPlayerCardColor(playerPercent, maxPercent);
  };

  // Determine bar color class for list card
  const getListBarColorClass = (item, playerKey) => {
    const percentages = [
      item?.votingPercent?.playerA || 0,
      item?.votingPercent?.playerB || 0,
      item?.votingPercent?.playerC || 0,
      item?.votingPercent?.playerD || 0
    ].filter(p => p > 0); 

    const maxPercent = Math.max(...percentages);
    const playerPercent = item?.votingPercent?.[playerKey] || 0;

    if (playerPercent === maxPercent && percentages.filter(p => p === maxPercent).length > 1) {
      return 'progress-fill-tie'; // Equal votes (tie for highest)
    }
    return playerPercent === maxPercent ? 'progress-fill-winner' : 'progress-fill-loser'; // Winner or loser
  };

  // Helper function to determine if vote display should be shown
  const shouldShowVoteDisplay = (data, playerKey) => {
    const playerKeys = ["playerA", "playerB", "playerC", "playerD"];
    const existingPlayers = playerKeys.filter(key => data[key]?.name);
    const totalPlayers = existingPlayers.length;
    const playerPercent = data?.votingPercent?.[playerKey] || 0;
    
    // Always show vote display for all players, including those with 0% votes
    // This ensures consistency between FeatureCard and FeatureLists components
    return true;
  };

  // Helper function to determine if a player has the highest vote in featured card
  const isFeaturedHighestVote = (featuredData, playerKey) => {
    // Only show highest vote border after voting has been done
    if (!hasVoted) return false;
    
    const percentages = [
      featuredData?.votingPercent?.playerA || 0,
      featuredData?.votingPercent?.playerB || 0,
      featuredData?.votingPercent?.playerC || 0,
      featuredData?.votingPercent?.playerD || 0
    ].filter(p => p > 0);

    if (percentages.length === 0) return false;
    
    const maxPercent = Math.max(...percentages);
    const playerPercent = featuredData?.votingPercent?.[playerKey] || 0;
    
    return playerPercent === maxPercent;
  };

  // Helper function to determine if a player has the highest vote in list card
  const isListHighestVote = (item, playerKey) => {
    // Only show highest vote border after voting has been done for this specific comparison
    if (!listVotes[item._id]) return false;
    
    const percentages = [
      item?.votingPercent?.playerA || 0,
      item?.votingPercent?.playerB || 0,
      item?.votingPercent?.playerC || 0,
      item?.votingPercent?.playerD || 0
    ].filter(p => p > 0);

    if (percentages.length === 0) return false;
    
    const maxPercent = Math.max(...percentages);
    const playerPercent = item?.votingPercent?.[playerKey] || 0;
    
    return playerPercent === maxPercent;
  };

  return (
    <>
      {/* Mobile top dropdown bar removed – now handled by Navbar */}

      {/* FC: Three-column layout wrapper (left sidebar, center content, right sidebar) */}
      <div className="fc-layout">
        {/* Left Sidebar (desktop/tablet) */}
        <aside className="fc-left">
          <div className="fc-league-buttons">
            <button className="fc-league active">NFL</button>
            {/* Hidden sports - keeping functionality intact */}
            {/* <button className="fc-league" disabled>NBA</button>
            <button className="fc-league" disabled>EPL</button>
            <button className="fc-league" disabled>MLB</button> */}
          </div>

          <nav className="fc-nav">
            {/* Comps are now inactive - shown but disabled */}
            <button className="fc-nav-item fc-nav-item--secondary active" onClick={() => navigate('/comps')}>
              <img src="/Comp.png" alt="Comps" className="fc-nav-icon" />
              <span>Comps</span>
            </button>
            <button className="fc-nav-item fc-nav-item--secondary active" onClick={() => navigate('/ranks')}>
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

        {/* Center Content (existing) */}
        <main className="fc-center" ref={centerRef}>
          <div className="fc-scroll" style={isMobile ? {} : (scrollHeight ? { height: scrollHeight } : undefined)}>
          <FeatureCard
        featuredData={featuredData}
        isLoadingFeatured={isLoadingFeatured}
        selectedPlayer={selectedPlayer}
        handleVote={handleVote}
        getFeaturedBarColor={getFeaturedBarColor}
        getFeaturedBarColorClass={getFeaturedBarColorClass}
        shouldShowVoteDisplay={shouldShowVoteDisplay}
        comments={comments}
        showCommentsModal={showCommentsModal}
        setShowCommentsModal={setShowCommentsModal}
        newComment={newComment}
        setNewComment={setNewComment}
        activeCommentId={activeCommentId}
        setActiveCommentId={setActiveCommentId}
        handleCommentSubmit={handleCommentSubmit}
        replyingTo={replyingTo}
        setReplyingTo={setReplyingTo}
        replyText={replyText}
        setReplyText={setReplyText}
        replyUsername={replyUsername}
        setReplyUsername={setReplyUsername}
        handleReplySubmit={handleReplySubmit}
        cancelReply={cancelReply}
        startReply={startReply}
        expandedReplies={expandedReplies}
        toggleReplies={toggleReplies}
        handleCommentReaction={handleCommentReaction}
        handleDeleteComment={handleDeleteComment}
        checkedCards={checkedCards}
        isFeaturedHighestVote={isFeaturedHighestVote}
        user={user}
        showAllComments={showAllComments}
        toggleShowAllComments={toggleShowAllComments}
        sortCommentsByReactions={sortCommentsByReactions}
      />

      <FeatureLists
        featuredList={featuredList}
        isLoadingList={isLoadingList}
        expandedCards={expandedCards}
        listVotes={listVotes}
        handleListVote={handleListVote}
        getListBarColor={getListBarColor}
        getListBarColorClass={getListBarColorClass}
        shouldShowVoteDisplay={shouldShowVoteDisplay}
        toggleExpansion={toggleExpansion}
        comments={comments}
        newComment={newComment}
        setNewComment={setNewComment}
        activeCommentId={activeCommentId}
        setActiveCommentId={setActiveCommentId}
        handleCommentSubmit={handleCommentSubmit}
        replyingTo={replyingTo}
        setReplyingTo={setReplyingTo}
        replyText={replyText}
        setReplyText={setReplyText}
        replyUsername={replyUsername}
        setReplyUsername={setReplyUsername}
        handleReplySubmit={handleReplySubmit}
        cancelReply={cancelReply}
        startReply={startReply}
        expandedReplies={expandedReplies}
        toggleReplies={toggleReplies}
        handleCommentReaction={handleCommentReaction}
        handleDeleteComment={handleDeleteComment}
        checkedCards={checkedCards}
        isListHighestVote={isListHighestVote}
        user={user}
        showAllComments={showAllComments}
        toggleShowAllComments={toggleShowAllComments}
        sortCommentsByReactions={sortCommentsByReactions}
      />
      </div>
        </main>

        {/* Right Sidebar */}
        <aside className="fc-right">
          <div className="fc-search">
            <span className="fc-search-icon">🔍</span>
            <input type="text" placeholder="search..." />
          </div>
          <div className="fc-placements">
            <div className="fc-place">placement</div>
            <div className="fc-place">placement</div>
            <div className="fc-place">placement</div>
          </div>
        </aside>
      </div>

      <CommentsModal
        showCommentsModal={showCommentsModal}
        setShowCommentsModal={setShowCommentsModal}
        featuredData={featuredData}
        comments={comments}
        replyingTo={replyingTo}
        setReplyingTo={setReplyingTo}
        replyText={replyText}
        setReplyText={setReplyText}
        replyUsername={replyUsername}
        setReplyUsername={setReplyUsername}
        handleReplySubmit={handleReplySubmit}
        cancelReply={cancelReply}
        startReply={startReply}
        expandedReplies={expandedReplies}
        toggleReplies={toggleReplies}
        handleCommentReaction={handleCommentReaction}
      />
    </>
  );
};

export default FeaturedComparison;
