import React from "react";

const CompareProIcon = ({ width = 32, height = 32 }) => (
  <div 
    style={{ 
      width: width, 
      height: height, 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      fontSize: Math.min(width, height) * 0.6,
      fontWeight: 700,
      letterSpacing: '1px'
    }}
  >
    <span style={{ color: '#e5e7eb' }}>T</span>
    <span style={{ color: '#ef4444' }}>Z</span>
  </div>
);

export default CompareProIcon; 