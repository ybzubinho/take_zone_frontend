import React from 'react';
import './ConfirmModal/ConfirmModal.css';

const ThemedModal = ({ isOpen, onClose, title, message, icon = '🚧' }) => {
  if (!isOpen) return null;
  return (
    <div className="confirm-modal-overlay">
      <div className="confirm-modal">
        <div className="confirm-modal-header">
          <h3 className="confirm-modal-title">{title}</h3>
          <button className="confirm-modal-close" onClick={onClose}>×</button>
        </div>
        <div className="confirm-modal-content">
          <div className="confirm-modal-icon">{icon}</div>
          <p className="confirm-modal-message">{message}</p>
        </div>
      </div>
    </div>
  );
};

export default ThemedModal;