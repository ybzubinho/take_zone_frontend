import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from "react";
import { createPortal } from "react-dom";
import {
  DndContext,
  DragOverlay,
  useDroppable,
  closestCenter,
  pointerWithin,
  PointerSensor,
  TouchSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  rectSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { restrictToWindowEdges } from "@dnd-kit/modifiers";
import { useNavigate, useParams } from "react-router-dom";
import { FaArrowDown } from "react-icons/fa";
import { FaArrowUp } from "react-icons/fa";
import { RiShareBoxFill, RiArrowGoBackFill } from "react-icons/ri";
import Header from "../../components/Header/Header";
import Navbar from "../../components/Navbar/Navbar";
import Loader from "../../components/Loader/Loader";
import ShareRankingModal from "../../components/ShareModal/ShareRankingModal";
import { useApi } from "../../lib/hooks/useApi";
import { apis } from "../../lib/api/apis";
import { formatPlayerName } from "../../lib/utils/nameFormatter";
import { getTeamColor } from "../../lib/utils/teamColorUtils";
import "./Ranking.css";
import introJs from "intro.js";
import "intro.js/minified/introjs.min.css";

const Ranking = () => {
  const navigate = useNavigate();
  const { type } = useParams();
  const { Get, Post } = useApi();
  const [activeTab, setActiveTab] = useState("rank");
  const [isEditMode, setIsEditMode] = useState(true);
  const [activeView, setActiveView] = useState("myRankings");
  const [rankingData, setRankingData] = useState(null);
  const [consensusData, setConsensusData] = useState(null);
  const [consensusError, setConsensusError] = useState("");
  const [myRankError, setMyRankError] = useState("");
  const [loading, setLoading] = useState(true);
  const [modifiedTiers, setModifiedTiers] = useState({});
  const [activeId, setActiveId] = useState(null);
  const [overId, setOverId] = useState(null);
  const [projected, setProjected] = useState(null);
  const lastOverIdRef = useRef(null);
  const lastProjectedRef = useRef(null);
  const rafIdRef = useRef(0);
  const dragStateRef = useRef({ isDragging: false, lastUpdate: 0 });
  const lastTierRef = useRef(null);
  const tierChangeTimeoutRef = useRef(null);
  // Reorder mode removed; arrows now support short/long press actions
  const [submitting, setSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.innerWidth >= 992;
  });
  const [showMonthPopup, setShowMonthPopup] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showInfoTooltip, setShowInfoTooltip] = useState(false);
  const containerRef = useRef(null);
  const [timePeriods, setTimePeriods] = useState([]);
  const [activePeriodData, setActivePeriodData] = useState(null);
  const [originalActivePeriodId, setOriginalActivePeriodId] = useState(null); // Store original active period ID
  const [selectedPeriodId, setSelectedPeriodId] = useState(null);
  const [lastSavedTime, setLastSavedTime] = useState(null);
  const autosaveTimeoutRef = useRef(null);
  const [timeLeftString, setTimeLeftString] = useState(null); // Time left string from API (format: "118:52:51:760")
  const [timeLeftFromAPI, setTimeLeftFromAPI] = useState(null); // Store initial API value separately
  const countdownIntervalRef = useRef(null);
  const countdownTotalSecondsRef = useRef(null); // Store total seconds for countdown

  // Helper function to get localStorage key for last saved time
  const getLastSavedTimeKey = (rankingType, periodId) => {
    return `ranking_lastSavedTime_${rankingType}_${periodId || "default"}`;
  };

  // Helper function to save last saved time to localStorage
  const saveLastSavedTimeToStorage = useCallback(
    (timestamp, rankingType, periodId) => {
      try {
        const key = getLastSavedTimeKey(rankingType, periodId);
        if (timestamp) {
          localStorage.setItem(key, timestamp.toISOString());
        } else {
          localStorage.removeItem(key);
        }
      } catch (e) {
        console.error("Failed to save lastSavedTime to localStorage:", e);
      }
    },
    [],
  );

  // Helper function to load last saved time from localStorage
  const loadLastSavedTimeFromStorage = useCallback((rankingType, periodId) => {
    try {
      const key = getLastSavedTimeKey(rankingType, periodId);
      const stored = localStorage.getItem(key);
      if (stored) {
        return new Date(stored);
      }
    } catch (e) {
      console.error("Failed to load lastSavedTime from localStorage:", e);
    }
    return null;
  }, []);

  // Wrapper for setLastSavedTime that also saves to localStorage
  const updateLastSavedTime = useCallback(
    (timestamp, periodId = selectedPeriodId) => {
      setLastSavedTime(timestamp);
      const periodToUse = periodId || selectedPeriodId;
      if (periodToUse && type) {
        saveLastSavedTimeToStorage(timestamp, type, periodToUse);
      }
    },
    [selectedPeriodId, type, saveLastSavedTimeToStorage],
  );

  // Helper to know if we are on mobile consensus view
  const isConsensusMobile = !isDesktop && activeView === "consensus";

  // Get ranking title based on type
  const getRankingTitle = (rankingType) => {
    const titles = {
      "nfl-qb": "NFL QB TIERS",
      "nfl-wr": "NFL WR Tier Rankings",
      "nba-sg": "NBA Shooting Guards Tier Rankings",
      "mlb-hr": "MLB Home Run Rushmore Rankings",
    };
    return titles[rankingType] || "NFL QB TIERS";
  };

  // Get period label for display
  const getPeriodLabel = () => {
    const selectedPeriod = selectedPeriodId
      ? timePeriods.find((p) => p._id === selectedPeriodId)
      : null;
    return selectedPeriod?.label || activePeriodData?.label || "Current Week";
  };

  // Format lock date for header (e.g., "W12 Lock: 11/30/25")
  const formatLockDateForHeader = () => {
    // Find the selected period from timePeriods array based on selectedPeriodId
    const selectedPeriod = selectedPeriodId
      ? timePeriods.find((p) => p._id === selectedPeriodId)
      : null;

    // Use active period data for lock info (current week)
    const periodForLock = activePeriodData || selectedPeriod;
    const periodLabel = periodForLock?.label || "Current Week";

    // Get end_date from active period data
    const endDate = periodForLock?.end_date || null;

    // Format the end_date if available
    let lockDate = null;
    if (endDate) {
      const date = new Date(endDate);
      lockDate = date.toLocaleDateString("en-US", {
        month: "2-digit",
        day: "2-digit",
        year: "2-digit",
      });
    }

    // Extract week number if available - try multiple patterns
    let weekMatch = periodLabel.match(/Week\s+(\d+)/i);
    if (!weekMatch) {
      weekMatch = periodLabel.match(/W(\d+)/i);
    }

    if (weekMatch && lockDate) {
      const weekNum = weekMatch[1];
      return `W${weekNum} Lock: ${lockDate}`;
    }

    // Fallback if no week number found
    if (lockDate) {
      return `Month Lock: ${lockDate}`;
    }

    return "Month Lock";
  };

  // Get user's name for display
  const getUserName = () => {
    try {
      const raw = localStorage.getItem("user");
      if (raw) {
        const u = JSON.parse(raw);
        return u?.name || u?.username || "Your";
      }
    } catch (_) {}
    return "Your";
  };

  // Format last saved time
  const formatLastSavedTime = () => {
    // Always show "changes saved", with timestamp if available
    if (!lastSavedTime) {
      // Try to load from localStorage as fallback
      const storedTime =
        selectedPeriodId && type
          ? loadLastSavedTimeFromStorage(type, selectedPeriodId)
          : null;
      if (storedTime) {
        const date = new Date(storedTime);
        const hours = date.getHours() % 12 || 12;
        const minutes = String(date.getMinutes()).padStart(2, "0");
        const ampm = date.getHours() >= 12 ? "PM" : "AM";
        return `changes saved at ${hours}:${minutes} ${ampm}`;
      }
      return "changes saved";
    }
    const date = new Date(lastSavedTime);
    const hours = date.getHours() % 12 || 12;
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const ampm = date.getHours() >= 12 ? "PM" : "AM";
    return `changes saved at ${hours}:${minutes} ${ampm}`;
  };

  // Get consensus period label (previous week)
  // Consensus always shows the previous week's data
  const getConsensusPeriodLabel = () => {
    // Find the selected period from timePeriods array based on selectedPeriodId
    const selectedPeriod = selectedPeriodId
      ? timePeriods.find((p) => p._id === selectedPeriodId)
      : null;

    // Use selected period's label if available, otherwise fall back to activePeriodData
    const periodLabel =
      selectedPeriod?.label || activePeriodData?.label || "Current Week";

    // Extract week number if available - try multiple patterns
    let weekMatch = periodLabel.match(/Week\s+(\d+)/i);
    if (!weekMatch) {
      weekMatch = periodLabel.match(/W(\d+)/i);
    }

    if (weekMatch) {
      // Consensus always shows previous week, so subtract 1 from current week
      const currentWeekNum = parseInt(weekMatch[1], 10);
      const previousWeekNum = Math.max(1, currentWeekNum - 1); // Ensure it doesn't go below 1

      // Extract year from periodLabel
      const yearMatch = periodLabel.match(/(\d{4})/);
      const year = yearMatch ? yearMatch[1] : new Date().getFullYear();
      return `W${previousWeekNum} ${year} Consensus Ranks`;
    }

    // Fallback if no week number found
    return "Previous Month Consensus Ranks";
  };

  // Format consensus with one decimal place
  const formatConsensus = (consensus) => {
    if (consensus == null || consensus === "" || consensus === "N/A") {
      return "N/A";
    }
    const num =
      typeof consensus === "string"
        ? parseFloat(consensus.replace(/[^0-9.]/g, ""))
        : consensus;
    if (isNaN(num) || !isFinite(num)) {
      return "N/A";
    }
    return num.toFixed(1);
  };

  // Get user's tier period label
  const getUserTierPeriodLabel = () => {
    // Find the selected period from timePeriods array based on selectedPeriodId
    const selectedPeriod = selectedPeriodId
      ? timePeriods.find((p) => p._id === selectedPeriodId)
      : null;

    // Use selected period's label if available, otherwise fall back to activePeriodData
    const periodLabel =
      selectedPeriod?.label || activePeriodData?.label || "Current Week";

    // Extract week number if available - try multiple patterns
    let weekMatch = periodLabel.match(/Week\s+(\d+)/i);
    if (!weekMatch) {
      weekMatch = periodLabel.match(/W(\d+)/i);
    }

    if (weekMatch) {
      const weekNum = weekMatch[1];
      // Extract year from periodLabel
      const yearMatch = periodLabel.match(/(\d{4})/);
      const year = yearMatch ? yearMatch[1] : new Date().getFullYear();
      return `${getUserName()}'s W${weekNum} ${year} Tiers`;
    }

    // Fallback if no week number found
    return `${getUserName()}'s ${periodLabel} Tiers`;
  };

  // Get tier color with special handling for different tier types
  const getTierColor = (tierName, index) => {
    if (!tierName) return "#6c757d";

    const tierNameLower = tierName.toLowerCase();

    // Elite: Gold gradient - more rich gold color
    if (tierNameLower.includes("elite")) {
      return "linear-gradient(135deg, #b8860b 0%, #daa520 50%, #b8860b 100%)";
    }

    // Very Good: Green gradient
    if (
      tierNameLower.includes("very good") ||
      tierNameLower.includes("verygood")
    ) {
      return "linear-gradient(135deg, #2d8656 0%, #3ba76e 50%, #2d8656 100%)";
    }

    // Average: Blue gradient
    if (
      tierNameLower.includes("average") &&
      !tierNameLower.includes("above") &&
      !tierNameLower.includes("below")
    ) {
      return "linear-gradient(135deg, #2563a8 0%, #3b82f6 50%, #2563a8 100%)";
    }

    // Above Average: Blue gradient
    if (
      tierNameLower.includes("above average") ||
      tierNameLower.includes("aboveaverage")
    ) {
      return "linear-gradient(135deg, #2563a8 0%, #3b82f6 50%, #2563a8 100%)";
    }

    // Below Average: Orange gradient
    if (
      tierNameLower.includes("below average") ||
      tierNameLower.includes("belowaverage")
    ) {
      return "linear-gradient(135deg, #c67d28 0%, #ea9d3e 50%, #c67d28 100%)";
    }

    // Buns: Red gradient
    if (tierNameLower.includes("buns")) {
      return "linear-gradient(135deg, #b83232 0%, #dc4646 50%, #b83232 100%)";
    }

    // Unrank Players: Neutral gray gradient
    if (tierNameLower.includes("unrank")) {
      return "linear-gradient(135deg, #6b7280 0%, #9ca3af 50%, #6b7280 100%)";
    }

    // Default color array for other tiers (fallback)
    const tierColors = ["#28a745", "#007bff", "#ffc107", "#fd7e14", "#dc3545"];
    return tierColors[index] || "#6c757d";
  };

  // Lock page scroll on desktop so only ranking main scrolls
  useEffect(() => {
    const lockScroll = () => {
      if (typeof window === "undefined") return;
      const isDesk = window.innerWidth >= 901;
      if (isDesk) {
        const prevBodyOverflow = document.body.style.overflow;
        const prevHtmlOverflow = document.documentElement.style.overflow;
        document.body.setAttribute(
          "data-prev-overflow-rank",
          prevBodyOverflow || "",
        );
        document.documentElement.setAttribute(
          "data-prev-overflow-rank",
          prevHtmlOverflow || "",
        );
        document.body.style.overflow = "hidden";
        document.documentElement.style.overflow = "hidden";
      } else {
        const prevBodyOverflow =
          document.body.getAttribute("data-prev-overflow-rank") || "";
        const prevHtmlOverflow =
          document.documentElement.getAttribute("data-prev-overflow-rank") ||
          "";
        document.body.style.overflow = prevBodyOverflow;
        document.documentElement.style.overflow = prevHtmlOverflow;
      }
    };
    lockScroll();
    const onResize = () => lockScroll();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      const prevBodyOverflow =
        document.body.getAttribute("data-prev-overflow-rank") || "";
      const prevHtmlOverflow =
        document.documentElement.getAttribute("data-prev-overflow-rank") || "";
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, []);

  // Check if viewing the current active period (week)
  // This determines if user can edit rankings
  // Compare selectedPeriodId against the original active period ID (not the updated activePeriodData)
  const isCurrentActivePeriod =
    originalActivePeriodId &&
    selectedPeriodId &&
    originalActivePeriodId === selectedPeriodId;

  const parseTimeString = (timeString) => {
    if (!timeString || typeof timeString !== "string") return null;
    const parts = timeString.split(":").map((p) => parseInt(p, 10));
    if (parts.length !== 4 || parts.some((p) => isNaN(p))) return null;
    return {
      days: parts[0],
      hours: parts[1],
      minutes: parts[2],
      seconds: parts[3],
    };
  };

  // Convert time object to total seconds for countdown
  const timeToTotalSeconds = (timeObj) => {
    if (!timeObj) return 0;
    return (
      timeObj.days * 86400 +
      timeObj.hours * 3600 +
      timeObj.minutes * 60 +
      timeObj.seconds
    );
  };

  // Convert total seconds back to time object
  const totalSecondsToTime = (totalSeconds) => {
    if (totalSeconds < 0) totalSeconds = 0;
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = Math.floor(totalSeconds % 60);
    return { days, hours, minutes, seconds };
  };

  // Format time object back to API format string
  const formatTimeString = (timeObj) => {
    if (!timeObj) return "0:00:00:00";
    // Convert seconds to 2-digit format (handle milliseconds by taking modulo 100 or dividing by 10)
    const seconds =
      timeObj.seconds >= 100
        ? Math.floor(timeObj.seconds / 10)
        : timeObj.seconds;
    return `${String(timeObj.days)}:${String(timeObj.hours).padStart(2, "0")}:${String(timeObj.minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  };

  // Fetch ranking data - always call default API with time_period_id header
  const fetchRanking = async (periodId = selectedPeriodId) => {
    try {
      console.log(
        "Fetching default ranking from:",
        apis.qb_players_default,
        "with time_period_id param:",
        periodId,
      );
      const response = await Get(apis.qb_players_default, {
        params: { time_period_id: periodId },
      });
      console.log("Default ranking response:", response);

      if (response && response.status && response.data) {
        setMyRankError("");
        return {
          data: response.data,
          source: "default",
          is_submitted: response.is_submitted || false,
          // Pass through timestamp if it exists at root level
          updatedAt: response.updatedAt,
          updated_at: response.updated_at,
          lastModified: response.lastModified,
        };
      } else {
        console.error("Invalid response format:", response);
        setMyRankError("No rankings for the current week");
        return { data: null, source: "default", is_submitted: false };
      }
    } catch (error) {
      console.error("Error fetching ranking data:", error);
      setMyRankError("No rankings for the current week");
      return { data: null, source: "default", is_submitted: false };
    }
  };

  // Fetch consensus data
  // Fetches previous rankings data
  const fetchConsensus = async () => {
    try {
      console.log("Fetching consensus data from:", apis.qb_players_consensus);
      setConsensusError("");
      const response = await Get(apis.qb_players_consensus);
      console.log("Consensus response:", response);

      // If API returns usable data, use it
      if (
        response &&
        response.status &&
        response.data &&
        Array.isArray(response.data)
      ) {
        setConsensusError("");
        return response.data;
      }

      // No data returned
      setConsensusError("No consensus for the current month");
      return null;
    } catch (error) {
      console.error("Error fetching consensus data:", error);
      setConsensusError("No consensus for the current month");
      return null;
    }
  };

  // Predefined tier names
  const predefinedTierNames = [
    "Elite",
    "Very Good",
    "Above Average",
    "Below Average",
    "Buns",
  ];

  // Transform API response to component structure
  const transformRankingData = (apiData) => {
    console.log("Transforming API data:", apiData);

    // Handle different response formats
    let tiersData = [];

    // Check if it's the rank API response format (nested structure)
    if (apiData && apiData.tiers && Array.isArray(apiData.tiers)) {
      console.log("Processing rank API response format");
      tiersData = apiData.tiers;
    }
    // Check if it's the default API response format (direct array)
    else if (apiData && Array.isArray(apiData)) {
      console.log("Processing default API response format");
      tiersData = apiData;
    } else {
      console.log("Invalid API data format, returning empty tiers");
      return { tiers: [] };
    }

    const transformedTiers = tiersData.map((tier, index) => {
      const tierNumber = index + 1;

      // Handle different tier ID formats
      let tierId;
      if (tier.tierId && typeof tier.tierId === "object") {
        // Rank API format: tierId is an object
        tierId = tier.tierId._id;
      } else {
        // Default API format: tierId is a string
        tierId = tier.tier_id;
      }

      // Prefer API-provided comment as tier name when available
      const apiCommentName =
        tier && typeof tier === "object"
          ? tier.comment ||
            (tier.tierId && typeof tier.tierId === "object"
              ? tier.tierId.comment
              : undefined)
          : undefined;
      // Use predefined tier name based on position as fallback
      const tierName =
        (apiCommentName && String(apiCommentName).trim()) ||
        predefinedTierNames[index] ||
        `Tier ${tierNumber}`;

      const players = tier.players
        ? tier.players.map((player) => {
            const raw1 = player.teamColor1 || null;
            const raw2 = player.teamColor2 || null;
            const bothMissing = !raw1 && !raw2;
            const c1 = bothMissing
              ? "#000000"
              : getTeamColor(raw1 || player.teamColor) || "#000000";
            const c2 = bothMissing
              ? "#FFFFFF"
              : getTeamColor(raw2 || player.teamColor) || "#FFFFFF";
            return {
              _id: player._id,
              name: formatPlayerName(player.name),
              team: player.team || "N/A",
              consensus: `${player.consensus || "N/A"}`,
              // Support dual team colors with graceful fallback
              color1: c1,
              color2: c2,
              rank: `#${player.position || "N/A"}`,
              image: player.image,
              is_active: player.is_active,
            };
          })
        : [];

      const builtTier = {
        tierNumber,
        tierName,
        tierId,
        players,
        playerCount: players.length,
      };

      // Normalize any server-provided Unrank tier so we can detect duplicates later
      const nameLc = (tierName || "").toLowerCase();
      if (nameLc.includes("unrank")) {
        builtTier.isUnranked = true;
        builtTier.tierId = "unrank";
      }
      return builtTier;
    });

    // Append Unrank Players tier if present in API response and not already included
    const alreadyHasUnrank = transformedTiers.some(
      (t) =>
        t.isUnranked ||
        t.tierId === "unrank" ||
        (t.tierName || "").toLowerCase().includes("unrank"),
    );
    if (
      !alreadyHasUnrank &&
      apiData &&
      Array.isArray(apiData.unrankPlayers) &&
      apiData.unrankPlayers.length > 0
    ) {
      // Exclude any players already present in ranked tiers (server may return overlaps)
      const rankedIds = new Set(
        transformedTiers
          .flatMap((t) => (t.players || []).map((p) => p._id))
          .filter(Boolean),
      );
      const players = apiData.unrankPlayers
        .filter((player) => !rankedIds.has(player._id))
        .map((player) => {
          const raw1 = player.teamColor1 || null;
          const raw2 = player.teamColor2 || null;
          const bothMissing = !raw1 && !raw2;
          const c1 = bothMissing
            ? "#000000"
            : getTeamColor(raw1 || player.teamColor) || "#000000";
          const c2 = bothMissing
            ? "#FFFFFF"
            : getTeamColor(raw2 || player.teamColor) || "#FFFFFF";
          return {
            _id: player._id,
            name: formatPlayerName(player.name),
            team: player.team || "N/A",
            consensus: `${player.consensus || "N/A"}`,
            color1: c1,
            color2: c2,
            rank: `#${player.position || "N/A"}`,
            image: player.image,
            is_active: player.is_active,
          };
        });
      transformedTiers.push({
        tierNumber: transformedTiers.length + 1,
        tierName: "Unrank Players",
        tierId: "unrank",
        players,
        playerCount: players.length,
        isUnranked: true,
      });
    }

    console.log("Transformed tiers:", transformedTiers);
    return { tiers: transformedTiers };
  };

  // Transform consensus API response to component structure
  const transformConsensusData = (apiData) => {
    console.log("Transforming consensus API data:", apiData);

    // New API returns data as an array directly
    if (!apiData || !Array.isArray(apiData)) {
      console.log("Invalid consensus API data format, returning empty tiers");
      return { tiers: [] };
    }

    const transformedTiers = apiData.map((tier, index) => {
      const tierNumber = index + 1;

      // Handle tier ID from the new API format
      const tierId = tier.tier_id || `consensus-${index}`;

      // Use predefined tier name based on position to match ranking section
      // This ensures tier names (Elite, Very Good, Above Average, etc.) match the right section
      const tierName = predefinedTierNames[index] || `Tier ${tierNumber}`;

      const players = tier.players
        ? tier.players.map((item) => {
            // Extract player data from nested player object
            const player = item.player || {};
            const avgRank = item.avg_rank;

            const raw1 = player.teamColor1 || null;
            const raw2 = player.teamColor2 || null;
            const bothMissing = !raw1 && !raw2;
            const c1 = bothMissing
              ? "#000000"
              : getTeamColor(raw1 || player.teamColor) || "#000000";
            const c2 = bothMissing
              ? "#FFFFFF"
              : getTeamColor(raw2 || player.teamColor) || "#FFFFFF";

            return {
              _id: player._id,
              name: formatPlayerName(player.name),
              team: player.team || "N/A",
              consensus: avgRank != null ? `${avgRank}` : "N/A",
              // Support dual team colors with graceful fallback
              color1: c1,
              color2: c2,
              rank: `#${player.position || "N/A"}`,
              image: player.image,
              is_active: player.is_active,
            };
          })
        : [];

      return {
        tierNumber,
        tierName,
        tierId,
        players,
        playerCount: players.length,
      };
    });

    console.log("Transformed consensus tiers:", transformedTiers);
    return { tiers: transformedTiers };
  };

  // Load time periods and then ranking data on component mount
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        const periodsResp = await Get(apis.qb_players_time_periods);
        if (periodsResp && periodsResp.status && periodsResp.data) {
          const allPeriods = periodsResp.data.allPeriods || [];
          const activePeriod = periodsResp.data.activePeriod || null;
          // Fetch timeLeftInActivePeriod from API response
          const timeLeftFromAPIValue =
            periodsResp.data.timeLeftInActivePeriod ||
            periodsResp.timeLeftInActivePeriod ||
            null;
          if (timeLeftFromAPIValue) {
            setTimeLeftFromAPI(timeLeftFromAPIValue);
            setTimeLeftString(timeLeftFromAPIValue);
          }
          setTimePeriods(allPeriods);
          setActivePeriodData(activePeriod);
          // Store the original active period ID to check if user is viewing current period
          setOriginalActivePeriodId(activePeriod?._id || null);
          // Always prioritize activePeriod (Current) as default when opening the screen
          let periodIdToUse = selectedPeriodId;
          if (activePeriod && activePeriod._id) {
            // Use activePeriod (Current) as default
            periodIdToUse = activePeriod._id;
          } else {
            // Fallback: use first available period
            const firstPeriod = (allPeriods || [])[0];
            if (firstPeriod) {
              periodIdToUse = firstPeriod._id || null;
            }
          }
          setSelectedPeriodId(periodIdToUse);
          const [rankingResult, consensus] = await Promise.all([
            fetchRanking(periodIdToUse),
            fetchConsensus(),
          ]);
          if (rankingResult && rankingResult.data) {
            const isUserOwned = rankingResult.source === "user";
            setIsSubmitted(
              isUserOwned
                ? !!rankingResult.data.is_submitted
                : !!rankingResult.is_submitted,
            );
            const transformedData = transformRankingData(rankingResult.data);
            setRankingData(transformedData);
            // Initialize lastSavedTime from API response if available, otherwise from localStorage
            // Check both data level and root level for timestamp
            const timestamp =
              rankingResult.data?.updatedAt ||
              rankingResult.data?.updated_at ||
              rankingResult.data?.lastModified ||
              rankingResult.updatedAt ||
              rankingResult.updated_at ||
              rankingResult.lastModified;
            if (timestamp) {
              updateLastSavedTime(new Date(timestamp), periodIdToUse);
            } else {
              // Try to load from localStorage if API doesn't have timestamp
              const storedTime = loadLastSavedTimeFromStorage(
                type,
                periodIdToUse,
              );
              if (storedTime) {
                updateLastSavedTime(storedTime, periodIdToUse);
              }
            }
          } else {
            setIsSubmitted(false);
            setRankingData({ tiers: [] });
          }
          if (consensus) {
            const transformedConsensusData = transformConsensusData(consensus);
            setConsensusData(transformedConsensusData);
          } else {
            setConsensusData({ tiers: [] });
          }
        } else {
          // Fallback: proceed with existing selectedPeriodId if periods API fails
          const [rankingResult, consensus] = await Promise.all([
            fetchRanking(selectedPeriodId),
            fetchConsensus(),
          ]);
          if (rankingResult && rankingResult.data) {
            const isUserOwned = rankingResult.source === "user";
            setIsSubmitted(
              isUserOwned
                ? !!rankingResult.data.is_submitted
                : !!rankingResult.is_submitted,
            );
            const transformedData = transformRankingData(rankingResult.data);
            setRankingData(transformedData);
            // Initialize lastSavedTime from API response if available, otherwise from localStorage
            // Check both data level and root level for timestamp
            const timestamp =
              rankingResult.data?.updatedAt ||
              rankingResult.data?.updated_at ||
              rankingResult.data?.lastModified ||
              rankingResult.updatedAt ||
              rankingResult.updated_at ||
              rankingResult.lastModified;
            if (timestamp) {
              updateLastSavedTime(new Date(timestamp));
            } else {
              // Try to load from localStorage if API doesn't have timestamp
              const storedTime = loadLastSavedTimeFromStorage(
                type,
                selectedPeriodId,
              );
              if (storedTime) {
                updateLastSavedTime(storedTime);
              }
            }
          } else {
            setIsSubmitted(false);
            setRankingData({ tiers: [] });
          }
          if (consensus) {
            const transformedConsensusData = transformConsensusData(consensus);
            setConsensusData(transformedConsensusData);
          } else {
            setConsensusData({ tiers: [] });
          }
        }
      } catch (e) {
        // On error, attempt to load with existing selectedPeriodId
        const [rankingResult, consensus] = await Promise.all([
          fetchRanking(selectedPeriodId),
          fetchConsensus(),
        ]);
        if (rankingResult && rankingResult.data) {
          const isUserOwned = rankingResult.source === "user";
          setIsSubmitted(
            isUserOwned
              ? !!rankingResult.data.is_submitted
              : !!rankingResult.is_submitted,
          );
          const transformedData = transformRankingData(rankingResult.data);
          setRankingData(transformedData);
          // Initialize lastSavedTime from API response if available, otherwise from localStorage
          const timestamp =
            rankingResult.data?.updatedAt ||
            rankingResult.data?.updated_at ||
            rankingResult.data?.lastModified ||
            rankingResult.updatedAt ||
            rankingResult.updated_at ||
            rankingResult.lastModified;
          if (timestamp) {
            updateLastSavedTime(new Date(timestamp));
          } else {
            // Try to load from localStorage if API doesn't have timestamp
            const storedTime = loadLastSavedTimeFromStorage(
              type,
              selectedPeriodId,
            );
            if (storedTime) {
              updateLastSavedTime(storedTime);
            }
          }
        } else {
          setIsSubmitted(false);
          setRankingData({ tiers: [] });
        }
        if (consensus) {
          const transformedConsensusData = transformConsensusData(consensus);
          setConsensusData(transformedConsensusData);
        } else {
          setConsensusData({ tiers: [] });
        }
      } finally {
        setLoading(false);
      }
    };

    init();

    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 992);
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      // Cleanup autosave timeout on unmount
      if (autosaveTimeoutRef.current) {
        clearTimeout(autosaveTimeoutRef.current);
      }
    };
  }, []);

  // Ensure consensus on mobile is always view-only
  useEffect(() => {
    if (isConsensusMobile && isEditMode) {
      setIsEditMode(false);
    }
  }, [isConsensusMobile, isEditMode]);

  // Load timestamp from localStorage when period changes (as fallback if API doesn't provide one)
  useEffect(() => {
    if (selectedPeriodId && type && !lastSavedTime) {
      // Only load from localStorage if we don't have a timestamp yet
      // This ensures API timestamps take priority
      const storedTime = loadLastSavedTimeFromStorage(type, selectedPeriodId);
      if (storedTime) {
        updateLastSavedTime(storedTime);
      }
    }
  }, [
    selectedPeriodId,
    type,
    lastSavedTime,
    loadLastSavedTimeFromStorage,
    updateLastSavedTime,
  ]);

  // Countdown timer effect - initializes when we get timeLeftFromAPI and runs countdown
  useEffect(() => {
    // Clear any existing interval
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }

    // Only start countdown if we have a new timeLeftFromAPI value
    if (timeLeftFromAPI) {
      // Parse the initial time string
      const initialTime = parseTimeString(timeLeftFromAPI);
      if (initialTime) {
        // Convert to total seconds and store in ref
        countdownTotalSecondsRef.current = timeToTotalSeconds(initialTime);

        // Set up interval to countdown every second
        countdownIntervalRef.current = setInterval(() => {
          if (
            countdownTotalSecondsRef.current === null ||
            countdownTotalSecondsRef.current <= 0
          ) {
            // Timer reached zero, stop the countdown
            setTimeLeftString("0:00:00:00");
            countdownTotalSecondsRef.current = 0;
            if (countdownIntervalRef.current) {
              clearInterval(countdownIntervalRef.current);
              countdownIntervalRef.current = null;
            }
            return;
          }

          // Decrement total seconds
          countdownTotalSecondsRef.current -= 1;

          // Convert back to time object and format as string
          const timeObj = totalSecondsToTime(countdownTotalSecondsRef.current);
          const formatted = formatTimeString(timeObj);
          setTimeLeftString(formatted);
        }, 1000);
      }
    }

    // Cleanup interval on unmount or when timeLeftFromAPI changes
    return () => {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
    };
  }, [timeLeftFromAPI]);

  // First-time onboarding tutorial for Rank Screen using Intro.js
  useEffect(() => {
    if (loading) return;
    // Wait for edit mode to be enabled before showing arrows indicator
    if (!isEditMode) return;
    try {
      const shown = localStorage.getItem("rankIntroShown");
      if (shown) return;
      // Delay to ensure DOM is fully painted and all elements are rendered
      // Increased delay to allow action buttons to be rendered in edit mode
      const timer = setTimeout(() => {
        const steps = [];

        // 1) Share button (desktop or mobile)
        const shareEl = document.querySelector(
          ".desktop-action-btn.share-btn, .mobile-action-btn.share-btn",
        );
        if (shareEl) {
          steps.push({
            element: shareEl,
            intro: "Share your tier list.",
          });
        }

        // 2) Submit button (desktop or mobile)
        const submitEl = document.querySelector(
          ".desktop-action-btn.submit-btn, .mobile-action-btn.submit-btn, .submit-btn",
        );
        if (submitEl) {
          steps.push({
            element: submitEl,
            intro: "Click here to submit your final tier list.",
          });
        }

        // 3) Archive icon (week selector)
        const archiveEl = document.querySelector(".archive-icon");
        if (archiveEl) {
          steps.push({
            element: archiveEl,
            intro: "Open the week selector to view or rank other weeks.",
          });
        }

        // 4) Player ranks right section (your rankings workspace)
        const myRankSection = document.getElementById("myrank-section");
        if (myRankSection) {
          steps.push({
            element: myRankSection,
            intro:
              "This is your rankings area. Arrange players into tiers here.",
          });
        }

        // 5) Left consensus section
        const consensusEl = document.getElementById("consensus-section");
        if (consensusEl) {
          steps.push({
            element: consensusEl,
            intro:
              "Consensus shows the overall ranking summary from all users.",
          });
        }

        // 6) Drag and drop message - point to player card
        const playerCards = Array.from(
          document.querySelectorAll(".myrank-col .player-card"),
        ).filter((el) => !el.classList.contains("consensus-card"));
        const firstPlayerCard = playerCards[0];
        if (firstPlayerCard) {
          steps.push({
            element: firstPlayerCard,
            intro:
              "Drag and drop any player card to change its position and tier.",
          });
        }

        // 7) Arrows indicator - assign a temporary ID to the first card's arrows and target it
        if (isEditMode) {
          // Prefer arrows within the first non-consensus player card in My Rankings
          const firstCardArrows = firstPlayerCard
            ? firstPlayerCard.querySelector(".action-buttons")
            : null;
          // Fallback: find any arrows container inside My Rankings
          const anyArrows =
            firstCardArrows ||
            document.querySelector(".myrank-col .player-card .action-buttons");
          if (anyArrows) {
            anyArrows.setAttribute("id", "intro-arrows-target");
            steps.push({
              element: "#intro-arrows-target",
              intro: "Use these arrows on each player card to change position.",
            });
          }
        }

        // 8) Unrank tier step temporarily removed per request

        if (steps.length === 0) return;

        const intro = introJs();
        intro.setOptions({
          steps,
          overlayOpacity: 0.5,
          showProgress: true,
          showBullets: false,
          showStepNumbers: true,
          nextLabel: "Next",
          prevLabel: "Back",
          skipLabel: "Skip",
          doneLabel: "Got it!",
          tooltipClass: "rank-intro-tooltip",
          highlightClass: "rank-intro-highlight",
          scrollToElement: true,
          scrollPadding: 50,
        });
        intro.oncomplete(() => {
          localStorage.setItem("rankIntroShown", "1");
        });
        intro.onexit(() => {
          localStorage.setItem("rankIntroShown", "1");
        });
        intro.start();
      }, 800); // Increased delay to ensure DOM is fully rendered and action buttons are visible
      return () => clearTimeout(timer);
    } catch (e) {
      // no-op
    }
  }, [loading, isEditMode]);

  // Ensure edit mode is disabled for archived periods (not current active period)
  useEffect(() => {
    if (!isCurrentActivePeriod && isEditMode) {
      setIsEditMode(false);
    }
  }, [isCurrentActivePeriod, isEditMode]);

  // Restore edit mode when returning to My Rankings on mobile/desktop for current active period
  useEffect(() => {
    if (activeView === "myRankings" && isCurrentActivePeriod) {
      setIsEditMode(true);
    }
  }, [activeView, isCurrentActivePeriod, isDesktop]);

  // Function to refresh ranking data
  const refreshRankingData = async (
    preserveSubmittedState = false,
    periodId = selectedPeriodId,
  ) => {
    console.log("Refreshing ranking data...");
    setLoading(true);

    // Preserve current submitted state if requested
    const previousSubmittedState = isSubmitted;

    // Use the provided periodId or fall back to selectedPeriodId from state
    const periodIdToUse = periodId !== undefined ? periodId : selectedPeriodId;

    // Fetch both ranking and consensus data in parallel
    const [rankingResult, consensusData] = await Promise.all([
      fetchRanking(periodIdToUse),
      fetchConsensus(),
    ]);

    console.log("Fetched data for refresh:", {
      rankingData: rankingResult,
      consensusData,
    });

    if (rankingResult && rankingResult.data) {
      const isUserOwned = rankingResult.source === "user";
      // Only update isSubmitted if we have user-owned data, otherwise preserve previous state
      if (isUserOwned) {
        setIsSubmitted(!!rankingResult.data.is_submitted);
      } else if (preserveSubmittedState) {
        // Preserve the submitted state if explicitly requested (e.g., after submission)
        setIsSubmitted(previousSubmittedState);
      } else {
        // Use is_submitted from the response (at root level for default API)
        setIsSubmitted(!!rankingResult.is_submitted);
      }
      const transformedData = transformRankingData(rankingResult.data);
      console.log("Transformed data for refresh:", transformedData);
      setRankingData(transformedData);
      // Initialize lastSavedTime from API response if available, otherwise from localStorage
      // Check both data level and root level for timestamp
      const timestamp =
        rankingResult.data?.updatedAt ||
        rankingResult.data?.updated_at ||
        rankingResult.data?.lastModified ||
        rankingResult.updatedAt ||
        rankingResult.updated_at ||
        rankingResult.lastModified;
      if (timestamp) {
        updateLastSavedTime(new Date(timestamp), periodIdToUse);
      } else {
        // Try to load from localStorage if API doesn't have timestamp
        const storedTime = loadLastSavedTimeFromStorage(type, periodIdToUse);
        if (storedTime) {
          updateLastSavedTime(storedTime, periodIdToUse);
        }
      }
    } else {
      // Only set to false if we're not preserving the state
      if (!preserveSubmittedState) {
        setIsSubmitted(false);
      }
      setRankingData({ tiers: [] });
    }

    if (consensusData) {
      const transformedConsensusData = transformConsensusData(consensusData);
      console.log(
        "Transformed consensus data for refresh:",
        transformedConsensusData,
      );
      setConsensusData(transformedConsensusData);
    } else {
      setConsensusData({ tiers: [] });
    }

    // Stop loading regardless; error messages will render if any
    setLoading(false);
  };

  // Reorder mode has been removed per new interaction model
  // ---- DnD helpers ----
  // Detect if device supports touch
  const isTouchDevice =
    "ontouchstart" in window || navigator.maxTouchPoints > 0;

  // FIXED: Optimized sensor configuration for smooth desktop and mobile experience
  // - Desktop: Use PointerSensor with minimal distance for instant, precise drag activation
  // - Mobile: Use TouchSensor with delay to allow normal scrolling, drag requires press-and-hold
  // - Both: Include KeyboardSensor for accessibility
  // CRITICAL FIX: Conditionally include PointerSensor to prevent interference with TouchSensor on mobile
  const sensors = useSensors(
    // Touch sensor for mobile - requires press-and-hold to prevent interference with scrolling
    // FIXED: Always include TouchSensor for mobile support
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 200, // FIXED: Reduced to 200ms for faster mobile drag activation while still allowing scrolling
        tolerance: 5, // Reduced tolerance for more responsive touch drag
      },
    }),
    // Pointer sensor for desktop - instant activation for smooth mouse/trackpad experience
    // FIXED: Only include PointerSensor on non-touch devices to prevent interference with TouchSensor
    // On touch devices, PointerSensor can interfere with TouchSensor, causing drag to not work
    ...(isTouchDevice
      ? []
      : [
          useSensor(PointerSensor, {
            activationConstraint: {
              distance: 3, // Very small distance (3px) for instant activation on desktop
              // This ensures drag starts immediately when mouse moves, no lag
            },
          }),
        ]),
    // Keyboard sensor for accessibility (arrow keys, space, enter)
    useSensor(KeyboardSensor),
  );

  // FIXED: Improved collision detection strategy for accurate drop positioning
  // Strategy: Use closestCenter as primary (best for grid/list layouts),
  // pointerWithin as secondary for precise cursor tracking
  // This combination ensures:
  // 1. Accurate placement in grid/list layouts (closestCenter)
  // 2. Precise cursor tracking when hovering directly over items (pointerWithin)
  const customCollisionDetection = useCallback((args) => {
    // First, try pointer-based detection for precise cursor tracking
    // This is especially important for desktop mouse interactions
    const pointerCollisions = pointerWithin(args);
    if (pointerCollisions.length > 0) {
      // If pointer is directly over items, use closest to pointer
      return pointerCollisions.sort((a, b) => {
        const aRect = args.droppableContainers.get(a.id)?.rect.current;
        const bRect = args.droppableContainers.get(b.id)?.rect.current;
        if (!aRect || !bRect) return 0;

        // Calculate distance from pointer to center of each item
        const aCenter = {
          x: aRect.left + aRect.width / 2,
          y: aRect.top + aRect.height / 2,
        };
        const bCenter = {
          x: bRect.left + bRect.width / 2,
          y: bRect.top + bRect.height / 2,
        };

        const aDist = Math.sqrt(
          Math.pow(args.pointerCoordinates.x - aCenter.x, 2) +
            Math.pow(args.pointerCoordinates.y - aCenter.y, 2),
        );
        const bDist = Math.sqrt(
          Math.pow(args.pointerCoordinates.x - bCenter.x, 2) +
            Math.pow(args.pointerCoordinates.y - bCenter.y, 2),
        );

        return aDist - bDist;
      });
    }

    // Fallback to closestCenter - this is the best strategy for grid/list layouts
    // It finds the item whose center is closest to the pointer, which works well
    // for both vertical lists and grid layouts
    return closestCenter(args);
  }, []);

  const getAllTiers = useCallback(
    () => rankingData?.tiers || [],
    [rankingData],
  );

  const getWorkingTier = useCallback(
    (tierId) => {
      const base = (rankingData?.tiers || []).find((t) => t.tierId === tierId);
      return modifiedTiers[tierId] || base;
    },
    [rankingData, modifiedTiers],
  );

  const findTierContaining = useCallback(
    (playerId) => {
      const tiersList = getAllTiers();
      for (let i = 0; i < tiersList.length; i++) {
        const tier = tiersList[i];
        const players = getWorkingTier(tier.tierId)?.players || [];
        const idx = players.findIndex((p) => (p._id || p.id) === playerId);
        if (idx !== -1) {
          return { tierId: tier.tierId, tierIndex: i, index: idx };
        }
      }
      return null;
    },
    [getAllTiers, getWorkingTier],
  );

  const computeDestinationFromOver = useCallback((over) => {
    if (!over) return null;
    const data = over.data?.current || {};
    if (data.type === "player") {
      // For player drops, use the exact index from the data
      return { tierId: data.tierId, index: data.index };
    }
    if (data.type === "end") {
      // For end zone drops, use the index (which is the length, meaning append to end)
      return { tierId: data.tierId, index: data.index };
    }
    return null;
  }, []);

  const onDragStart = useCallback(
    ({ active }) => {
      // Only allow dragging in edit mode and when viewing current active period
      if (!isEditMode || !isCurrentActivePeriod) return;
      dragStateRef.current.isDragging = true;
      dragStateRef.current.lastUpdate = performance.now();

      setActiveId(active.id);
    },
    [isEditMode, isCurrentActivePeriod],
  );

  // FIXED: Adaptive onDragOver optimized for both desktop and mobile
  // Key optimizations:
  // 1. Adaptive throttling - faster for mobile (16ms), slower for desktop (40ms) to prevent flickering
  // 2. Adaptive debouncing - immediate on mobile, debounced on desktop for index changes
  // 3. Batch all state updates in a single RAF call
  // 4. Use refs to track changes and prevent unnecessary state updates
  const onDragOver = useCallback(
    ({ over, active }) => {
      // Only allow drag over in edit mode, when viewing current active period, and when dragging
      if (
        !isEditMode ||
        !isCurrentActivePeriod ||
        !dragStateRef.current.isDragging
      )
        return;

      const now = performance.now();
      // FIXED: Adaptive throttling - faster for mobile, slower for desktop
      // Mobile needs faster updates (16ms) for smooth touch interactions
      // Desktop can use slower updates (40ms) to prevent flickering when moving between tiers
      const throttleDelay = isTouchDevice ? 16 : 40;
      if (now - dragStateRef.current.lastUpdate < throttleDelay) {
        return;
      }
      dragStateRef.current.lastUpdate = now;

      // FIXED: Batch all state updates in a single RAF call to prevent flickering
      // Cancel any pending updates to ensure only the latest state is applied
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);

      rafIdRef.current = requestAnimationFrame(() => {
        const nextOverId = over?.id || null;
        const dest = computeDestinationFromOver(over);
        const nextProjected = dest
          ? { tierId: dest.tierId, index: dest.index }
          : null;

        // FIXED: Only update overId if it actually changed
        const overIdChanged = lastOverIdRef.current !== nextOverId;
        if (overIdChanged) {
          lastOverIdRef.current = nextOverId;
          setOverId(nextOverId);
        }

        // FIXED: Adaptive debouncing - immediate on mobile, debounced on desktop
        // Mobile: Immediate updates for smooth touch interactions
        // Desktop: Debounced updates to prevent flickering when moving between tiers
        const prev = lastProjectedRef.current;
        const tierChanged =
          !prev || !nextProjected || prev.tierId !== nextProjected.tierId;
        const indexChanged =
          prev &&
          nextProjected &&
          prev.tierId === nextProjected.tierId &&
          prev.index !== nextProjected.index;

        // If tier changed, update immediately but clear any pending index updates
        if (tierChanged) {
          if (tierChangeTimeoutRef.current) {
            clearTimeout(tierChangeTimeoutRef.current);
            tierChangeTimeoutRef.current = null;
          }
          lastProjectedRef.current = nextProjected;
          setProjected(nextProjected);
          lastTierRef.current = nextProjected?.tierId || null;
        }
        // If only index changed within same tier
        else if (indexChanged) {
          if (tierChangeTimeoutRef.current) {
            clearTimeout(tierChangeTimeoutRef.current);
          }

          // FIXED: Adaptive debouncing - immediate on mobile, debounced on desktop
          if (isTouchDevice) {
            // Mobile: Update immediately for smooth touch interactions
            lastProjectedRef.current = nextProjected;
            setProjected(nextProjected);
          } else {
            // Desktop: Small debounce (10ms) for index changes to prevent flickering
            tierChangeTimeoutRef.current = setTimeout(() => {
              lastProjectedRef.current = nextProjected;
              setProjected(nextProjected);
              tierChangeTimeoutRef.current = null;
            }, 10);
          }
        }
      });
    },
    [
      computeDestinationFromOver,
      isEditMode,
      isCurrentActivePeriod,
      isTouchDevice,
    ],
  );

  const onDragCancel = useCallback(() => {
    dragStateRef.current.isDragging = false;
    dragStateRef.current.lastUpdate = 0;
    setActiveId(null);
    setOverId(null);
    setProjected(null);
    lastOverIdRef.current = null;
    lastProjectedRef.current = null;
    lastTierRef.current = null;
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = 0;
    }
    if (tierChangeTimeoutRef.current) {
      clearTimeout(tierChangeTimeoutRef.current);
      tierChangeTimeoutRef.current = null;
    }
  }, []);

  // Get current tier data (either modified or original)
  const getCurrentTierData = (tierId) => {
    return (
      modifiedTiers[tierId] ||
      rankingData?.tiers?.find((t) => t.tierId === tierId)
    );
  };

  // Build payload for API from a prospective modified state
  const buildSubmitPayload = (nextModifiedTiers, submittedFlag) => {
    const currentTiers = rankingData?.tiers || [];
    let globalPosition = 1;
    const tiersToSubmit = currentTiers
      // Exclude the Unrank Players tier from submission
      .filter((tier) => !tier.isUnranked && tier.tierId !== "unrank")
      .map((tier) => {
        const modifiedTier = nextModifiedTiers[tier.tierId] || tier;
        const tierPlayers = (modifiedTier.players || []).map(
          (player, index) => ({
            playerId: player._id,
            position: globalPosition + index,
          }),
        );
        globalPosition += (modifiedTier.players || []).length;
        return {
          tierId: tier.tierId,
          players: tierPlayers,
        };
      });
    return {
      time_period_id: selectedPeriodId,
      tiers: tiersToSubmit,
      is_submitted: submittedFlag,
    };
  };

  // Autosave (is_submitted: false) on any change
  const autosaveRanking = async (nextModifiedTiers) => {
    try {
      // Do not autosave while viewing archived periods
      if (!isCurrentActivePeriod) return;
      const submitData = buildSubmitPayload(nextModifiedTiers, isSubmitted);
      const response = await Post(apis.qb_players_create_rank, submitData);

      // Update last saved time immediately after successful API call
      // This ensures the timestamp updates dynamically like Google Sheets
      // Also persist to localStorage so it survives page reloads
      updateLastSavedTime(new Date());
    } catch (e) {
      console.error("Autosave failed:", e);
      // Don't update timestamp on error
    }
  };

  // Debounced autosave function to prevent excessive API calls
  const debouncedAutosave = useCallback(
    (nextModifiedTiers) => {
      // Clear any existing timeout
      if (autosaveTimeoutRef.current) {
        clearTimeout(autosaveTimeoutRef.current);
      }

      // Set new timeout for autosave
      autosaveTimeoutRef.current = setTimeout(async () => {
        try {
          // Do not autosave while viewing archived periods
          if (!isCurrentActivePeriod) return;
          const currentTiers = rankingData?.tiers || [];
          let globalPosition = 1;
          const tiersToSubmit = currentTiers
            // Exclude the Unrank Players tier from submission
            .filter((tier) => !tier.isUnranked && tier.tierId !== "unrank")
            .map((tier) => {
              const modifiedTier = nextModifiedTiers[tier.tierId] || tier;
              const tierPlayers = (modifiedTier.players || []).map(
                (player, index) => ({
                  playerId: player._id,
                  position: globalPosition + index,
                }),
              );
              globalPosition += (modifiedTier.players || []).length;
              return {
                tierId: tier.tierId,
                players: tierPlayers,
              };
            });
          const submitData = {
            time_period_id: selectedPeriodId,
            tiers: tiersToSubmit,
            is_submitted: isSubmitted,
          };
          const response = await Post(apis.qb_players_create_rank, submitData);

          // Update last saved time immediately after successful API call
          // This ensures the timestamp updates dynamically like Google Sheets
          // Also persist to localStorage so it survives page reloads
          updateLastSavedTime(new Date());
        } catch (e) {
          console.error("Autosave failed:", e);
          // Don't update timestamp on error
        }
      }, 300);
    },
    [
      isCurrentActivePeriod,
      isSubmitted,
      rankingData,
      selectedPeriodId,
      updateLastSavedTime,
    ],
  );

  // FIXED: Improved onDragEnd using arrayMove utility for accurate, reliable array reordering
  // Key improvements:
  // 1. Uses arrayMove from @dnd-kit/sortable - handles all edge cases correctly
  // 2. Eliminates manual index adjustment logic that was error-prone
  // 3. Properly handles both same-tier and cross-tier moves
  // 4. Ensures accurate drop positioning without off-by-one errors
  const onDragEnd = useCallback(
    (event) => {
      // Only allow drag end in edit mode and when viewing current active period
      if (!isEditMode || !isCurrentActivePeriod) return;

      dragStateRef.current.isDragging = false;
      dragStateRef.current.lastUpdate = 0;

      const { active, over } = event;
      const source = findTierContaining(active.id);
      const destination = computeDestinationFromOver(over);

      // Clean up drag state immediately
      setActiveId(null);
      setOverId(null);
      setProjected(null);
      lastOverIdRef.current = null;
      lastProjectedRef.current = null;
      lastTierRef.current = null;
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
      if (tierChangeTimeoutRef.current) {
        clearTimeout(tierChangeTimeoutRef.current);
        tierChangeTimeoutRef.current = null;
      }

      // Early returns for invalid drags
      if (!over || !source || !destination) return;
      if (
        source.tierId === destination.tierId &&
        source.index === destination.index
      )
        return;
      if (destination.tierId === "unrank" && source.tierId !== "unrank") return;

      // FIXED: Use arrayMove utility for accurate, reliable array reordering
      // This eliminates the error-prone manual index adjustment logic
      setModifiedTiers((prev) => {
        const tiersBase = rankingData?.tiers || [];
        const copyById = new Map();

        // Create deep copies of affected tiers only
        tiersBase.forEach((t) => {
          const working = prev[t.tierId] || t;
          copyById.set(t.tierId, {
            ...working,
            players: [...(working.players || [])],
          });
        });

        const sourceTier = copyById.get(source.tierId);
        if (!sourceTier || !sourceTier.players[source.index]) return prev;

        // Handle same-tier moves using arrayMove (handles all edge cases correctly)
        if (source.tierId === destination.tierId) {
          const newPlayers = arrayMove(
            sourceTier.players,
            source.index,
            destination.index,
          );

          const next = { ...prev };
          next[source.tierId] = {
            ...sourceTier,
            players: newPlayers,
            playerCount: newPlayers.length,
          };

          // Update timestamp immediately when changes are made
          updateLastSavedTime(new Date());
          debouncedAutosave(next);
          return next;
        }

        // Handle cross-tier moves
        const [moved] = sourceTier.players.splice(source.index, 1);
        const destTier = copyById.get(destination.tierId);
        if (!destTier) return prev;

        // FIXED: Use arrayMove for inserting into destination tier
        // This ensures correct positioning even when moving between tiers
        const destPlayers = [...destTier.players];
        // Insert at the correct index
        destPlayers.splice(destination.index, 0, moved);

        // Create new state object with only changed tiers
        const next = { ...prev };
        next[source.tierId] = {
          ...sourceTier,
          playerCount: sourceTier.players.length,
        };
        next[destination.tierId] = {
          ...destTier,
          players: destPlayers,
          playerCount: destPlayers.length,
        };

        // Update timestamp immediately when changes are made
        updateLastSavedTime(new Date());
        // Use debounced autosave to prevent excessive API calls
        debouncedAutosave(next);

        return next;
      });
    },
    [
      findTierContaining,
      computeDestinationFromOver,
      rankingData,
      isEditMode,
      isCurrentActivePeriod,
      debouncedAutosave,
      updateLastSavedTime,
    ],
  );

  // Move player up within a tier (only in edit mode and current active period)
  const movePlayerUp = (tierId, playerIndex) => {
    if (!isEditMode || !isCurrentActivePeriod) return; // Don't allow moving in view mode or archived periods
    if (playerIndex === 0) return; // Can't move first player up

    const currentTier = getCurrentTierData(tierId);
    if (!currentTier || !currentTier.players) return;

    const newPlayers = [...currentTier.players];
    [newPlayers[playerIndex - 1], newPlayers[playerIndex]] = [
      newPlayers[playerIndex],
      newPlayers[playerIndex - 1],
    ];

    const next = {
      ...modifiedTiers,
      [tierId]: {
        ...currentTier,
        players: newPlayers,
        playerCount: newPlayers.length,
      },
    };
    setModifiedTiers(next);
    // Update timestamp immediately when changes are made
    updateLastSavedTime(new Date());
    debouncedAutosave(next);
  };

  // Move player down within a tier (only in edit mode and current active period)
  const movePlayerDown = (tierId, playerIndex) => {
    if (!isEditMode || !isCurrentActivePeriod) return; // Don't allow moving in view mode or archived periods
    const currentTier = getCurrentTierData(tierId);
    if (!currentTier || !currentTier.players) return;

    if (playerIndex === currentTier.players.length - 1) return; // Can't move last player down

    const newPlayers = [...currentTier.players];
    [newPlayers[playerIndex], newPlayers[playerIndex + 1]] = [
      newPlayers[playerIndex + 1],
      newPlayers[playerIndex],
    ];

    const next = {
      ...modifiedTiers,
      [tierId]: {
        ...currentTier,
        players: newPlayers,
        playerCount: newPlayers.length,
      },
    };
    setModifiedTiers(next);
    // Update timestamp immediately when changes are made
    updateLastSavedTime(new Date());
    debouncedAutosave(next);
  };

  // Move player to previous tier (only in edit mode and current active period)
  const movePlayerToPreviousTier = (currentTierId, playerIndex) => {
    if (!isEditMode || !isCurrentActivePeriod) return; // Don't allow moving in view mode or archived periods
    const currentTier = getCurrentTierData(currentTierId);
    if (
      !currentTier ||
      !currentTier.players ||
      playerIndex >= currentTier.players.length
    )
      return;

    const allTiers = rankingData?.tiers || [];
    const currentTierIndex = allTiers.findIndex(
      (t) => t.tierId === currentTierId,
    );
    if (currentTierIndex <= 0) return; // Can't move to previous tier if this is the first tier

    const previousTierId = allTiers[currentTierIndex - 1].tierId;
    const previousTier = getCurrentTierData(previousTierId);

    // Remove player from current tier
    const playerToMove = currentTier.players[playerIndex];
    const newCurrentTierPlayers = currentTier.players.filter(
      (_, index) => index !== playerIndex,
    );

    // Add player to bottom of previous tier
    const newPreviousTierPlayers = [
      ...(previousTier?.players || []),
      playerToMove,
    ];

    const next = {
      ...modifiedTiers,
      [currentTierId]: {
        ...currentTier,
        players: newCurrentTierPlayers,
        playerCount: newCurrentTierPlayers.length,
      },
      [previousTierId]: {
        ...previousTier,
        players: newPreviousTierPlayers,
        playerCount: newPreviousTierPlayers.length,
      },
    };
    setModifiedTiers(next);
    // Update timestamp immediately when changes are made
    updateLastSavedTime(new Date());
    debouncedAutosave(next);
  };

  // Move player to next tier (only in edit mode and current active period)
  const movePlayerToNextTier = (currentTierId, playerIndex) => {
    if (!isEditMode || !isCurrentActivePeriod) return; // Don't allow moving in view mode or archived periods
    const currentTier = getCurrentTierData(currentTierId);
    if (
      !currentTier ||
      !currentTier.players ||
      playerIndex >= currentTier.players.length
    )
      return;

    const allTiers = rankingData?.tiers || [];
    const currentTierIndex = allTiers.findIndex(
      (t) => t.tierId === currentTierId,
    );
    if (currentTierIndex >= allTiers.length - 1) return; // Can't move to next tier if this is the last tier

    const nextTierId = allTiers[currentTierIndex + 1].tierId;
    // Prevent moving into Unrank Players from other tiers
    if (nextTierId === "unrank" && currentTierId !== "unrank") return;
    const nextTier = getCurrentTierData(nextTierId);

    // Remove player from current tier
    const playerToMove = currentTier.players[playerIndex];
    const newCurrentTierPlayers = currentTier.players.filter(
      (_, index) => index !== playerIndex,
    );

    // Add player to TOP of next tier
    const newNextTierPlayers = [playerToMove, ...(nextTier?.players || [])];

    const next = {
      ...modifiedTiers,
      [currentTierId]: {
        ...currentTier,
        players: newCurrentTierPlayers,
        playerCount: newCurrentTierPlayers.length,
      },
      [nextTierId]: {
        ...nextTier,
        players: newNextTierPlayers,
        playerCount: newNextTierPlayers.length,
      },
    };
    setModifiedTiers(next);
    // Update timestamp immediately when changes are made
    updateLastSavedTime(new Date());
    debouncedAutosave(next);
  };

  // Check if there are any changes to submit
  const hasChanges = () => {
    return Object.keys(modifiedTiers).length > 0;
  };

  // Reset all changes
  const resetChanges = () => {
    setModifiedTiers({});
  };

  // Handle mode change
  const handleModeChange = (newMode) => {
    // Preserve edits when switching to view so user can submit
    setIsEditMode(newMode === "edit");
  };

  // Handle share functionality
  const handleShare = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const shareData = getShareData();
    if (shareData.rankings && shareData.rankings.length > 0) {
      setShowShareModal(true);
    } else {
      window.showToast("No rankings to share", "warning", 3000);
    }
  };

  // Handle info button click
  const handleInfoClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setShowInfoTooltip(true);
  };

  // Prepare share data for the modal
  const getShareData = () => {
    const currentTiers = rankingData?.tiers || [];
    // author handle from localStorage user
    let authorHandle = "";
    try {
      const raw = localStorage.getItem("user");
      if (raw) {
        const u = JSON.parse(raw);
        const base = u?.username || u?.name || u?.email || "you";
        const uname = typeof base === "string" ? base : "you";
        const simple = uname.includes("@") ? uname.split("@")[0] : uname;
        authorHandle = `@${String(simple).replace(/\s+/g, "").toLowerCase()}`;
      }
    } catch (_) {}

    // compact period label, prefer selected period's label (e.g., Week 9 2025)
    // Find the selected period from timePeriods array based on selectedPeriodId
    const selectedPeriod = selectedPeriodId
      ? timePeriods.find((p) => p._id === selectedPeriodId)
      : null;
    const periodLabel =
      selectedPeriod?.label || activePeriodData?.label || "Current Week";

    // build flattened order with positions and consensus numbers
    const flatPlayers = [];
    let pos = 1;
    currentTiers.forEach((t) => {
      (t.players || []).forEach((p) => {
        // Parse consensus as float to preserve decimal values
        const consensusStr = String(p.consensus || "").trim();
        let consensusNum = null;
        if (consensusStr) {
          // Try to parse as float first, then as integer
          const parsed = parseFloat(consensusStr.replace(/[^0-9.]/g, ""));
          if (!isNaN(parsed) && isFinite(parsed)) {
            consensusNum = parsed;
          }
        }
        flatPlayers.push({
          id: p._id || p.id,
          name: p.name,
          lastName: (p.name || "").split(" ").slice(-1)[0],
          team: p.team,
          image: p.image,
          consensus: consensusNum,
          position: pos,
          tierName: t.tierName || "",
        });
        pos += 1;
      });
    });

    // compute hottest take among ALL players with max |position - consensus|
    // Find the player with the biggest difference between their rank and consensus rank
    let hottest = null;
    flatPlayers.forEach((p) => {
      if (typeof p.consensus === "number" && p.consensus > 0) {
        const diff = Math.abs(p.position - p.consensus);
        if (!hottest || diff > hottest.diff) {
          hottest = { ...p, diff };
        }
      }
    });

    // Limit topPlayers to first 16 for display in the share card grid
    const numTop = 16;
    const topPlayers = flatPlayers.slice(0, numTop);

    return {
      authorHandle,
      periodLabel,
      topPlayers,
      hottestTake: hottest,
      rankings: currentTiers.map((tier) => ({
        tierName: tier.tierName,
        players:
          tier.players?.map((player) => ({
            name: player.name,
            team: player.team,
            image: player.image,
            consensus: player.consensus,
          })) || [],
      })),
    };
  };

  // Submit ranking changes
  const submitRanking = async () => {
    if (!hasChanges()) {
      console.log("No changes to submit");
      return;
    }

    try {
      setSubmitting(true);
      const submitData = buildSubmitPayload(modifiedTiers, true);
      console.log("Submitting ranking data:", submitData);
      const response = await Post(apis.qb_players_create_rank, submitData);

      if (response && response.status) {
        setModifiedTiers({});
        setIsSubmitted(true);

        // Update last saved time immediately after successful submission
        // Also persist to localStorage so it survives page reloads
        updateLastSavedTime(new Date());

        // Add a small delay to ensure the server has processed the data
        // Preserve isSubmitted state after refresh
        setTimeout(async () => {
          await refreshRankingData(true);
        }, 1000);

        // Show success message with QB count
        if (window.showToast) {
          const totalQBs = (rankingData?.tiers || []).reduce((total, tier) => {
            const workingTier = modifiedTiers[tier.tierId] || tier;
            return total + (workingTier.players?.length || 0);
          }, 0);
          window.showToast(
            `You have entered the ${totalQBs} QB Tiers! They will be submitted in whatever order you have them when the window closes`,
            "success",
            5000,
          );
        }
      } else {
        throw new Error(response?.message || "Failed to submit ranking");
      }
    } catch (error) {
      console.error("Error submitting ranking:", error);
      if (window.showToast) {
        window.showToast(`${error.message || "Unknown error"}`, "error", 5000);
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Get consensus tiers data (no local fallback)
  const consensusTiers = consensusData?.tiers || [];

  // Handle returning to current active period
  const handleReturnToCurrentPeriod = () => {
    if (originalActivePeriodId) {
      setSelectedPeriodId(originalActivePeriodId);
      setShowMonthPopup(false);
    }
  };

  const handleTabChange = (tab) => {
    if (tab === "features") {
      navigate("/");
      return;
    }
    setActiveTab(tab);
  };

  // Optimized PlayerCard with better memoization and stable props
  const PlayerCard = React.memo(
    ({
      player,
      tier,
      tierId,
      playerIndex,
      totalPlayers,
      attributes,
      listeners,
      isDragging,
      positionNumber,
    }) => {
      const totalTiers = rankingData?.tiers?.length || 0;
      const isTop = playerIndex === 0;
      const isBottom = playerIndex === totalPlayers - 1;
      const hasPrevTier = tier > 1;
      // Disable moving down into Unrank Players from ranked tiers
      const allTiers = rankingData?.tiers || [];
      const thisTierIdx = allTiers.findIndex((t) => t.tierId === tierId);
      const nextIsUnrank =
        thisTierIdx > -1 &&
        thisTierIdx < allTiers.length - 1 &&
        allTiers[thisTierIdx + 1]?.tierId === "unrank";
      const hasNextTier =
        tier < totalTiers && !(nextIsUnrank && tierId !== "unrank");

      // Only show arrows when viewing current active period (week)
      // Arrows should be hidden/disabled for archived weeks
      const showArrows = isCurrentActivePeriod;

      // Keep arrows visible after submit, but disable actions when not in edit mode or not in current period
      const canMoveUp =
        showArrows && isEditMode && (playerIndex > 0 || hasPrevTier);
      const canMoveDown =
        showArrows &&
        isEditMode &&
        (playerIndex < totalPlayers - 1 || hasNextTier);

      // Simple click handlers for arrow buttons
      const handleUpClick = () => {
        if (!isEditMode) return;
        if (isTop && hasPrevTier) {
          // If at top of tier and there's a previous tier, move to previous tier
          movePlayerToPreviousTier(tierId, playerIndex);
        } else if (playerIndex > 0) {
          // Otherwise, move within same tier
          movePlayerUp(tierId, playerIndex);
        }
      };

      const handleDownClick = () => {
        if (!isEditMode) return;
        if (isBottom && hasNextTier) {
          // If at bottom of tier and there's a next tier, move to next tier
          movePlayerToNextTier(tierId, playerIndex);
        } else if (playerIndex < totalPlayers - 1) {
          // Otherwise, move within same tier
          movePlayerDown(tierId, playerIndex);
        }
      };

      return (
        <div
          className={`player-card ${isDragging ? "dnd-dragging" : ""}`}
          {...attributes}
          {...listeners}
          style={isDragging ? { willChange: "transform" } : undefined}
        >
          {/* Mobile-only global position label (hidden for Unrank tier) */}
          {tierId !== "unrank" && (
            <div className="player-position">#{positionNumber}</div>
          )}
          <div className="player-avatar-lft">
            <div className="player-avatar">
              {player.image ? (
                <img
                  src={player.image}
                  alt={player.name}
                  className="avatar-img"
                  style={{ objectFit: "cover" }}
                />
              ) : (
                <div className="avatar-placeholder"></div>
              )}
            </div>
            <div className="player-info">
              <div className="players-name">{player.name}</div>
              <div className="player-team">
                <span className="team-abbr">{player.team}</span>
                <span
                  className="team-indicator team-indicator--split"
                  style={{
                    background: `linear-gradient(90deg, ${player.color1} 50%, ${player.color2} 50%)`,
                  }}
                ></span>
              </div>
            </div>
          </div>
          <div className="player-actions">
            <div className="consensus-score">
              Consensus {formatConsensus(player.consensus)}
            </div>
            {showArrows && (
              <div className="action-buttons">
                <button
                  type="button"
                  className="action-btn"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleUpClick();
                  }}
                  disabled={!canMoveUp}
                  style={{
                    opacity: canMoveUp ? 1 : 0.3,
                    cursor: canMoveUp ? "pointer" : "not-allowed",
                  }}
                  title={
                    canMoveUp
                      ? isTop
                        ? hasPrevTier
                          ? "Click to move to previous tier"
                          : "Topmost"
                        : "Click to move up"
                      : "Disabled"
                  }
                >
                  <FaArrowUp />
                </button>
                <button
                  type="button"
                  className="action-btn"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleDownClick();
                  }}
                  disabled={!canMoveDown}
                  style={{
                    opacity: canMoveDown ? 1 : 0.3,
                    cursor: canMoveDown ? "pointer" : "not-allowed",
                  }}
                  title={
                    canMoveDown
                      ? isBottom
                        ? hasNextTier
                          ? "Click to move to next tier"
                          : "Bottommost"
                        : "Click to move down"
                      : "Disabled"
                  }
                >
                  <FaArrowDown />
                </button>
              </div>
            )}
          </div>
        </div>
      );
    },
    (prevProps, nextProps) => {
      // Custom comparison function for better memoization
      return (
        prevProps.player._id === nextProps.player._id &&
        prevProps.playerIndex === nextProps.playerIndex &&
        prevProps.tierId === nextProps.tierId &&
        prevProps.isDragging === nextProps.isDragging &&
        prevProps.positionNumber === nextProps.positionNumber &&
        prevProps.totalPlayers === nextProps.totalPlayers
      );
    },
  );

  // FIXED: Optimized SortablePlayer with anti-flickering improvements and mobile support
  // Key improvements:
  // 1. Instant opacity change (no transition) to prevent flickering
  // 2. Completely disable transitions during drag for smooth movement
  // 3. Proper will-change optimization for performance
  // 4. Use transform3d for hardware acceleration
  // 5. Mobile-optimized opacity for better touch feedback
  const SortablePlayer = React.memo(
    ({ player, tierNumber, tierId, index, totalPlayers }) => {
      const playerId = player._id || player.id;
      const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
      } = useSortable({
        id: playerId,
        data: { type: "player", tierId, index },
      });

      // FIXED: Anti-flickering visual handling during drag with mobile optimization
      // - Instant opacity change (no CSS transition) prevents flickering
      // - Transform handles movement smoothly
      // - DragOverlay provides main visual feedback
      // - Mobile: Slightly higher opacity (0.3) for better touch visibility
      // - Desktop: Lower opacity (0.2) to reduce visual distraction
      const style = {
        transform: CSS.Transform.toString(transform),
        // FIXED: Completely disable all transitions during drag to prevent flickering
        // Only enable transitions when NOT dragging for smooth rearrangement animations
        transition: isDragging ? "none" : transition || undefined,
        // FIXED: Optimize will-change only during drag for better performance
        willChange: isDragging ? "transform" : "auto",
        // FIXED: Adaptive opacity - slightly higher on mobile for better touch feedback
        opacity: isDragging ? (isTouchDevice ? 0.3 : 0.2) : 1,
        // Keep visibility visible to maintain layout space
        visibility: "visible",
        // FIXED: Disable pointer events during drag
        pointerEvents: isDragging ? "none" : "auto",
        // FIXED: Force hardware acceleration for smooth transforms (especially important on mobile)
        transformStyle: "preserve-3d",
      };

      return (
        <div ref={setNodeRef} style={style}>
          <PlayerCard
            key={playerId}
            player={player}
            tier={tierNumber}
            tierId={tierId}
            playerIndex={index}
            totalPlayers={totalPlayers}
            attributes={attributes}
            listeners={listeners}
            isDragging={isDragging}
            positionNumber={player.__positionNumber}
          />
        </div>
      );
    },
    (prevProps, nextProps) => {
      // Memoize based on key props to prevent unnecessary re-renders
      return (
        prevProps.player._id === nextProps.player._id &&
        prevProps.index === nextProps.index &&
        prevProps.tierId === nextProps.tierId &&
        prevProps.totalPlayers === nextProps.totalPlayers
      );
    },
  );

  const TierDroppableEnd = ({ tierId, index }) => {
    const { setNodeRef, isOver } = useDroppable({
      id: `${tierId}-end`,
      data: { type: "end", tierId, index },
    });
    return (
      <div
        ref={setNodeRef}
        className={`dnd-endzone ${isOver ? "dnd-over" : ""}`}
      ></div>
    );
  };

  const ConsensusPlayerCard = ({ key, player, positionNumber }) => (
    <div className="player-card consensus-card" key={key}>
      <div className="player-avatar-lft">
        <div className="player-avatar">
          {player.image ? (
            <img
              src={player.image}
              alt={player.name}
              className="avatar-img"
              style={{ objectFit: "cover" }}
            />
          ) : (
            <div className="avatar-placeholder"></div>
          )}
        </div>
        <div className="player-info">
          <div className="players-name">{player.name}</div>
          <div className="player-team">
            <span className="team-abbr">{player.team}</span>
            <span
              className="team-indicator team-indicator--split"
              style={{
                background: `linear-gradient(90deg, ${player.color1} 50%, ${player.color2} 50%)`,
              }}
            ></span>
            <span className="player-rank">#{positionNumber}</span>
          </div>
        </div>
      </div>
      <div className="player-actions">
        <div className="consensus-score">
          Consensus {formatConsensus(player.consensus)}
        </div>
      </div>
    </div>
  );

  // FIXED: Ultra-optimized TierSection to prevent flickering when moving between tiers
  // Key optimizations:
  // 1. Memoize projected check to prevent unnecessary recalculations
  // 2. Only show insertion indicator when actually needed
  // 3. Stable item IDs to prevent SortableContext from re-initializing
  const TierSection = React.memo(
    ({ tierNumber, tierName, players, tierColor, tierId }) => {
      const currentPlayers = modifiedTiers[tierId]?.players || players;
      const items = useMemo(
        () => (currentPlayers || []).map((p) => p._id || p.id),
        [currentPlayers],
      );

      // FIXED: Memoize projected check to prevent unnecessary re-renders
      // Only check if this tier is the projected destination
      // This prevents all tier sections from re-rendering when projected changes
      const projectedTierId = projected?.tierId;
      const projectedIndex = projected?.index;

      const isProjectedHere = useMemo(() => {
        return projectedTierId === tierId;
      }, [projectedTierId, tierId]); // Only depend on tierId, not entire projected object

      // FIXED: Only calculate insertion index when this tier is the target
      // This prevents unnecessary calculations for tiers that aren't the target
      const insertionIndex = useMemo(() => {
        if (!isProjectedHere) return -1;
        return projectedIndex ?? -1;
      }, [isProjectedHere, projectedIndex]); // Only depend on index, not entire projected object

      // Memoize running index calculation to prevent recalculation on every render
      const runningStart = useMemo(() => {
        const tiersForCount = rankingData?.tiers || [];
        const tierIndexInAll = tiersForCount.findIndex(
          (t) => t.tierId === tierId,
        );
        if (tierIndexInAll === -1) return 0;

        let start = 0;
        for (let i = 0; i < tierIndexInAll; i++) {
          const baseTier = tiersForCount[i];
          const workingTier = modifiedTiers[baseTier.tierId] || baseTier;
          start += (workingTier.players || []).length;
        }
        return start;
      }, [tierId, rankingData?.tiers, modifiedTiers]);

      return (
        <div
          className={`tier-section ${isProjectedHere ? "dnd-tier-target" : ""}`}
          id={tierId === "unrank" ? "unrank-tier-section" : undefined}
        >
          <div className="tier-header" style={{ background: tierColor }}>
            <span className="tier-number">Tier {tierNumber}</span>
            <span className="tier-name">{tierName?.toUpperCase()}</span>
          </div>
          <div className="players-list">
            <SortableContext items={items} strategy={rectSortingStrategy}>
              {currentPlayers && currentPlayers.length > 0 ? (
                currentPlayers.map((player, index) => (
                  <React.Fragment key={player._id || player.id}>
                    {insertionIndex === index && (
                      <div className="dnd-insert-indicator" />
                    )}
                    <SortablePlayer
                      player={{
                        ...player,
                        __positionNumber: runningStart + index + 1,
                      }}
                      tierNumber={tierNumber}
                      tierId={tierId}
                      index={index}
                      totalPlayers={currentPlayers.length}
                    />
                  </React.Fragment>
                ))
              ) : (
                <div
                  style={{
                    padding: "20px",
                    textAlign: "center",
                    color: "#666",
                  }}
                >
                  No players in this tier
                </div>
              )}
              {insertionIndex === (currentPlayers?.length || 0) && (
                <div className="dnd-insert-indicator" />
              )}
              <TierDroppableEnd
                tierId={tierId}
                index={currentPlayers?.length || 0}
              />
            </SortableContext>
          </div>
        </div>
      );
    },
    (prevProps, nextProps) => {
      // FIXED: Enhanced comparison to prevent unnecessary re-renders when moving between tiers
      // Only re-render if tier data actually changed
      const prevPlayers = prevProps.players || [];
      const nextPlayers = nextProps.players || [];

      // Check if players array changed
      const playersChanged =
        prevPlayers.length !== nextPlayers.length ||
        !prevPlayers.every(
          (p, i) =>
            (p._id || p.id) === (nextPlayers[i]?._id || nextPlayers[i]?.id),
        );

      // Only re-render if essential props changed
      // Note: projected state changes will still trigger re-renders, but this minimizes them
      return (
        prevProps.tierId === nextProps.tierId &&
        prevProps.tierNumber === nextProps.tierNumber &&
        prevProps.tierColor === nextProps.tierColor &&
        prevProps.tierName === nextProps.tierName &&
        !playersChanged
      );
    },
  );

  const ConsensusTierSection = ({
    tierNumber,
    tierName,
    players,
    tierColor,
    playerCount,
    runningStart,
  }) => (
    <div className="tier-section">
      <div className="tier-header" style={{ background: tierColor }}>
        <div className="tier-info">
          <span className="tier-number">Tier {tierNumber}</span>
          <span className="tier-name">{tierName?.toUpperCase()}</span>
        </div>
        <span className="player-count">{playerCount}</span>
      </div>
      <div className="players-list">
        {players && players.length > 0 ? (
          players.map((player, index) => (
            <ConsensusPlayerCard
              key={player._id || index}
              player={player}
              positionNumber={runningStart + index + 1}
            />
          ))
        ) : (
          <div style={{ padding: "20px", textAlign: "center", color: "#666" }}>
            No players in this tier
          </div>
        )}
      </div>
    </div>
  );

  const AverageSeparator = () => (
    <div className="average-separator">
      <div className="average-separator-line"></div>
      <span className="average-separator-text">Average</span>
      <div className="average-separator-line"></div>
    </div>
  );

  // FIXED: Anti-flickering drag overlay - optimized to prevent flickering
  // IMPORTANT: Must match PlayerCard structure exactly for consistent dimensions and accurate placement
  // Key optimizations:
  // 1. Simple function component that only renders when activeId changes
  // 2. No transitions or animations that could cause visual glitches
  // 3. Stable rendering structure
  const ActiveOverlay = () => {
    if (!activeId) return null;
    const src = findTierContaining(activeId);
    if (!src) return null;
    const tier =
      modifiedTiers[src.tierId] ||
      rankingData?.tiers?.find((t) => t.tierId === src.tierId);
    const player = tier?.players?.[src.index];
    if (!player) return null;

    // Render exact same structure as PlayerCard to ensure dimensions match perfectly
    // This is critical for accurate collision detection and placement
    return (
      <div className="player-card overlay">
        {/* Position number - must match PlayerCard structure */}
        {src.tierId !== "unrank" && player.__positionNumber && (
          <div className="player-position">#{player.__positionNumber}</div>
        )}
        <div className="player-avatar-lft">
          <div className="player-avatar">
            {player.image ? (
              <img
                src={player.image}
                alt={player.name}
                className="avatar-img"
                style={{ objectFit: "cover" }}
              />
            ) : (
              <div className="avatar-placeholder"></div>
            )}
          </div>
          <div className="player-info">
            <div className="players-name">{player.name}</div>
            <div className="player-team">
              <span className="team-abbr">{player.team}</span>
              <span
                className="team-indicator team-indicator--split"
                style={{
                  background: `linear-gradient(90deg, ${player.color1} 50%, ${player.color2} 50%)`,
                }}
              ></span>
            </div>
          </div>
        </div>
        <div className="player-actions">
          <div className="consensus-score">
            Consensus {formatConsensus(player.consensus)}
          </div>
        </div>
      </div>
    );
  };

  // Show loading state
  if (loading) {
    return (
      <>
        <Header />
        <Navbar
          activeTab={activeTab}
          onTabChange={handleTabChange}
          hidePrimaryTabs={true}
          hideMobileDropdowns={true}
        />
        <div className="app-content">
          <div className="ranking-container">
            <Loader message="Loading rankings..." />
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Header />
      <Navbar
        activeTab={activeTab}
        onTabChange={handleTabChange}
        hidePrimaryTabs={true}
        hideMobileDropdowns={true}
      />
      <div className="app-content">
        <div className="ranking-container">
          {/* Page Header */}
          <div className="ranking-header">
            <div className="header-center">
              <div className="header-left">
                <button
                  className="back-btn"
                  onClick={() => navigate(-1)}
                  aria-label="Go back"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M15 18l-6-6 6-6"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
              <h1 className="ranking-title">{getRankingTitle(type)}</h1>
              <div className="header-icons">
                <div
                  className="archive-icon"
                  onClick={() => setShowMonthPopup(true)}
                  title="Select Month"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M21 8V21H3V8"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M1 3H23L21 8H3L1 3Z"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M10 12H14"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <div
                  className="info-icon"
                  title="Info"
                  onClick={handleInfoClick}
                  style={{ cursor: "pointer" }}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                    <path
                      d="M12 16v-4"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M12 8h.01"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>
            </div>
            <div className="header-right">
              {isDesktop ? (
                <>
                  <div className="header-lock-info">
                    <div className="lock-date-label">
                      {formatLockDateForHeader()}
                    </div>
                    <div className="lock-timer">
                      {timeLeftString ? `T-${timeLeftString}` : "T-00:00:00:00"}
                    </div>
                  </div>
                  <div className="desktop-header-actions">
                    <button
                      type="button"
                      className="desktop-action-btn share-btn"
                      onClick={handleShare}
                      aria-label="Share"
                    >
                      <RiShareBoxFill size={45} />
                    </button>
                    <button
                      className={`desktop-action-btn submit-btn ${!isCurrentActivePeriod ? "return" : isSubmitted ? "submitted" : !isSubmitted && !submitting && isCurrentActivePeriod ? "active" : "disabled"}`}
                      disabled={
                        !isCurrentActivePeriod
                          ? false
                          : isSubmitted || submitting || !isCurrentActivePeriod
                      }
                      onClick={
                        !isCurrentActivePeriod
                          ? handleReturnToCurrentPeriod
                          : submitRanking
                      }
                    >
                      {!isCurrentActivePeriod ? (
                        <div className="return-indicator">
                          <RiArrowGoBackFill size={20} />
                          <span className="return-text">RETURN</span>
                        </div>
                      ) : isSubmitted ? (
                        <div className="live-indicator">
                          <div className="live-dot"></div>
                          <span className="live-text">LIVE</span>
                        </div>
                      ) : submitting ? (
                        "Submitting..."
                      ) : (
                        "Submit"
                      )}
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          </div>

          {isDesktop ? (
            <>
              <div className="ranking-main dual-columns">
                <div className="column consensus-col" id="consensus-section">
                  <h2 className="column-title">{getConsensusPeriodLabel()}</h2>
                  <div className="column-content">
                    {(consensusTiers || []).length === 0 ? (
                      <div
                        style={{
                          padding: "20px",
                          textAlign: "center",
                          color: "#666",
                        }}
                      >
                        {consensusError || "No consensus for the current month"}
                      </div>
                    ) : (
                      consensusTiers.map((tier, index) => {
                        const shouldShowSeparator =
                          tier.tierName &&
                          tier.tierName
                            .toLowerCase()
                            .includes("below average") &&
                          index > 0 &&
                          consensusTiers?.[index - 1]?.tierName
                            ?.toLowerCase()
                            .includes("average") &&
                          !consensusTiers?.[index - 1]?.tierName
                            ?.toLowerCase()
                            .includes("below");

                        // Calculate running start position (sum of players in previous tiers)
                        let runningStart = 0;
                        for (let i = 0; i < index; i++) {
                          runningStart +=
                            consensusTiers[i]?.players?.length || 0;
                        }

                        return (
                          <React.Fragment key={tier.tierId || index}>
                            {shouldShowSeparator && <AverageSeparator />}
                            <ConsensusTierSection
                              tierNumber={tier.tierNumber}
                              tierName={tier.tierName}
                              players={tier.players}
                              tierColor={getTierColor(tier.tierName, index)}
                              playerCount={tier.playerCount}
                              runningStart={runningStart}
                            />
                          </React.Fragment>
                        );
                      })
                    )}
                  </div>
                </div>
                <div className="column myrank-col" id="myrank-section">
                  <div className="column-header">
                    <div className="user-tier-title">
                      {getUserTierPeriodLabel()}
                    </div>
                    <div className="changes-saved-subtitle">
                      {formatLastSavedTime()}
                    </div>
                  </div>
                  <div className="column-content">
                    {(rankingData?.tiers || []).length === 0 && myRankError ? (
                      <div
                        style={{
                          padding: "20px",
                          textAlign: "center",
                          color: "#666",
                        }}
                      >
                        {myRankError}
                      </div>
                    ) : (
                      <DndContext
                        sensors={sensors}
                        collisionDetection={customCollisionDetection}
                        onDragStart={onDragStart}
                        onDragOver={onDragOver}
                        onDragEnd={onDragEnd}
                        onDragCancel={onDragCancel}
                      >
                        {(rankingData?.tiers || [])
                          // Hide Unrank tier when it has no players
                          .filter((tier) => {
                            const isUnrank =
                              tier?.tierId === "unrank" ||
                              tier?.isUnranked ||
                              (tier?.tierName || "")
                                .toLowerCase()
                                .includes("unrank");
                            if (!isUnrank) return true;
                            return (
                              Array.isArray(tier.players) &&
                              tier.players.length > 0
                            );
                          })
                          .map((tier, index) => {
                            const shouldShowSeparator =
                              tier.tierName &&
                              tier.tierName
                                .toLowerCase()
                                .includes("below average") &&
                              index > 0 &&
                              rankingData?.tiers?.[index - 1]?.tierName
                                ?.toLowerCase()
                                .includes("average") &&
                              !rankingData?.tiers?.[index - 1]?.tierName
                                ?.toLowerCase()
                                .includes("below");

                            return (
                              <React.Fragment key={tier.tierId || index}>
                                {shouldShowSeparator && <AverageSeparator />}
                                <TierSection
                                  tierNumber={tier.tierNumber}
                                  tierName={tier.tierName}
                                  players={tier.players}
                                  tierColor={getTierColor(tier.tierName, index)}
                                  tierId={tier.tierId}
                                />
                              </React.Fragment>
                            );
                          })}
                        {createPortal(
                          <DragOverlay
                            dropAnimation={null}
                            style={{ cursor: "grabbing" }}
                            modifiers={[restrictToWindowEdges]}
                          >
                            <ActiveOverlay />
                          </DragOverlay>,
                          document.body,
                        )}
                      </DndContext>
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Mobile lock info below header */}
              <div className="mobile-lock-info">
                <div className="mobile-lock-text">
                  {formatLockDateForHeader()}
                </div>
                <div className="mobile-lock-timer">
                  {timeLeftString ? `T-${timeLeftString}` : "T-00:00:00:00"}
                </div>
              </div>

              {/* Mobile view tabs and actions */}
              <div className="mobile-view-actions-row">
                <div className="view-selection">
                  <button
                    className={`view-btn ${activeView === "myRankings" ? "active" : ""}`}
                    onClick={() => setActiveView("myRankings")}
                  >
                    My Rankings
                  </button>
                  <button
                    className={`view-btn ${activeView === "consensus" ? "active" : ""}`}
                    onClick={() => {
                      setActiveView("consensus");
                      if (!isDesktop) setIsEditMode(false);
                    }}
                  >
                    Consensus
                  </button>
                </div>
                <div className="mobile-action-buttons">
                  <button
                    type="button"
                    className="mobile-action-btn share-btn"
                    onClick={handleShare}
                    aria-label="Share"
                  >
                    <RiShareBoxFill size={16} />
                  </button>
                  <button
                    className={`mobile-action-btn submit-btn ${!isCurrentActivePeriod ? "return" : isSubmitted ? "submitted" : !isSubmitted && !submitting && isCurrentActivePeriod ? "active" : "disabled"}`}
                    disabled={
                      !isCurrentActivePeriod
                        ? false
                        : isSubmitted || submitting || !isCurrentActivePeriod
                    }
                    onClick={
                      !isCurrentActivePeriod
                        ? handleReturnToCurrentPeriod
                        : submitRanking
                    }
                  >
                    {!isCurrentActivePeriod ? (
                      <div className="mobile-return-indicator">
                        <RiArrowGoBackFill size={16} />
                        <span className="mobile-return-text">RETURN</span>
                      </div>
                    ) : isSubmitted ? (
                      <div className="mobile-live-indicator">
                        <div className="mobile-live-dot"></div>
                        <span className="mobile-live-text">LIVE</span>
                      </div>
                    ) : submitting ? (
                      "Submitting..."
                    ) : (
                      "SUBMIT"
                    )}
                  </button>
                </div>
              </div>

              {/* Mobile content title */}
              {activeView === "myRankings" ? (
                <div className="mobile-content-header">
                  <div className="mobile-user-tier-title">
                    {getUserTierPeriodLabel()}
                  </div>
                  <div className="mobile-changes-saved-subtitle">
                    {formatLastSavedTime()}
                  </div>
                </div>
              ) : (
                <div className="mobile-content-header">
                  <div className="mobile-consensus-title">
                    {getConsensusPeriodLabel()}
                  </div>
                </div>
              )}

              {/* Conditional Rendering based on activeView */}
              {activeView === "myRankings" ? (
                <>
                  {(rankingData?.tiers || []).length === 0 && myRankError ? (
                    <div
                      style={{
                        padding: "20px",
                        textAlign: "center",
                        color: "#666",
                      }}
                    >
                      {myRankError}
                    </div>
                  ) : (
                    <DndContext
                      sensors={sensors}
                      collisionDetection={customCollisionDetection}
                      onDragStart={onDragStart}
                      onDragOver={onDragOver}
                      onDragEnd={onDragEnd}
                      onDragCancel={onDragCancel}
                    >
                      {(rankingData?.tiers || [])
                        // Hide Unrank tier when it has no players (mobile view)
                        .filter((tier) => {
                          const isUnrank =
                            tier?.tierId === "unrank" ||
                            tier?.isUnranked ||
                            (tier?.tierName || "")
                              .toLowerCase()
                              .includes("unrank");
                          if (!isUnrank) return true;
                          return (
                            Array.isArray(tier.players) &&
                            tier.players.length > 0
                          );
                        })
                        .map((tier, index) => {
                          const shouldShowSeparator =
                            tier.tierName &&
                            tier.tierName
                              .toLowerCase()
                              .includes("below average") &&
                            index > 0 &&
                            rankingData?.tiers?.[index - 1]?.tierName
                              ?.toLowerCase()
                              .includes("average") &&
                            !rankingData?.tiers?.[index - 1]?.tierName
                              ?.toLowerCase()
                              .includes("below");

                          return (
                            <React.Fragment key={tier.tierId || index}>
                              {shouldShowSeparator && <AverageSeparator />}
                              <TierSection
                                tierNumber={tier.tierNumber}
                                tierName={tier.tierName}
                                players={tier.players}
                                tierColor={getTierColor(tier.tierName, index)}
                                tierId={tier.tierId}
                              />
                            </React.Fragment>
                          );
                        })}
                      {createPortal(
                        <DragOverlay
                          dropAnimation={null}
                          style={{ cursor: "grabbing" }}
                          modifiers={[restrictToWindowEdges]}
                        >
                          <ActiveOverlay />
                        </DragOverlay>,
                        document.body,
                      )}
                    </DndContext>
                  )}
                </>
              ) : (
                <>
                  {(consensusTiers || []).length === 0 ? (
                    <div
                      style={{
                        padding: "20px",
                        textAlign: "center",
                        color: "#666",
                      }}
                    >
                      {consensusError || "No consensus for the current month"}
                    </div>
                  ) : (
                    consensusTiers.map((tier, index) => {
                      const shouldShowSeparator =
                        tier.tierName &&
                        tier.tierName.toLowerCase().includes("below average") &&
                        index > 0 &&
                        consensusTiers?.[index - 1]?.tierName
                          ?.toLowerCase()
                          .includes("average") &&
                        !consensusTiers?.[index - 1]?.tierName
                          ?.toLowerCase()
                          .includes("below");

                      // Calculate running start position (sum of players in previous tiers)
                      let runningStart = 0;
                      for (let i = 0; i < index; i++) {
                        runningStart += consensusTiers[i]?.players?.length || 0;
                      }

                      return (
                        <React.Fragment key={tier.tierId || index}>
                          {shouldShowSeparator && <AverageSeparator />}
                          <ConsensusTierSection
                            tierNumber={tier.tierNumber}
                            tierName={tier.tierName}
                            players={tier.players}
                            tierColor={getTierColor(tier.tierName, index)}
                            playerCount={tier.playerCount}
                            runningStart={runningStart}
                          />
                        </React.Fragment>
                      );
                    })
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>

      {/* Month Selection Popup */}
      {showMonthPopup && (
        <div
          className="month-popup-overlay"
          onClick={() => setShowMonthPopup(false)}
        >
          <div className="month-popup" onClick={(e) => e.stopPropagation()}>
            <div className="month-popup-header">
              <h3 className="month-popup-title">Select Month</h3>
              <button
                className="month-popup-close"
                onClick={() => setShowMonthPopup(false)}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M18 6L6 18"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M6 6L18 18"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
            <div className="month-popup-content">
              <div className="month-grid">
                {timePeriods.map((period) => {
                  const isSelected =
                    selectedPeriodId && selectedPeriodId === period._id;
                  const isActive =
                    originalActivePeriodId &&
                    originalActivePeriodId === period._id;
                  return (
                    <button
                      key={period._id}
                      className={`month-option ${isSelected ? "selected" : ""} ${isActive ? "current" : ""}`}
                      onClick={() => {
                        setSelectedPeriodId(period._id || null);
                        // Don't update activePeriodData - keep it as the original active period
                        // This allows isCurrentActivePeriod to correctly identify archived periods
                        setShowMonthPopup(false);
                        refreshRankingData(false, period._id || null);
                      }}
                    >
                      <span className="month-label">{period.label}</span>
                      {isSelected && !isActive && (
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                          style={{ marginLeft: "8px" }}
                        >
                          <path
                            d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"
                            fill="currentColor"
                          />
                        </svg>
                      )}
                      {isActive && (
                        <span className="current-badge">Current</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Share Modal */}
      {showShareModal &&
        (() => {
          const shareData = getShareData();
          return (
            <ShareRankingModal
              isOpen={showShareModal}
              onClose={() => setShowShareModal(false)}
              rankingData={shareData}
              periodLabel={shareData.periodLabel}
            />
          );
        })()}

      {/* Info Tooltip Modal */}
      {showInfoTooltip && (
        <div
          className="info-tooltip-overlay"
          onClick={() => setShowInfoTooltip(false)}
        >
          <div className="info-tooltip" onClick={(e) => e.stopPropagation()}>
            <div className="info-tooltip-header">
              <h3 className="info-tooltip-title">
                Rank NFL QBs and submit/share your tiers!
              </h3>
              <button
                className="info-tooltip-close"
                onClick={() => setShowInfoTooltip(false)}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M18 6L6 18"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M6 6L18 18"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
            <div className="info-tooltip-content">
              <p>
                By clicking submit, you agree to enter your tiers in this
                submission whenever the window closes. If you don't click, they
                won't be submitted or counted in the consensus or in your
                history.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Ranking;
