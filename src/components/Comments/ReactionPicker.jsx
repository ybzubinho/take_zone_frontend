import React, { useRef, useState, useEffect } from "react";
import "./CommentSection.css";
import { useApi } from "../../lib/hooks/useApi";
import { apis } from "../../lib/api/apis";

/* Lightweight reaction picker using the same UI as comment Like hover.
   Props:
   - onReact: (type: string) => void
   - label?: string (default: Like)
   - renderTrigger?: () => React.ReactNode  // custom trigger content instead of label
*/
const ReactionPicker = ({ onReact, label = "Like", renderTrigger }) => {
  const [open, setOpen] = useState(false);
  const timer = useRef(null);
  const longPressTimer = useRef(null);
  const wrapperRef = useRef(null);
  const barRef = useRef(null);
  const [reactions, setReactions] = useState([]);
  const { Get } = useApi();

  const openWithDelay = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(true), 300);
  };

  const close = () => {
    if (timer.current) clearTimeout(timer.current);
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
    setOpen(false);
  };

  // Handle touch/click for mobile - including long press
  const handleTouchStart = (e) => {
    // Clear any existing timers
    if (timer.current) clearTimeout(timer.current);
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
    
    // For mobile, open immediately on touch (works for both tap and long press)
    if (window.innerWidth <= 575) {
      e.stopPropagation();
      // Open immediately on touch
      setOpen(true);
    } else {
      // For desktop, use delay
      openWithDelay();
    }
  };

  const handleTouchEnd = (e) => {
    // Don't prevent default - let normal click behavior work
    // But ensure popup stays open on mobile
    if (window.innerWidth <= 575) {
      e.stopPropagation();
    }
  };

  const handleClick = (e) => {
    // For mobile, toggle on click
    if (window.innerWidth <= 575) {
      const target = e.target;
      // Check if clicking the button or its children
      const isButtonClick = target.classList.contains('li-act') || 
                           target.closest('.li-act') || 
                           target.closest('.li-reaction-wrap');
      
      if (isButtonClick) {
        e.preventDefault();
        e.stopPropagation();
        setOpen(!open);
      }
    }
  };

  const handle = (type) => {
    onReact && onReact(type);
    close();
  };

  // Fetch reactions from API
  useEffect(() => {
    const fetchReactions = async () => {
      try {
        const response = await Get(apis.reactions);
        if (response && response.status && response.data && Array.isArray(response.data)) {
          setReactions(response.data);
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
    if (!open) return;
    
    const handleClickOutside = (e) => {
      if (window.innerWidth <= 575) {
        const target = e.target;
        if (wrapperRef.current && !wrapperRef.current.contains(target) && 
            barRef.current && !barRef.current.contains(target)) {
          close();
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <span
      ref={wrapperRef}
      className="li-reaction-wrap"
      onMouseEnter={openWithDelay}
      onMouseLeave={close}
      onFocus={openWithDelay}
      onBlur={close}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onClick={handleClick}
    >
      <button 
        className="li-act li-like"
        onTouchStart={(e) => {
          // Handle touch on button itself for mobile
          if (window.innerWidth <= 575) {
            e.stopPropagation();
            // Clear any existing timers
            if (timer.current) clearTimeout(timer.current);
            if (longPressTimer.current) clearTimeout(longPressTimer.current);
            // Open immediately on touch (works for both tap and long press)
            setOpen(true);
          }
        }}
        onClick={(e) => {
          // Prevent default click behavior on mobile to avoid conflicts
          if (window.innerWidth <= 575) {
            e.stopPropagation();
          }
        }}
      >
        {renderTrigger ? renderTrigger() : label}
      </button>
      {open && reactions.length > 0 && (
        <div ref={barRef} className="li-reaction-bar" role="menu" aria-label="Choose reaction">
          {reactions.map((reaction) => (
            <button
              key={reaction._id}
              className={reaction.class_name}
              onClick={() => handle(reaction.name)}
              aria-label={reaction.name.charAt(0).toUpperCase() + reaction.name.slice(1)}
            >
              {reaction.imoji || reaction.emoji}
            </button>
          ))}
        </div>
      )}
    </span>
  );
};

export default ReactionPicker;



