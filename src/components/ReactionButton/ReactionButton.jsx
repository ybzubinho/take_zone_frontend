import React, { useEffect, useRef, useState } from "react";
import "./ReactionButton.css";

const DEFAULT_REACTIONS = [
  "👍🏼",
  "👎🏼",
  "❤️",
  "🔥",
  "‼️",
  "😂",
  "😭",
  "😩",
  "😡",
  "🙌🏼",
  "💩",
];

function ReactionButton({
  size = 24,
  themeColor = "#0ea5e9",
  onReact,
  reactions = DEFAULT_REACTIONS,
  ariaLabel = "Reaction button",
  reactionCounts = {},
  showCounts = true,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [selected, setSelected] = useState("👍🏼");
  const wrapperRef = useRef(null);
  const openTimerRef = useRef(null);
  const closeTimerRef = useRef(null);
  const longPressTimerRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (!wrapperRef.current) return;
      if (!wrapperRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
    };
  }, []);

  useEffect(() => () => {
    if (openTimerRef.current) clearTimeout(openTimerRef.current);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
  }, []);

  const handleMouseEnter = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    openTimerRef.current = setTimeout(() => setIsOpen(true), 80);
  };

  const handleMouseLeave = () => {
    if (openTimerRef.current) clearTimeout(openTimerRef.current);
    closeTimerRef.current = setTimeout(() => setIsOpen(false), 120);
  };

  const handleTouchStart = () => {
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = setTimeout(() => setIsOpen(true), 350);
  };

  const handleTouchEnd = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleSelect = (emoji) => {
    setSelected(emoji);
    setIsOpen(false);
    if (typeof onReact === "function") onReact(emoji);
  };

  return (
    <div
      className="rxn-wrapper"
      ref={wrapperRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      style={{ "--rxn-theme": themeColor }}
    >
      <button
        type="button"
        className="rxn-trigger"
        aria-label={ariaLabel}
        style={{ 
          fontSize: `${size}px`,
          minWidth: `${size + 12}px`,
          minHeight: `${size + 12}px`
        }}
      >
        <span className="rxn-trigger-emoji">{selected}</span>
        {showCounts && reactionCounts[selected] > 0 && (
          <span className="rxn-trigger-count">{reactionCounts[selected]}</span>
        )}
      </button>

      <div className={`rxn-popover ${isOpen ? "open" : ""}`} role="listbox" aria-hidden={!isOpen}>
        <div className="rxn-popover-inner">
          {reactions.map((emoji) => (
            <button
              key={emoji}
              type="button"
              className={`rxn-emoji ${selected === emoji ? "active" : ""}`}
              onClick={() => handleSelect(emoji)}
              role="option"
              aria-selected={selected === emoji}
              style={{ 
                fontSize: `${Math.max(18, size - 2)}px`,
                minWidth: `${Math.max(32, size + 8)}px`,
                minHeight: `${Math.max(32, size + 8)}px`
              }}
            >
              <span className="rxn-emoji-icon">{emoji}</span>
              {/* Intentionally no counts in hover popover per spec */}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default ReactionButton;


