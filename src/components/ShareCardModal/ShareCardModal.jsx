import React, { useState, useRef, useEffect } from 'react';
import html2canvas from 'html2canvas';
import { X, Download, Copy, Share2 } from 'lucide-react';
import { FaWhatsapp, FaInstagram, FaFacebook, FaTwitter, FaTelegram, FaLinkedin } from 'react-icons/fa';
import './ShareCardModal.css';

const ShareCardModal = ({ isOpen, onClose, cardRef, cardData }) => {
  const [isCapturing, setIsCapturing] = useState(false);
  const [capturedImage, setCapturedImage] = useState(null);
  const [copied, setCopied] = useState(false);
  const previewRef = useRef(null);

  // Reset states when modal opens
  useEffect(() => {
    if (isOpen) {
      setCapturedImage(null);
      setCopied(false);
      setIsCapturing(false);
    }
  }, [isOpen]);

  // Capture the card as image
  const captureCard = async () => {
    if (!cardRef?.current) return;

    setIsCapturing(true);
    try {
      // Find the specific elements to capture
      const cardElement = cardRef.current;
      const titleElement = cardElement.querySelector('.featured-question-button');
      const subtitleElement = cardElement.querySelector('.featured-question-subtitle');
      const playersContainer = cardElement.querySelector('.player-cards-new');
      
      // Create a temporary container with only the elements we want to share
      const tempContainer = document.createElement('div');
      tempContainer.style.position = 'absolute';
      tempContainer.style.left = '-9999px';
      tempContainer.style.top = '-9999px';
      tempContainer.style.background = 'linear-gradient(135deg, var(--color-bg-card) 0%, #23272f 100%)';
      tempContainer.style.padding = '24px';
      tempContainer.style.borderRadius = '16px';
      tempContainer.style.border = '1px solid var(--color-border)';
      tempContainer.style.fontFamily = 'system-ui, Avenir, Helvetica, Arial, sans-serif';
      tempContainer.style.color = '#fff';
      tempContainer.style.width = '400px';
      tempContainer.style.boxSizing = 'border-box';
      
      // Clone and add title
      if (titleElement) {
        const clonedTitle = titleElement.cloneNode(true);
        clonedTitle.style.marginBottom = '8px';
        tempContainer.appendChild(clonedTitle);
      }
      
      // Clone and add subtitle
      if (subtitleElement) {
        const clonedSubtitle = subtitleElement.cloneNode(true);
        clonedSubtitle.style.marginBottom = '20px';
        tempContainer.appendChild(clonedSubtitle);
      }
      
      // Clone and add players container
      if (playersContainer) {
        const clonedPlayers = playersContainer.cloneNode(true);
        tempContainer.appendChild(clonedPlayers);
      }
      
      // Add to DOM temporarily
      document.body.appendChild(tempContainer);
      
      const canvas = await html2canvas(tempContainer, {
        backgroundColor: null,
        scale: 2, // Higher quality
        useCORS: true,
        allowTaint: true,
        logging: false,
        width: tempContainer.offsetWidth,
        height: tempContainer.offsetHeight,
      });

      // Remove temporary container
      document.body.removeChild(tempContainer);

      const imageDataUrl = canvas.toDataURL('image/png', 1.0);
      setCapturedImage(imageDataUrl);
    } catch (error) {
      console.error('Error capturing image:', error);
      // Fallback: show error message
      alert('Failed to capture image. Please try again.');
    } finally {
      setIsCapturing(false);
    }
  };

  // Auto-capture when modal opens
  useEffect(() => {
    if (isOpen && !capturedImage && !isCapturing) {
      // Small delay to ensure modal is fully rendered
      setTimeout(() => {
        captureCard();
      }, 100);
    }
  }, [isOpen, capturedImage, isCapturing]);

  // Generate share text
  const generateShareText = () => {
    if (!cardData) return 'Check out this amazing comparison!';
    
    // Create a more descriptive share text
    const title = cardData.title || 'Featured Comparison';
    const subtitle = cardData.subtitle || '';
    
    if (subtitle) {
      return `Check out this comparison: ${title} - ${subtitle}`;
    } else {
      return `Check out this comparison: ${title}`;
    }
  };

  // Generate share URL
  const generateShareUrl = () => {
    // Use production URL for sharing
    const productionUrl = 'https://zubair-comparison-web-app.vercel.app';
    
    // Check if we're in development or production
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      // In development, use production URL for sharing
      return productionUrl;
    } else {
      // In production, use current URL
      return window.location.href;
    }
  };

  // Handle WhatsApp sharing
  const handleWhatsAppShare = async () => {
    try {
      const shareText = generateShareText();
      const shareUrl = generateShareUrl();
      
      if (capturedImage && navigator.share) {
        try {
          // Convert data URL to blob
          const response = await fetch(capturedImage);
          const blob = await response.blob();
          const file = new File([blob], 'comparison.png', { type: 'image/png' });
          
          await navigator.share({
            title: cardData?.title || 'Featured Comparison',
            text: shareText,
            files: [file]
          });
        } catch (error) {
          console.error('Native share failed, falling back to WhatsApp URL:', error);
          window.open(`https://wa.me/?text=${encodeURIComponent(shareText + ' ' + shareUrl)}`, '_blank');
        }
      } else {
        window.open(`https://wa.me/?text=${encodeURIComponent(shareText + ' ' + shareUrl)}`, '_blank');
      }
    } catch (error) {
      console.error('WhatsApp share error:', error);
      // Fallback to basic WhatsApp share
      window.open(`https://wa.me/?text=${encodeURIComponent('Check out this comparison!')}`, '_blank');
    }
  };
 
  // Handle Instagram sharing
  const handleInstagramShare = async () => {
    if (capturedImage) {
      try {
        // Convert data URL to blob
        const response = await fetch(capturedImage);
        const blob = await response.blob();
        const file = new File([blob], 'comparison.png', { type: 'image/png' });
        
        
        if (navigator.share) {
          await navigator.share({
            title: cardData?.title || 'Featured Comparison',
            text: generateShareText(),
            files: [file]
          });
        } else {
          // Fallback: open Instagram web
          window.open('https://www.instagram.com/', '_blank');
        }
      } catch (error) {
        console.error('Instagram share failed:', error);
        window.open('https://www.instagram.com/', '_blank');
      }
    } else {
      window.open('https://www.instagram.com/', '_blank');
    }
  };

  const handleFacebookShare = () => {
    try {
      const shareText = generateShareText();
      const shareUrl = generateShareUrl();
      window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(shareText)}`, '_blank');
    } catch (error) {
      console.error('Facebook share error:', error);
    }
  };

  // Handle X/Twitter sharing
  const handleTwitterShare = () => {
    try {
      const shareText = generateShareText();
      const shareUrl = generateShareUrl();
      window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`, '_blank');
    } catch (error) {
      console.error('Twitter share error:', error);
    }
  };

  // Handle Telegram sharing
  const handleTelegramShare = () => {
    try {
      const shareText = generateShareText();
      const shareUrl = generateShareUrl();
      window.open(`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`, '_blank');
    } catch (error) {
      console.error('Telegram share error:', error);
    }
  };

  // Handle LinkedIn sharing
  const handleLinkedInShare = () => {
    try {
      const shareUrl = generateShareUrl();
      window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`, '_blank');
    } catch (error) {
      console.error('LinkedIn share error:', error);
    }
  };

  // Handle copy link
  const handleCopyLink = async () => {
    try {
      const shareUrl = generateShareUrl();
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy link:', error);
      // Fallback for older browsers
      try {
        const textArea = document.createElement('textarea');
        textArea.value = generateShareUrl();
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (fallbackError) {
        console.error('Fallback copy failed:', fallbackError);
      }
    }
  };

  // Handle download image
  const handleDownload = () => {
    try {
      if (!capturedImage) {
        console.error('No image to download');
        return;
      }

      const link = document.createElement('a');
      link.download = `comparison-${Date.now()}.png`;
      link.href = capturedImage;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Download failed:', error);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="share-card-modal-overlay" onClick={onClose}>
      <div className="share-card-modal" onClick={(e) => e.stopPropagation()}>
        <div className="share-card-modal-header">
          <h3>Share this Card</h3>
          <button className="share-card-modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        
        <div className="share-card-modal-content">
          {/* Card Preview */}
          <div className="card-preview-section">
            <div className="card-preview-label">Share Preview</div>
    
            <div className="card-preview-container">
              {isCapturing ? (
                <div className="capture-loading">
                  <div className="loading-spinner"></div>
                  <span>Creating shareable image...</span>
                </div>
              ) : capturedImage ? (
                <img 
                  src={capturedImage} 
                  alt="Shareable comparison preview" 
                  className="card-preview-image"
                  ref={previewRef}
                />
              ) : (
                <div className="capture-error">
                  <span>Failed to create shareable image</span>
                  <button onClick={captureCard} className="retry-button">
                    Retry
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Share Options */}
          <div className="share-options-section">
            <div className="share-options-label">Share Options</div>
            <div className="share-options-grid">
              {/* Row 1 */}
              <button 
                className="share-option-button whatsapp"
                onClick={handleWhatsAppShare}
                disabled={isCapturing}
              >
                <div className="share-option-icon">
                  <FaWhatsapp size={20} />
                </div>
                <span className="share-option-label">WhatsApp</span>
              </button>

              <button 
                className="share-option-button instagram"
                onClick={handleInstagramShare}
                disabled={isCapturing}
              >
                <div className="share-option-icon">
                  <FaInstagram size={20} />
                </div>
                <span className="share-option-label">Instagram</span>
              </button>

              <button 
                className="share-option-button facebook"
                onClick={handleFacebookShare}
              >
                <div className="share-option-icon">
                  <FaFacebook size={20} />
                </div>
                <span className="share-option-label">Facebook</span>
              </button>

              <button 
                className="share-option-button twitter"
                onClick={handleTwitterShare}
              >
                <div className="share-option-icon">
                  <FaTwitter size={20} />
                </div>
                <span className="share-option-label">X/Twitter</span>
              </button>

              {/* Row 2 */}
              <button 
                className="share-option-button telegram"
                onClick={handleTelegramShare}
              >
                <div className="share-option-icon">
                  <FaTelegram size={20} />
                </div>
                <span className="share-option-label">Telegram</span>
              </button>

              <button 
                className="share-option-button linkedin"
                onClick={handleLinkedInShare}
              >
                <div className="share-option-icon">
                  <FaLinkedin size={20} />
                </div>
                <span className="share-option-label">LinkedIn</span>
              </button>

              <button 
                className={`share-option-button copy-link ${copied ? 'copied' : ''}`}
                onClick={handleCopyLink}
              >
                <div className="share-option-icon">
                  <Copy size={18} />
                </div>
                <span className="share-option-label">
                  {copied ? 'Copied!' : 'Copy Link'}
                </span>
              </button>

              <button 
                className="share-option-button download"
                onClick={handleDownload}
                disabled={!capturedImage || isCapturing}
              >
                <div className="share-option-icon">
                  <Download size={18} />
                </div>
                <span className="share-option-label">Download</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShareCardModal;
