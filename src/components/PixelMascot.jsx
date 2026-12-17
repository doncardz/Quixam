import React from 'react';

/**
 * Quixam Pixel Owl Mascot — dynamically dresses up for the active theme:
 * - 'xmas': Santa Claus hat with white trim + red Santa coat & golden belt
 * - 'meadow': Scholarly green owl with round glasses & cozy cream belly
 * - 'night': Sleepy indigo owl with starry navy nightcap & warm golden scarf
 */
export function PixelOwlMascot({ theme = 'xmas', size = 36, className = '' }) {
  const isXmas = theme === 'xmas';
  const isNight = theme === 'night';

  const bodyMain = isNight ? '#3d4c7a' : '#2f7a4b';
  const bodyDark = isNight ? '#2a3559' : '#1f5a35';
  const belly = '#f7f1de';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none shrink-0 ${className}`}
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    >
      {/* === HEADGEAR BY THEME === */}
      {isXmas && (
        <>
          {/* Santa Hat Outline & Red Cap */}
          <rect x="5" y="0" width="5" height="1" fill="#18181b" />
          <rect x="4" y="1" width="7" height="1" fill="#d62839" />
          <rect x="3" y="2" width="9" height="1" fill="#d62839" />
          <rect x="11" y="2" width="2" height="2" fill="#d62839" />
          {/* Pom-pom */}
          <rect x="13" y="3" width="2" height="2" fill="#ffffff" />
          <rect x="13" y="4" width="1" height="1" fill="#e5e7eb" />
          {/* White fur trim */}
          <rect x="2" y="3" width="11" height="2" fill="#ffffff" />
          <rect x="2" y="4" width="11" height="1" fill="#e5e7eb" />
        </>
      )}

      {isNight && (
        <>
          {/* Cozy Navy Nightcap */}
          <rect x="5" y="0" width="5" height="1" fill="#1e293b" />
          <rect x="4" y="1" width="7" height="2" fill="#2c3e75" />
          <rect x="11" y="2" width="2" height="2" fill="#2c3e75" />
          <rect x="6" y="2" width="1" height="1" fill="#f5c451" />
          <rect x="9" y="1" width="1" height="1" fill="#f5c451" />
          {/* Nightcap gold pom-pom */}
          <rect x="13" y="3" width="2" height="2" fill="#f5c451" />
          {/* Trim */}
          <rect x="3" y="3" width="10" height="1" fill="#e5a93b" />
        </>
      )}

      {!isXmas && !isNight && (
        <>
          {/* Classic Owl Ear Tufts */}
          <rect x="3" y="2" width="2" height="2" fill={bodyDark} />
          <rect x="11" y="2" width="2" height="2" fill={bodyDark} />
          <rect x="4" y="3" width="8" height="1" fill={bodyMain} />
        </>
      )}

      {/* === OWL HEAD & BODY === */}
      <rect x="3" y="4" width="10" height="8" fill={bodyMain} />
      <rect x="2" y="5" width="1" height="6" fill={bodyDark} />
      <rect x="13" y="5" width="1" height="6" fill={bodyDark} />

      {/* Eyes (crisp white sclera + dark pupils) */}
      <rect x="4" y="5" width="3" height="3" fill="#ffffff" />
      <rect x="9" y="5" width="3" height="3" fill="#ffffff" />
      <rect x="5" y="6" width="1" height="1" fill="#18181b" />
      <rect x="10" y="6" width="1" height="1" fill="#18181b" />

      {/* Scholarly glasses on Meadow theme */}
      {!isXmas && !isNight && (
        <>
          <rect x="4" y="5" width="3" height="1" fill="#18181b" fillOpacity="0.25" />
          <rect x="7" y="6" width="2" height="1" fill="#18181b" />
          <rect x="9" y="5" width="3" height="1" fill="#18181b" fillOpacity="0.25" />
        </>
      )}

      {/* Beak */}
      <rect x="7" y="7" width="2" height="2" fill="#f59e0b" />

      {/* === OUTFIT / TORSO === */}
      {isXmas ? (
        <>
          {/* Red Santa Coat */}
          <rect x="3" y="9" width="10" height="5" fill="#d62839" />
          {/* White vertical fur center trim */}
          <rect x="7" y="9" width="2" height="5" fill="#ffffff" />
          {/* Black belt & Gold buckle */}
          <rect x="3" y="12" width="10" height="1" fill="#18181b" />
          <rect x="7" y="12" width="2" height="1" fill="#f5c451" />
          {/* White coat bottom hem */}
          <rect x="3" y="13" width="10" height="1" fill="#ffffff" />
        </>
      ) : isNight ? (
        <>
          {/* Cozy Golden Scarf */}
          <rect x="3" y="9" width="10" height="2" fill="#e5a93b" />
          <rect x="10" y="11" width="2" height="2" fill="#d97706" />
          {/* Belly */}
          <rect x="5" y="11" width="5" height="3" fill={belly} />
          <rect x="3" y="11" width="2" height="3" fill={bodyDark} />
          <rect x="12" y="11" width="1" height="3" fill={bodyDark} />
        </>
      ) : (
        <>
          {/* Classic Meadow Owl Belly & Tiny Open Book */}
          <rect x="5" y="9" width="6" height="5" fill={belly} />
          <rect x="6" y="10" width="1" height="1" fill="#d6cbb0" />
          <rect x="9" y="10" width="1" height="1" fill="#d6cbb0" />
          <rect x="3" y="9" width="2" height="4" fill={bodyDark} />
          <rect x="11" y="9" width="2" height="4" fill={bodyDark} />
        </>
      )}

      {/* Feet */}
      <rect x="5" y="14" width="2" height="1" fill="#f59e0b" />
      <rect x="9" y="14" width="2" height="1" fill="#f59e0b" />
    </svg>
  );
}

/**
 * Tiny friendly pixel chick companion for the Upload/Home meadow/snow scene
 */
export function PixelChick({ theme = 'xmas', size = 28, className = '' }) {
  const isXmas = theme === 'xmas';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none shrink-0 ${className}`}
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    >
      {isXmas && (
        <>
          <rect x="4" y="1" width="4" height="1" fill="#d62839" />
          <rect x="3" y="2" width="6" height="1" fill="#ffffff" />
        </>
      )}
      <rect x="3" y="3" width="6" height="6" fill="#ffd166" />
      <rect x="2" y="5" width="1" height="3" fill="#f4b942" />
      <rect x="9" y="5" width="1" height="3" fill="#f4b942" />
      <rect x="4" y="5" width="1" height="1" fill="#18181b" />
      <rect x="7" y="5" width="1" height="1" fill="#18181b" />
      <rect x="5" y="6" width="2" height="1" fill="#f97316" />
      {isXmas && <rect x="3" y="7" width="6" height="1" fill="#1b7a43" />}
      <rect x="4" y="9" width="1" height="2" fill="#f97316" />
      <rect x="7" y="9" width="1" height="2" fill="#f97316" />
    </svg>
  );
}
