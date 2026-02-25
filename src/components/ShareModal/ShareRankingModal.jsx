import React, { useState, useRef, useEffect } from 'react';
import html2canvas from 'html2canvas';
import { Download, Copy } from 'lucide-react';
import './ShareModal.css';

/**
 * ShareRankingModal - A modal component for sharing NFL QB tier rankings
 * Similar to the featured comparison share modal, but specifically designed for ranking data
 * 
 * @param {boolean} isOpen - Controls modal visibility
 * @param {function} onClose - Callback to close the modal
 * @param {object} rankingData - The ranking data to share (contains tiers and players)
 * @param {string} month - The month for the rankings (e.g., "January 2024")
 */
const ShareRankingModal = ({ isOpen, onClose, rankingData, month }) => {
  const [copied, setCopied] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [capturedImage, setCapturedImage] = useState(null);
  const previewRef = useRef(null);
  const capturedImageRef = useRef(null);

  // Reset copied state when modal opens
  useEffect(() => {
    if (isOpen) {
      setCopied(false);
      setCapturedImage(null);
      capturedImageRef.current = null;
      setIsCapturing(false);
      // small delay so preview renders before capture
      setTimeout(() => {
        capturePreview();
      }, 200);
    }
  }, [isOpen]);

  if (!isOpen || !rankingData || !rankingData.rankings || rankingData.rankings.length === 0) return null;

  // Get tier-based solid color for share card background
  const getTierColor = (tierName) => {
    if (!tierName) return '#4a4d41'; // Default gray
    
    const tierNameLower = tierName.toLowerCase();
    
    // T1 Elite: Card background
    if (tierNameLower.includes('elite')) {
      return '#544737';
    }
    
    // T2 Very Good: Card background
    if (tierNameLower.includes('very good') || tierNameLower.includes('verygood')) {
      return '#294641';
    }
    
    // T3 Above Average: Card background
    if (tierNameLower.includes('above average') || tierNameLower.includes('aboveaverage')) {
      return '#1b2564';
    }
    
    // Average: Muted Blue
    if (tierNameLower.includes('average') && !tierNameLower.includes('above') && !tierNameLower.includes('below')) {
      return '#3d4a5a';
    }
    
    // Below Average: Muted Orange/Brown
    if (tierNameLower.includes('below average') || tierNameLower.includes('belowaverage')) {
      return '#6b5a3a';
    }
    
    // Buns: Muted Red
    if (tierNameLower.includes('buns')) {
      return '#5a3a3a';
    }
    
    // Unrank Players: Muted Gray
    if (tierNameLower.includes('unrank')) {
      return '#3d3d3d';
    }
    
    // Default fallback
    return '#4a4d41';
  };

  // Get tier-based text color for left side tier label
  const getTierLabelColor = (tierName) => {
    if (!tierName) return '#5a5d51'; // Default gray
    
    const tierNameLower = tierName.toLowerCase();
    
    // T1 Elite: Left side text color
    if (tierNameLower.includes('elite')) {
      return '#9b9799';
    }
    
    // T2 Very Good: Left side text color
    if (tierNameLower.includes('very good') || tierNameLower.includes('verygood')) {
      return '#5b707c';
    }
    
    // T3 Above Average: Left side text color
    if (tierNameLower.includes('above average') || tierNameLower.includes('aboveaverage')) {
      return '#5a6194';
    }
    
    // Default fallback
    return '#5a5d51';
  };

  // Get tier-based background color for player name bar
  const getTierNameBarColor = (tierName) => {
    if (!tierName) return '#1a1a1a'; // Default dark
    
    const tierNameLower = tierName.toLowerCase();
    
    // T1 Elite: Name bar background
    if (tierNameLower.includes('elite')) {
      return '#211b15';
    }
    
    // T2 Very Good: Name bar background
    if (tierNameLower.includes('very good') || tierNameLower.includes('verygood')) {
      return '#101819';
    }
    
    // T3 Above Average: Name bar background
    if (tierNameLower.includes('above average') || tierNameLower.includes('aboveaverage')) {
      return '#0a0f27';
    }
    
    // Default fallback
    return '#1a1a1a';
  };

  // Function to split players into rows based on tier size
  // Max 4 per row, with specific patterns for different tier sizes
  const splitPlayersIntoRows = (players) => {
    const count = players.length;
    
    if (count <= 4) {
      // 1-4 players: all in one row
      return [players];
    } else if (count === 5) {
      // 5 players: 3 over 2
      return [players.slice(0, 3), players.slice(3, 5)];
    } else if (count === 6) {
      // 6 players: 4 over 2
      return [players.slice(0, 4), players.slice(4, 6)];
    } else if (count === 7) {
      // 7 players: 4 over 3
      return [players.slice(0, 4), players.slice(4, 7)];
    } else if (count === 8) {
      // 8 players: 4 over 4
      return [players.slice(0, 4), players.slice(4, 8)];
    } else if (count === 9) {
      // 9 players: 3 over 3 over 3
      return [players.slice(0, 3), players.slice(3, 6), players.slice(6, 9)];
    } else {
      // Fallback for other counts: split into rows of 4
      const rows = [];
      for (let i = 0; i < count; i += 4) {
        rows.push(players.slice(i, Math.min(i + 4, count)));
      }
      return rows;
    }
  };

  const generateShareText = () => {
    if (!rankingData.rankings || rankingData.rankings.length === 0) {
      return `My NFL QB Tier Rankings for ${month}`;
    }
    
    const shareText = `My NFL QB Tier Rankings for ${month}:\n\n` +
      rankingData.rankings.map((tier, index) => 
        `${tier.tierName}:\n${tier.players.map(player => `• ${player.name} (${player.team})`).join('\n')}`
      ).join('\n\n');
    return shareText;
  };

  const generateShareUrl = () => {
    // Use production URL for sharing
    const productionUrl = 'https://zubair-comparison-web-app.vercel.app';
    
    // Check if we're in development or production
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      // In development, use production URL for sharing
      return `${productionUrl}/ranks/nfl-qb`;
    } else {
      // In production, use current URL
      return `${window.location.origin}/ranks/nfl-qb`;
    }
  };

  const shareData = {
    title: `NFL QB Tier Rankings - ${month}`,
    text: generateShareText(),
    url: generateShareUrl()
  };

  const capturePreview = async () => {
    try {
      if (!previewRef.current) return;
      setIsCapturing(true);
      
      // FIXED: Always use fixed optimal width (540px) for shared image to prevent squishing on mobile
      // This ensures player cards maintain proper aspect ratio in the shared image
      const cardWidth = 540;
      const computedStyle = window.getComputedStyle(previewRef.current);
      
      // Create a temporary container with the card + footer for image capture
      const tempContainer = document.createElement('div');
      tempContainer.style.position = 'absolute';
      tempContainer.style.left = '-9999px';
      tempContainer.style.top = '-9999px';
      tempContainer.style.width = cardWidth + 'px';
      tempContainer.style.maxWidth = cardWidth + 'px';
      tempContainer.style.boxSizing = 'border-box';
      tempContainer.style.backgroundColor = computedStyle.backgroundColor || 'transparent';
      document.body.appendChild(tempContainer);
      
      // Clone the card
      const cardClone = previewRef.current.cloneNode(true);
      const cardComputedStyle = window.getComputedStyle(previewRef.current);
      cardClone.style.width = cardWidth + 'px';
      cardClone.style.maxWidth = cardWidth + 'px';
      cardClone.style.boxSizing = 'border-box';
      // Preserve card padding and other critical styles
      cardClone.style.padding = '20px';
      cardClone.style.margin = '0';
      cardClone.style.background = cardComputedStyle.background || 'linear-gradient(to bottom, #1a1f3a 0%, #1a1a2e 100%)';
      cardClone.style.border = cardComputedStyle.border || '1px solid rgba(255,255,255,0.1)';
      cardClone.style.borderRadius = cardComputedStyle.borderRadius || '0';
      tempContainer.appendChild(cardClone);
      
      // FIXED: Ensure player cards maintain proper aspect ratio in captured image
      const playerCards = cardClone.querySelectorAll('.rank-share-player-card');
      playerCards.forEach((card) => {
        // Force desktop sizing for proper aspect ratio in shared image
        card.style.width = '100%';
        card.style.maxWidth = '90px';
        card.style.height = 'auto';
        card.style.aspectRatio = '1';
        card.style.minWidth = '0';
        card.style.boxSizing = 'border-box';
      });
      
      // FIXED: Ensure player images maintain proper sizing
      const playerImages = cardClone.querySelectorAll('.rank-share-player-image');
      playerImages.forEach((img) => {
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.objectFit = 'cover';
        img.style.objectPosition = 'center top';
      });
      
      // FIXED: Ensure tier players container maintains proper layout
      const tierPlayersContainers = cardClone.querySelectorAll('.rank-share-tier-players-container');
      tierPlayersContainers.forEach((container) => {
        container.style.maxWidth = 'calc(100% - 62px)';
        container.style.boxSizing = 'border-box';
      });
      
      // FIXED: Ensure player rows maintain proper spacing
      const playerRows = cardClone.querySelectorAll('.rank-share-tier-players-row');
      playerRows.forEach((row) => {
        row.style.gap = '8px';
        row.style.boxSizing = 'border-box';
      });
      
      // FIXED: Ensure the hottest take card maintains its exact structure and styles
      const hotCard = cardClone.querySelector('.rank-hot');
      if (hotCard) {
        // Preserve all critical styles for proper alignment
        const computedStyle = window.getComputedStyle(hotCard);
        hotCard.style.width = '100%';
        hotCard.style.boxSizing = 'border-box';
        hotCard.style.position = 'relative';
        hotCard.style.overflow = 'hidden';
        hotCard.style.borderRadius = '12px';
        hotCard.style.padding = '10px';
        hotCard.style.margin = '0';
        hotCard.style.background = computedStyle.background || 'linear-gradient(135deg, #3f3532 0%, #2d1f3b 100%)';
        
        // Ensure the content grid is properly maintained
        const hotContent = hotCard.querySelector('.rank-hot-content');
        if (hotContent) {
          hotContent.style.display = 'grid';
          hotContent.style.gridTemplateColumns = '1fr 1fr 1fr';
          hotContent.style.gap = '0';
          hotContent.style.alignItems = 'stretch';
        }
        
        // Ensure rank-share-bottom maintains proper spacing
        const rankShareBottom = cardClone.querySelector('.rank-share-bottom');
        if (rankShareBottom) {
          rankShareBottom.style.marginTop = '16px';
          rankShareBottom.style.width = '100%';
          rankShareBottom.style.boxSizing = 'border-box';
        }
      }
      
      // FIXED: Ensure tier labels maintain vertical orientation in captured image
      // html2canvas doesn't support writing-mode, so we wrap text and rotate just the text content
      const tierLabels = cardClone.querySelectorAll('.rank-share-tier-label');
      tierLabels.forEach((label) => {
        // Get computed styles to preserve them
        const computedStyle = window.getComputedStyle(label);
        const textContent = label.textContent;
        const textColor = computedStyle.color;
        const fontWeight = computedStyle.fontWeight;
        const fontSize = computedStyle.fontSize;
        const letterSpacing = computedStyle.letterSpacing;
        
        // Create a wrapper span for the text that will be rotated
        // FIXED: Use rotate(90deg) to match writing-mode: vertical-rl (clockwise rotation)
        // vertical-rl rotates text 90deg clockwise, not counter-clockwise
        const textWrapper = document.createElement('span');
        textWrapper.textContent = textContent;
        textWrapper.style.display = 'inline-block';
        textWrapper.style.transform = 'rotate(90deg)';
        textWrapper.style.transformOrigin = 'center center';
        textWrapper.style.whiteSpace = 'nowrap';
        // Preserve all text styles
        textWrapper.style.color = textColor;
        textWrapper.style.fontWeight = fontWeight;
        textWrapper.style.fontSize = fontSize;
        textWrapper.style.letterSpacing = letterSpacing;
        
        // Clear the label and add the rotated wrapper
        label.textContent = '';
        label.appendChild(textWrapper);
        
        // Keep container dimensions and layout intact
        label.style.writingMode = 'horizontal-tb';
        label.style.display = 'flex';
        label.style.alignItems = 'center';
        label.style.justifyContent = 'center';
        label.style.width = '50px'; // Maintain original width
        label.style.minHeight = '100px'; // Maintain original min-height
        
        // Force reflow to ensure styles are applied
        void label.offsetHeight;
      });
      
      // Add footer with website link to the clone (only for image capture)
      const footer = document.createElement('div');
      footer.className = 'rank-share-footer';
      footer.style.marginTop = '12px';
      footer.style.paddingTop = '12px';
      footer.style.borderTop = '1px solid rgba(255, 255, 255, 0.1)';
      footer.style.textAlign = 'center';
      footer.style.width = '100%';
      footer.style.boxSizing = 'border-box';
      const linkDiv = document.createElement('div');
      linkDiv.className = 'rank-share-website-link';
      linkDiv.style.color = 'rgba(255, 255, 255, 0.7)';
      linkDiv.style.fontSize = '12px';
      linkDiv.style.fontWeight = '500';
      linkDiv.style.letterSpacing = '0.3px';
      linkDiv.textContent = 'takezonesports.com';
      footer.appendChild(linkDiv);
      cardClone.appendChild(footer);
      
      // Wait for rendering to ensure all styles are applied, especially writing-mode
      // Increased wait time to ensure html2canvas can properly render vertical text
      await new Promise(resolve => setTimeout(resolve, 300));
      
      // Capture the image with footer
      // FIXED: Use onclone callback to ensure tier labels are properly styled before capture
      const canvas = await html2canvas(tempContainer, {
        backgroundColor: null,
        scale: 2,
        useCORS: true,
        allowTaint: true,
        logging: false,
        width: cardWidth,
        windowWidth: cardWidth,
        onclone: (clonedDoc) => {
          // FIXED: Ensure hottest take card maintains proper alignment and styles
          const clonedHotCard = clonedDoc.querySelector('.rank-hot');
          if (clonedHotCard) {
            const computedStyle = window.getComputedStyle(clonedHotCard);
            clonedHotCard.style.width = '100%';
            clonedHotCard.style.boxSizing = 'border-box';
            clonedHotCard.style.position = 'relative';
            clonedHotCard.style.overflow = 'hidden';
            clonedHotCard.style.borderRadius = '12px';
            clonedHotCard.style.padding = '10px';
            clonedHotCard.style.margin = '0';
            clonedHotCard.style.background = computedStyle.background || 'linear-gradient(135deg, #3f3532 0%, #2d1f3b 100%)';
            
            // Ensure content grid layout
            const clonedHotContent = clonedHotCard.querySelector('.rank-hot-content');
            if (clonedHotContent) {
              clonedHotContent.style.display = 'grid';
              clonedHotContent.style.gridTemplateColumns = '1fr 1fr 1fr';
              clonedHotContent.style.gap = '0';
              clonedHotContent.style.alignItems = 'stretch';
            }
            
            // Ensure left, center, and right sections maintain their styles
            const clonedHotLeft = clonedHotCard.querySelector('.rank-hot-left');
            const clonedHotCenter = clonedHotCard.querySelector('.rank-hot-center');
            const clonedHotRight = clonedHotCard.querySelector('.rank-hot-right');
            
            if (clonedHotLeft) {
              clonedHotLeft.style.display = 'flex';
              clonedHotLeft.style.flexDirection = 'row';
              clonedHotLeft.style.alignItems = 'center';
              clonedHotLeft.style.justifyContent = 'center';
              clonedHotLeft.style.borderRadius = '8px 0 0 8px';
              clonedHotLeft.style.padding = '12px 8px';
            }
            
            if (clonedHotCenter) {
              clonedHotCenter.style.display = 'flex';
              clonedHotCenter.style.flexDirection = 'column';
              clonedHotCenter.style.alignItems = 'center';
              clonedHotCenter.style.justifyContent = 'center';
            }
            
            if (clonedHotRight) {
              clonedHotRight.style.display = 'flex';
              clonedHotRight.style.flexDirection = 'row-reverse';
              clonedHotRight.style.alignItems = 'center';
              clonedHotRight.style.justifyContent = 'center';
              clonedHotRight.style.borderRadius = '0 8px 8px 0';
              clonedHotRight.style.padding = '12px 8px';
            }
          }
          
          // Ensure rank-share-bottom maintains proper spacing
          const clonedRankShareBottom = clonedDoc.querySelector('.rank-share-bottom');
          if (clonedRankShareBottom) {
            clonedRankShareBottom.style.marginTop = '16px';
            clonedRankShareBottom.style.width = '100%';
            clonedRankShareBottom.style.boxSizing = 'border-box';
          }
          
          // FIXED: Ensure rotated text wrappers are properly styled in cloned document
          const clonedLabels = clonedDoc.querySelectorAll('.rank-share-tier-label');
          clonedLabels.forEach((label) => {
            // Find the rotated text wrapper span
            const textWrapper = label.querySelector('span');
            if (textWrapper) {
              // Ensure rotation and styles are applied
              // FIXED: Use rotate(90deg) to match writing-mode: vertical-rl (clockwise rotation)
              const computedStyle = window.getComputedStyle(label);
              textWrapper.style.display = 'inline-block';
              textWrapper.style.transform = 'rotate(90deg)';
              textWrapper.style.transformOrigin = 'center center';
              textWrapper.style.whiteSpace = 'nowrap';
              textWrapper.style.color = computedStyle.color;
              textWrapper.style.fontWeight = computedStyle.fontWeight;
              textWrapper.style.fontSize = computedStyle.fontSize;
              textWrapper.style.letterSpacing = computedStyle.letterSpacing;
            } else {
              // If span doesn't exist, create it (fallback)
              // FIXED: Use rotate(90deg) to match writing-mode: vertical-rl (clockwise rotation)
              const textContent = label.textContent;
              const computedStyle = window.getComputedStyle(label);
              const span = document.createElement('span');
              span.textContent = textContent;
              span.style.display = 'inline-block';
              span.style.transform = 'rotate(90deg)';
              span.style.transformOrigin = 'center center';
              span.style.whiteSpace = 'nowrap';
              span.style.color = computedStyle.color;
              span.style.fontWeight = computedStyle.fontWeight;
              span.style.fontSize = computedStyle.fontSize;
              span.style.letterSpacing = computedStyle.letterSpacing;
              label.textContent = '';
              label.appendChild(span);
            }
            
            // Ensure container maintains proper layout
            label.style.writingMode = 'horizontal-tb';
            label.style.display = 'flex';
            label.style.alignItems = 'center';
            label.style.justifyContent = 'center';
            label.style.width = '50px';
            label.style.minHeight = '100px';
          });
          
          // FIXED: Ensure player cards maintain proper aspect ratio in captured image
          const clonedPlayerCards = clonedDoc.querySelectorAll('.rank-share-player-card');
          clonedPlayerCards.forEach((card) => {
            // Force desktop sizing for proper aspect ratio in shared image
            card.style.width = '100%';
            card.style.maxWidth = '90px';
            card.style.height = 'auto';
            card.style.aspectRatio = '1';
            card.style.minWidth = '0';
            card.style.boxSizing = 'border-box';
          });
          
          // FIXED: Ensure player images maintain proper sizing
          const clonedPlayerImages = clonedDoc.querySelectorAll('.rank-share-player-image');
          clonedPlayerImages.forEach((img) => {
            img.style.width = '100%';
            img.style.height = '100%';
            img.style.objectFit = 'cover';
            img.style.objectPosition = 'center top';
          });
          
          // FIXED: Ensure tier players container maintains proper layout
          const clonedTierPlayersContainers = clonedDoc.querySelectorAll('.rank-share-tier-players-container');
          clonedTierPlayersContainers.forEach((container) => {
            container.style.maxWidth = 'calc(100% - 62px)';
            container.style.boxSizing = 'border-box';
          });
          
          // FIXED: Ensure player rows maintain proper spacing
          const clonedPlayerRows = clonedDoc.querySelectorAll('.rank-share-tier-players-row');
          clonedPlayerRows.forEach((row) => {
            row.style.gap = '8px';
            row.style.boxSizing = 'border-box';
          });
        }
      });
      
      // Clean up
      document.body.removeChild(tempContainer);
      
      const imageDataUrl = canvas.toDataURL('image/png', 1.0);
      capturedImageRef.current = imageDataUrl;
      setCapturedImage(imageDataUrl);
    } catch (err) {
      console.error('Failed to capture preview:', err);
    } finally {
      setIsCapturing(false);
    }
  };

  const shareImageAsFile = async (imageUrl) => {
    const response = await fetch(imageUrl);
    const blob = await response.blob();
    return new File([blob], 'qb-tiers.png', { type: 'image/png' });
  };

  const shareImageWithLink = async () => {
    // If image is already captured, return it
    if (capturedImageRef.current) {
      return capturedImageRef.current;
    }
    
    // Wait for image to be captured
    if (isCapturing) {
      // Wait for capture to complete
      let attempts = 0;
      while (!capturedImageRef.current && attempts < 30) {
        await new Promise(resolve => setTimeout(resolve, 100));
        attempts++;
      }
    } else {
      // Start capture if not already started
      await capturePreview();
      // Wait for capture to complete
      let attempts = 0;
      while (!capturedImageRef.current && attempts < 30) {
        await new Promise(resolve => setTimeout(resolve, 100));
        attempts++;
      }
    }
    
    return capturedImageRef.current;
  };

  const handleShare = async (platform) => {
    const shareText = 'Check out my NFL QB Tier Rankings!';
    const shareUrl = 'https://zubair-comparison-web-app.vercel.app/';
    
    // Ensure image is captured before sharing
    const imageUrl = await shareImageWithLink();
    
    if (!imageUrl) {
      window.showToast('Image not ready. Please try again.', 'error', 2000);
      return;
    }

    try {
      switch (platform) {
        case 'native':
          if (navigator.share) {
            try {
              const file = await shareImageAsFile(imageUrl);
              await navigator.share({
                title: 'My NFL QB Tier Rankings',
                text: `${shareText}\n\n${shareUrl}`,
                files: [file]
              });
              window.showToast('Shared successfully!', 'success', 2000);
            } catch (e) {
              // User cancelled or share failed
              if (e.name !== 'AbortError') {
                console.error('Native share error:', e);
                window.showToast('Share cancelled or failed', 'error', 2000);
              }
            }
          } else {
            window.showToast('Sharing not supported on this device', 'error', 2000);
          }
          break;
          
        case 'whatsapp':
          if (navigator.share) {
            try {
              const file = await shareImageAsFile(imageUrl);
              await navigator.share({
                title: 'My NFL QB Tier Rankings',
                text: `${shareText}\n\n${shareUrl}`,
                files: [file]
              });
              window.showToast('Shared to WhatsApp!', 'success', 2000);
            } catch (error) {
              console.error('Native share failed, falling back to WhatsApp URL:', error);
              const message = `${shareText}\n\n${shareUrl}`;
              window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
            }
          } else {
            const message = `${shareText}\n\n${shareUrl}`;
            window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
          }
          break;
          
        case 'twitter':
          if (navigator.share) {
            try {
              const file = await shareImageAsFile(imageUrl);
              await navigator.share({
                title: 'My NFL QB Tier Rankings',
                text: `${shareText}\n\n${shareUrl}`,
                files: [file]
              });
              window.showToast('Shared to Twitter!', 'success', 2000);
            } catch (error) {
              console.error('Twitter share failed:', error);
              window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`, '_blank');
            }
          } else {
            window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`, '_blank');
          }
          break;
          
        case 'facebook':
          if (navigator.share) {
            try {
              const file = await shareImageAsFile(imageUrl);
              await navigator.share({
                title: 'My NFL QB Tier Rankings',
                text: `${shareText}\n\n${shareUrl}`,
                files: [file]
              });
              window.showToast('Shared to Facebook!', 'success', 2000);
            } catch (error) {
              console.error('Facebook share failed:', error);
              window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(shareText)}`, '_blank');
            }
          } else {
            window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(shareText)}`, '_blank');
          }
          break;
          
        case 'linkedin':
          if (navigator.share) {
            try {
              const file = await shareImageAsFile(imageUrl);
              await navigator.share({
                title: 'My NFL QB Tier Rankings',
                text: `${shareText}\n\n${shareUrl}`,
                files: [file]
              });
              window.showToast('Shared to LinkedIn!', 'success', 2000);
            } catch (error) {
              console.error('LinkedIn share failed:', error);
              window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`, '_blank');
            }
          } else {
            window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`, '_blank');
          }
          break;
          
        case 'email':
          if (navigator.share) {
            try {
              const file = await shareImageAsFile(imageUrl);
              await navigator.share({
                title: 'My NFL QB Tier Rankings',
                text: `${shareText}\n\n${shareUrl}`,
                files: [file]
              });
              window.showToast('Email opened with image!', 'success', 2000);
            } catch (error) {
              console.error('Email share failed:', error);
              const emailBody = `${shareText}\n\n${shareUrl}`;
              window.open(`mailto:?subject=${encodeURIComponent('My NFL QB Tier Rankings')}&body=${encodeURIComponent(emailBody)}`, '_blank');
            }
          } else {
            const emailBody = `${shareText}\n\n${shareUrl}`;
            window.open(`mailto:?subject=${encodeURIComponent('My NFL QB Tier Rankings')}&body=${encodeURIComponent(emailBody)}`, '_blank');
          }
          break;
          
        case 'copy':
          handleCopyLink();
          break;
          
        default:
          break;
      }
    } catch (error) {
      console.error('Error sharing:', error);
      window.showToast('Failed to share. Please try again.', 'error', 3000);
    }
  };

  const handleCopyLink = async () => {
    try {
      const websiteUrl = 'https://zubair-comparison-web-app.vercel.app/';
      await navigator.clipboard.writeText(websiteUrl);
      setCopied(true);
      window.showToast('Link copied to clipboard!', 'success', 2000);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy link:', error);
      window.showToast('Failed to copy link. Please try again.', 'error', 3000);
    }
  };

  const shareOptions = [
    {
      id: 'native',
      name: 'Share',
      icon: '📤',
      color: '#f97316',
      description: 'Use system share'
    },
    {
      id: 'whatsapp',
      name: 'WhatsApp',
      icon: '💬',
      color: '#25D366',
      description: 'Share via WhatsApp'
    },
    {
      id: 'twitter',
      name: 'Twitter',
      icon: '🐦',
      color: '#1DA1F2',
      description: 'Share on Twitter'
    },
    {
      id: 'facebook',
      name: 'Facebook',
      icon: '📘',
      color: '#1877F2',
      description: 'Share on Facebook'
    },
    {
      id: 'linkedin',
      name: 'LinkedIn',
      icon: '💼',
      color: '#0A66C2',
      description: 'Share on LinkedIn'
    },
    {
      id: 'email',
      name: 'Email',
      icon: '📧',
      color: '#EA4335',
      description: 'Share via Email'
    },
    {
      id: 'copy',
      name: copied ? 'Copied!' : 'Copy Link',
      icon: copied ? '✓' : '🔗',
      color: copied ? '#ec4899' : '#6b7280',
      description: copied ? 'Link copied successfully!' : 'Copy link to clipboard'
    }
  ];

  return (
    <div className="share-modal-overlay" onClick={onClose}>
      <div className="share-modal" onClick={(e) => e.stopPropagation()}>
        <div className="share-modal-header">
          <h3>Share Rankings</h3>
          <button className="share-modal-close" onClick={onClose}>
            ×
          </button>
        </div>
        
        <div className="share-modal-content">
          <div className="rank-share-preview">
            {/* Visual card to capture */}
            <div className="rank-share-card" ref={previewRef}>
              <div className="rank-share-header">
                <div className="rank-share-handle">{rankingData.authorHandle || '@you'}</div>
                <div className="rank-share-title">{rankingData.periodLabel || month} QB TIERS</div>
              </div>
              <div className="rank-share-tiers-container">
                {(rankingData.rankings || []).slice(0, 3).map((tier, tierIndex) => {
                  // Get tier number and label
                  const tierNumber = tierIndex + 1;
                  let tierLabel = tier.tierName || `Tier ${tierNumber}`;
                  // Format tier label: T1 ELITE, T2 VERY GOOD, T3 ABOVE AVG
                  tierLabel = tierLabel.toUpperCase().replace('TIER ', '');
                  // Shorten "ABOVE AVERAGE" to "ABOVE AVG" to match image
                  if (tierLabel.includes('ABOVE AVERAGE')) {
                    tierLabel = tierLabel.replace('ABOVE AVERAGE', 'ABOVE AVG');
                  }
                  const tierLabelFormatted = `T${tierNumber} ${tierLabel}`;
                  
                  // Calculate position number for players in this tier
                  let positionNumber = 1;
                  for (let i = 0; i < tierIndex; i++) {
                    positionNumber += (rankingData.rankings[i]?.players?.length || 0);
                  }
                  
                  const tierColor = getTierColor(tier.tierName);
                  const tierLabelColor = getTierLabelColor(tier.tierName);
                  const tierNameBarColor = getTierNameBarColor(tier.tierName);
                  
                  return (
                    <React.Fragment key={tierIndex}>
                      {tierIndex > 0 && <div className="rank-share-tier-divider"></div>}
                      <div className="rank-share-tier-row">
                        <div 
                          className="rank-share-tier-label"
                          style={{ color: tierLabelColor }}
                        >
                          {tierLabelFormatted}
                        </div>
                        <div className="rank-share-tier-players-container">
                          {splitPlayersIntoRows(tier.players || []).map((rowPlayers, rowIndex) => (
                            <div key={rowIndex} className="rank-share-tier-players-row">
                              {rowPlayers.map((player, playerIndex) => {
                                // Calculate actual player index across all rows
                                let actualPlayerIndex = 0;
                                for (let i = 0; i < rowIndex; i++) {
                                  actualPlayerIndex += splitPlayersIntoRows(tier.players || [])[i].length;
                                }
                                actualPlayerIndex += playerIndex;
                                
                                const currentPosition = positionNumber + actualPlayerIndex;
                                const lastName = (player.name || '').split(' ').slice(-1)[0];
                                
                                return (
                                  <div 
                                    key={player.id || player._id || actualPlayerIndex} 
                                    className="rank-share-player-card"
                                    style={{ backgroundColor: tierColor }}
                                  >
                                    {player.image ? (
                                      <img 
                                        src={player.image} 
                                        alt={player.name || `Player ${currentPosition}`} 
                                        className="rank-share-player-image"
                                      />
                                    ) : null}
                                    <div className="rank-share-player-number">{currentPosition}</div>
                                    <div 
                                      className="rank-share-player-name"
                                      style={{ backgroundColor: tierNameBarColor }}
                                    >
                                      {lastName}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ))}
                        </div>
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>
              <div className="rank-share-bottom">
                {rankingData.hottestTake ? (() => {
                  const playerPosition = rankingData.hottestTake.position || 0;
                  const consensusRank = rankingData.hottestTake.consensus != null 
                    ? Math.floor(rankingData.hottestTake.consensus) 
                    : 0;
                  
                  // Always calculate difference as: consensusRank - userRank
                  // Lower numeric rank = better rank (Rank 1 is best)
                  const rawDifference = consensusRank > 0 ? (consensusRank - playerPosition) : 0;
                  
                  // Format difference label with correct sign
                  const differenceLabel = rawDifference > 0 
                    ? `+${rawDifference}` 
                    : rawDifference < 0 
                      ? `${rawDifference}` 
                      : '0';

                  // Determine if user ranked better (userRank < consensusRank)
                  // If userRank < consensusRank: user ranked better → Green for user, Red for consensus, +X (Green)
                  // If userRank > consensusRank: user ranked worse → Red for user, Green for consensus, -X (Red)
                  const isUserRankedBetter = playerPosition < consensusRank;
                  
                  // Difference class based on sign
                  const differenceClass =
                    rawDifference > 0
                      ? 'rank-hot-title-diff rank-hot-title-diff-positive'
                      : rawDifference < 0
                        ? 'rank-hot-title-diff rank-hot-title-diff-negative'
                        : 'rank-hot-title-diff rank-hot-title-diff-neutral';

                  const playerLastName = (rankingData.hottestTake.name || '').split(' ').slice(-1)[0] || '';
                  
                  // Gradient colors
                  const greenGradient = 'linear-gradient(to right, #2b2c2f 0%, #2b2c2f 70%, rgba(43, 44, 47, 0.8) 100%)';
                  const redGradient = 'linear-gradient(to left, #452c2a 0%, #452c2a 70%, rgba(69, 44, 42, 0.8) 100%)';
                  
                  // Number colors
                  const greenNumberColor = '#1a404b';
                  const redNumberColor = '#602928';
                  
                  // Left section (User Rank) styles
                  // If user ranked better: Green, else Red
                  const leftBackground = isUserRankedBetter ? greenGradient : redGradient;
                  const leftNumberClass = isUserRankedBetter ? 'rank-hot-rank-green' : 'rank-hot-rank-red';
                  const leftNumberColor = isUserRankedBetter ? greenNumberColor : redNumberColor;
                  
                  // Right section (Consensus Rank) styles
                  // If user ranked better: Red, else Green
                  const rightBackground = isUserRankedBetter ? redGradient : greenGradient;
                  const rightNumberClass = isUserRankedBetter ? 'rank-hot-rank-red' : 'rank-hot-rank-green';
                  const rightNumberColor = isUserRankedBetter ? redNumberColor : greenNumberColor;
                  
                  // Center section gradient - transitions from left to right
                  const centerGradient = isUserRankedBetter
                    ? 'linear-gradient(to right, #2b2c2f 0%, rgba(43, 44, 47, 0.5) 30%, rgba(69, 44, 42, 0.5) 70%, #452c2a 100%)'
                    : 'linear-gradient(to right, #452c2a 0%, rgba(69, 44, 42, 0.5) 30%, rgba(43, 44, 47, 0.5) 70%, #2b2c2f 100%)';
                  
                  return (
                    <div className="rank-hot">
                      <div className="rank-hot-title">
                        <span className="rank-hot-flame">🔥</span>
                        <span className="rank-hot-title-text">HOTTEST TAKE:</span>
                        <span className="rank-hot-title-name">{playerLastName.toUpperCase()}</span>
                        <span className={differenceClass}>{differenceLabel}</span>
                      </div>
                      <div className="rank-hot-content">
                        <div className="rank-hot-left" style={{ background: leftBackground }}>
                          <div className="rank-hot-label">{(rankingData.authorHandle || '@you')}'s Rank</div>
                          <div className={`rank-hot-rank-display ${leftNumberClass}`}>
                            <span className="rank-hot-number-faint rank-hot-number-above">{playerPosition - 1}</span>
                            <span className="rank-hot-number-main" style={{ backgroundColor: leftNumberColor }}>{playerPosition}</span>
                            <span className="rank-hot-number-faint rank-hot-number-below">{playerPosition + 1}</span>
                          </div>
                        </div>
                        <div className="rank-hot-center" style={{ background: centerGradient }}>
                          <div className="rank-hot-avatar">
                            {rankingData.hottestTake.image ? (
                              <img src={rankingData.hottestTake.image} alt={rankingData.hottestTake.name} />
                            ) : null}
                          </div>
                          <div className="rank-hot-center-name">{playerLastName.toUpperCase()}</div>
                        </div>
                        <div className="rank-hot-right" style={{ background: rightBackground }}>
                          <div className="rank-hot-label">Consensus Rank</div>
                          <div className={`rank-hot-rank-display ${rightNumberClass}`}>
                            <span className="rank-hot-number-faint rank-hot-number-above">{consensusRank - 1}</span>
                            <span className="rank-hot-number-main" style={{ backgroundColor: rightNumberColor }}>{consensusRank}</span>
                            <span className="rank-hot-number-faint rank-hot-number-below">{consensusRank + 1}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })() : (
                  <div className="rank-hot placeholder">HOTTEST TAKE</div>
                )}
              </div>
            </div>

            {/* We capture this card to an image for download/share, but we don't
               render the captured image to avoid duplicate visuals in the modal. */}
          </div>
          
          <div className="share-options">
            {shareOptions.map((option) => (
              <button
                key={option.id}
                className={`share-option ${option.id === 'copy' && copied ? 'copied' : ''}`}
                onClick={() => handleShare(option.id)}
                style={{ '--option-color': option.color }}
                data-option={option.id}
              >
                <div className="share-option-icon">{option.icon}</div>
                <div className="share-option-content">
                  <div className="share-option-name">{option.name}</div>
                  <div className="share-option-description">{option.description}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShareRankingModal;
