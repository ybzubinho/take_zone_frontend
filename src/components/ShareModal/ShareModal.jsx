import React, { useState } from 'react';
import './ShareModal.css';
import { formatPlayerNameFromParts } from '../../lib/utils/nameFormatter';

const ShareModal = ({ isOpen, onClose, comparison }) => {
  const [copied, setCopied] = useState(false);

  // Reset copied state when modal opens
  React.useEffect(() => {
    if (isOpen) {
      setCopied(false);
    }
  }, [isOpen]);

  if (!isOpen || !comparison) return null;

  const generateShareText = () => {
    const title = `${formatPlayerNameFromParts(comparison.playerA.firstname, comparison.playerA.lastname)} vs ${formatPlayerNameFromParts(comparison.playerB.firstname, comparison.playerB.lastname)}`;
    const reason = comparison.reason;
    return `Check out this player comparison: ${title} - ${reason}`;
  };

  const generateShareUrl = () => {
    // Use production URL for sharing
    const productionUrl = 'https://zubair-comparison-web-app.vercel.app';
    
    // Check if we're in development or production
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      // In development, use production URL for sharing
      return `${productionUrl}/comparison/${comparison.id}`;
    } else {
      // In production, use current URL
      return `${window.location.origin}/comparison/${comparison.id}`;
    }
  };

  const shareData = {
    title: `${formatPlayerNameFromParts(comparison.playerA.firstname, comparison.playerA.lastname)} vs ${formatPlayerNameFromParts(comparison.playerB.firstname, comparison.playerB.lastname)}`,
    text: generateShareText(),
    url: generateShareUrl()
  };

  const handleShare = async (platform) => {
    const shareText = generateShareText();
    const shareUrl = generateShareUrl();

    try {
      switch (platform) {
        case 'whatsapp':
          window.open(`https://wa.me/?text=${encodeURIComponent(shareText + ' ' + shareUrl)}`, '_blank');
          break;
        case 'twitter':
          window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`, '_blank');
          break;
        case 'facebook':
          window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(shareText)}`, '_blank');
          break;
        case 'linkedin':
          window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`, '_blank');
          break;
        case 'email':
          window.open(`mailto:?subject=${encodeURIComponent(shareData.title)}&body=${encodeURIComponent(shareText + '\n\n' + shareUrl)}`, '_blank');
          break;
        case 'native':
          if (navigator.share) {
            await navigator.share(shareData);
          } else {
            // Fallback to copy link
            handleCopyLink();
          }
          break;
        case 'copy':
          handleCopyLink();
          break;
        default:
          break;
      }
      
      window.showToast(`Shared on ${platform}!`, 'success', 2000);
    } catch (error) {
      console.error('Error sharing:', error);
      window.showToast('Failed to share. Please try again.', 'error', 3000);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(generateShareUrl());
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
          <h3>Share Comparison</h3>
          <button className="share-modal-close" onClick={onClose}>
            ×
          </button>
        </div>
        
        <div className="share-modal-content">
          <div className="share-preview">
            <div className="share-preview-title">
              {formatPlayerNameFromParts(comparison.playerA.firstname, comparison.playerA.lastname)} vs {formatPlayerNameFromParts(comparison.playerB.firstname, comparison.playerB.lastname)}
            </div>
            <div className="share-preview-reason">
              {comparison.reason}
            </div>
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

export default ShareModal; 