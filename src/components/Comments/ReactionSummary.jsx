import React, { useState, useEffect } from "react";
import "./CommentSection.css";
import { useApi } from "../../lib/hooks/useApi";
import { apis } from "../../lib/api/apis";

// counts: { like?: number, love?: number, insightful?: number, celebrate?: number, support?: number, funny?: number }
// showEmptyLabel: if true, shows "Like" when there are no reactions (default: false)
export default function ReactionSummary({ counts = {}, showEmptyLabel = false }) {
  const [reactions, setReactions] = useState([]);
  const { Get } = useApi();

  useEffect(() => {
    const fetchReactions = async () => {
      try {
        const response = await Get(apis.reactions);
        if (response?.status && Array.isArray(response.data)) {
          setReactions(response.data);
        }
      } catch (error) {
        console.error("Error fetching reactions:", error);
      }
    };
    fetchReactions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Use API data or fallback defaults
  const order = reactions.length > 0 
    ? reactions.map((r) => r.name)
    : ["like", "love", "insightful", "celebrate", "support", "funny"];
  
  const emojiMap = reactions.length > 0
    ? reactions.reduce((acc, r) => {
        acc[r.name] = r.imoji || r.emoji;
        return acc;
      }, {})
    : { like: "👍", love: "❤️", insightful: "💡", celebrate: "👏", support: "🤲", funny: "😂" };

  const total = Object.values(counts).reduce((a, b) => a + (b || 0), 0);
  if (!total) {
    // Show "Like" text if showEmptyLabel is true, otherwise return null
    if (showEmptyLabel) {
      return <span className="li-summary-empty">Like</span>;
    }
    return null;
  }

  const sorted = order
    .map((k) => ({ k, n: counts[k] || 0 }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, 3);

  return (
    <span className="li-summary">
      <span className="li-sicons">
        {sorted.map((x, i) => (
          <span key={x.k} className={`li-sicon ${x.k}`} style={{ zIndex: 3 - i }}>
            {emojiMap[x.k]}
          </span>
        ))}
      </span>
      <span className="li-scount">{total}</span>
    </span>
  );
}


