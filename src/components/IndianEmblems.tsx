import React from "react";

export const TricolourTopStrip: React.FC = () => (
  <div className="w-full h-[3px] grid grid-cols-3" aria-hidden="true">
    <div className="bg-[#FF9933]" />
    <div className="bg-white" />
    <div className="bg-[#138808]" />
  </div>
);

export const IndianTricolourFlag: React.FC<{ className?: string }> = ({
  className = "w-7 h-[19px]",
}) => {
  const spokes = Array.from({ length: 24 }, (_, i) => {
    const angle = (i * 15 * Math.PI) / 180;
    const x2 = 45 + Math.cos(angle) * 8.2;
    const y2 = 30 + Math.sin(angle) * 8.2;
    return <line key={i} x1={45} y1={30} x2={x2} y2={y2} stroke="#000080" strokeWidth="0.65" />;
  });

  return (
    <svg
      viewBox="0 0 90 60"
      className={`${className} rounded-[2px] border border-slate-300/60 shrink-0 shadow-xs`}
      role="img"
      aria-label="National Flag of India"
    >
      <rect width="90" height="20" y="0" fill="#FF9933" />
      <rect width="90" height="20" y="20" fill="#FFFFFF" />
      <rect width="90" height="20" y="40" fill="#138808" />
      <circle cx="45" cy="30" r="8.4" fill="none" stroke="#000080" strokeWidth="1.2" />
      <circle cx="45" cy="30" r="1.4" fill="#000080" />
      {spokes}
    </svg>
  );
};

export const ParivahanLogoMark: React.FC<{ className?: string }> = ({
  className = "w-10 h-10",
}) => {
  const spokes = Array.from({ length: 12 }, (_, i) => {
    const angle = (i * 30 * Math.PI) / 180;
    const x2 = 32 + Math.cos(angle) * 10;
    const y2 = 24 + Math.sin(angle) * 10;
    return <line key={i} x1={32} y1={24} x2={x2} y2={y2} stroke="#FCD34D" strokeWidth="1.1" />;
  });

  return (
    <svg
      viewBox="0 0 64 64"
      className={`${className} shrink-0`}
      role="img"
      aria-label="Parivahan One Transport Emblem"
    >
      <rect x="2" y="2" width="60" height="60" rx="12" fill="#0A1E33" stroke="#FF9933" strokeWidth="2.2" />
      {/* Highway Steering Wheel & Ashoka Chakra Inspired Motif */}
      <circle cx="32" cy="24" r="12" fill="none" stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="32" cy="24" r="2.6" fill="#FF9933" />
      {spokes}
      {/* Express Highway Perspective Ribbon */}
      <path d="M14 50 L26 37 H38 L50 50 Z" fill="#1E3A8A" stroke="#93C5FD" strokeWidth="1.2" />
      <line x1="32" y1="38" x2="32" y2="49" stroke="#FFFFFF" strokeWidth="1.6" strokeDasharray="3 2" />
      {/* Tricolour Base Accent */}
      <rect x="10" y="53" width="14.5" height="3" rx="1" fill="#FF9933" />
      <rect x="24.75" y="53" width="14.5" height="3" rx="1" fill="#FFFFFF" />
      <rect x="39.5" y="53" width="14.5" height="3" rx="1" fill="#138808" />
    </svg>
  );
};
