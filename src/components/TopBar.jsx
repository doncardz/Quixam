import React, { useEffect, useRef, useState } from 'react';
import {
  IconArrowLeft,
  IconCheck,
  IconChevronDown,
  IconDownload,
  IconLogOut,
  IconMoon,
  IconMusic,
  IconSliders,
  IconSmartphone,
  IconSnowflake,
  IconSun,
  IconUpload,
  IconVolume,
  IconX,
} from './Icons.jsx';
import { PixelOwlMascot } from './PixelMascot.jsx';

const THEMES = [
  { id: 'xmas', label: 'Xmas', desc: 'Santa Owl & snow', Icon: IconSnowflake },
  { id: 'meadow', label: 'Meadow', desc: 'Sunlit study day', Icon: IconSun },
  { id: 'night', label: 'Night', desc: 'Low-glare dark', Icon: IconMoon },
];

const BGM_OPTIONS = [
  { id: 'lofi', label: 'Lo-Fi Chill', sub: 'Warm study remix' },
  { id: 'xmas', label: 'Xmas 8-Bit', sub: 'Holiday chiptune medley' },
  { id: 'off', label: 'Music Off', sub: 'Silent focus' },
];

export default function TopBar({
  theme,
  onChangeTheme,
  bgmTrack,
  customBgmName,
  onSelectBgm,
  onUploadCustomBgm,
  soundEnabled,
  onToggleSound,
  deckTitle,
  showExit = false,
  onExit,
  pwaInstall,
}) {
  const [bgmOpen, setBgmOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [iosGuideOpen, setIosGuideOpen] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const bgmRef = useRef(null);
  const audioInputRef = useRef(null);

  useEffect(() => {
    if (!bgmOpen) return;
    const onOutside = (e) => {
      if (bgmRef.current && !bgmRef.current.contains(e.target)) {
        setBgmOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [bgmOpen]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setBgmOpen(false);
        setSheetOpen(false);
        setIosGuideOpen(false);
        setConfirmExit(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Lock background scroll while mobile sheet is open
  useEffect(() => {
    if (!sheetOpen && !iosGuideOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [sheetOpen, iosGuideOpen]);

  const activeBgmLabel =
    bgmTrack === 'lofi'
      ? 'Lo-Fi Chill'
      : bgmTrack === 'xmas'
      ? 'Xmas 8-Bit'
      : bgmTrack === 'custom'
      ? customBgmName || 'Custom'
      : 'Music';

  const handleInstallClick = async () => {
    if (pwaInstall?.canNativeInstall) {
      await pwaInstall.promptInstall();
      setSheetOpen(false);
    } else if (pwaInstall?.isIos) {
      setSheetOpen(false);
      setIosGuideOpen(true);
    }
  };

  return (
    <>
      <header
        className="sticky top-0 z-30 w-full border-b backdrop-blur-md transition-colors safe-top no-print"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--q-surface) 92%, transparent)',
          borderColor: 'var(--q-border)',
        }}
      >
        <div className="max-w-5xl mx-auto px-3.5 sm:px-6 h-14 flex items-center justify-between gap-2.5">
          {/* Left: Brand or Mobile Quiz Back */}
          <div className="flex items-center gap-2 min-w-0">
            {showExit && onExit ? (
              <div className="flex sm:hidden items-center gap-1.5 min-w-0">
                {!confirmExit ? (
                  <button
                    type="button"
                    onClick={() => setConfirmExit(true)}
                    aria-label="Leave quiz"
                    className="w-10 h-10 -ml-1.5 rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
                    style={{ color: 'var(--q-ink)' }}
                  >
                    <IconArrowLeft size={19} />
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-1 animate-fade-up">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmExit(false);
                        onExit();
                      }}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                      style={{ backgroundColor: 'var(--q-error)' }}
                    >
                      Leave
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmExit(false)}
                      className="px-2 py-1.5 rounded-lg text-xs font-medium border cursor-pointer"
                      style={{
                        backgroundColor: 'var(--q-surface)',
                        borderColor: 'var(--q-border)',
                        color: 'var(--q-ink)',
                      }}
                    >
                      Stay
                    </button>
                  </div>
                )}
                {!confirmExit && (
                  <div className="flex items-center gap-2 min-w-0">
                    <PixelOwlMascot theme={theme} size={26} />
                    <span className="font-bold text-sm truncate">
                      {deckTitle || 'quixam'}
                    </span>
                  </div>
                )}
              </div>
            ) : null}

            {/* Desktop Brand (and Mobile Home/Result Brand) */}
            <div
              className={`${
                showExit ? 'hidden sm:flex' : 'flex'
              } items-center gap-2 shrink-0`}
            >
              <PixelOwlMascot theme={theme} size={30} />
              <span
                className="font-extrabold text-lg tracking-tight"
                style={{ letterSpacing: '-0.025em' }}
              >
                quixam
              </span>
            </div>

            {deckTitle && (
              <span
                title={deckTitle}
                className="hidden md:inline-block text-xs font-medium px-2.5 py-1 rounded-full truncate max-w-[220px]"
                style={{
                  backgroundColor: 'var(--q-surface-muted)',
                  color: 'var(--q-ink-muted)',
                }}
              >
                {deckTitle}
              </span>
            )}
          </div>

          {/* Mobile Compact Controls (< 640px) */}
          <div className="flex sm:hidden items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              aria-label="Music status"
              className="h-10 px-2.5 rounded-xl border inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer"
              style={{
                backgroundColor:
                  bgmTrack !== 'off' ? 'var(--q-accent-soft)' : 'var(--q-surface)',
                borderColor:
                  bgmTrack !== 'off' ? 'var(--q-accent)' : 'var(--q-border)',
                color: bgmTrack !== 'off' ? 'var(--q-accent)' : 'var(--q-ink-muted)',
              }}
            >
              <IconMusic size={15} />
              {bgmTrack !== 'off' && (
                <span className="max-w-[68px] truncate font-semibold">
                  {activeBgmLabel}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              aria-label="Open theme, audio, and app settings"
              className="w-10 h-10 rounded-xl border inline-flex items-center justify-center cursor-pointer"
              style={{
                backgroundColor: 'var(--q-surface)',
                borderColor: 'var(--q-border)',
                color: 'var(--q-ink)',
              }}
            >
              <IconSliders size={17} />
            </button>
          </div>

          {/* Desktop Full Controls (>= 640px) */}
          <div className="hidden sm:flex items-center gap-2">
            {/* Theme Switcher */}
            <div
              className="inline-flex items-center p-0.5 rounded-lg border"
              style={{
                backgroundColor: 'var(--q-surface-muted)',
                borderColor: 'var(--q-border)',
              }}
              role="group"
              aria-label="Choose theme"
            >
              {THEMES.map(({ id, label, Icon }) => {
                const active = theme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onChangeTheme(id)}
                    title={`${label} theme`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--q-surface)' : 'transparent',
                      color: active ? 'var(--q-ink)' : 'var(--q-ink-muted)',
                      boxShadow: active ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                    }}
                  >
                    <Icon size={13} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* BGM Track Dropdown */}
            <div className="relative" ref={bgmRef}>
              <button
                type="button"
                onClick={() => setBgmOpen((o) => !o)}
                aria-expanded={bgmOpen}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer"
                style={{
                  backgroundColor:
                    bgmTrack !== 'off' ? 'var(--q-accent-soft)' : 'var(--q-surface)',
                  borderColor:
                    bgmTrack !== 'off' ? 'var(--q-accent)' : 'var(--q-border)',
                  color: bgmTrack !== 'off' ? 'var(--q-accent)' : 'var(--q-ink)',
                }}
              >
                <IconMusic size={14} />
                <span className="max-w-[96px] truncate">{activeBgmLabel}</span>
                <IconChevronDown size={13} />
              </button>

              {bgmOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 rounded-xl border p-1.5 shadow-lg animate-fade-up z-40"
                  style={{
                    backgroundColor: 'var(--q-surface)',
                    borderColor: 'var(--q-border)',
                  }}
                >
                  <div
                    className="px-2.5 py-1.5 text-[11px] font-semibold"
                    style={{ color: 'var(--q-ink-muted)' }}
                  >
                    Background Music
                  </div>

                  {BGM_OPTIONS.map((opt) => {
                    const selected = bgmTrack === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          onSelectBgm(opt.id);
                          setBgmOpen(false);
                        }}
                        className="w-full text-left px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer"
                        style={{
                          backgroundColor: selected
                            ? 'var(--q-surface-muted)'
                            : 'transparent',
                          color: 'var(--q-ink)',
                        }}
                      >
                        <div>
                          <div className="font-semibold">{opt.label}</div>
                          <div
                            className="text-[11px]"
                            style={{ color: 'var(--q-ink-muted)' }}
                          >
                            {opt.sub}
                          </div>
                        </div>
                        {selected && (
                          <IconCheck
                            size={14}
                            className="shrink-0"
                            style={{ color: 'var(--q-accent)' }}
                          />
                        )}
                      </button>
                    );
                  })}

                  <div
                    className="my-1 border-t"
                    style={{ borderColor: 'var(--q-border)' }}
                  />

                  <button
                    type="button"
                    onClick={() => audioInputRef.current?.click()}
                    className="w-full text-left px-2.5 py-2 rounded-lg flex items-center gap-2 text-xs font-medium transition-colors cursor-pointer"
                    style={{ color: 'var(--q-ink)' }}
                  >
                    <IconUpload size={14} />
                    <span className="truncate">
                      {bgmTrack === 'custom' && customBgmName
                        ? `Change: ${customBgmName}`
                        : 'Load custom .mp3 / .wav'}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* SFX Toggle */}
            <button
              type="button"
              onClick={onToggleSound}
              title={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer"
              style={{
                backgroundColor: 'var(--q-surface)',
                borderColor: 'var(--q-border)',
                color: soundEnabled ? 'var(--q-ink)' : 'var(--q-ink-muted)',
              }}
            >
              <IconVolume size={14} muted={!soundEnabled} />
              <span className="hidden md:inline">SFX</span>
            </button>

            {/* Desktop PWA Install Button (appears automatically when browser allows install) */}
            {pwaInstall?.canNativeInstall && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--q-accent-soft)',
                  borderColor: 'var(--q-accent)',
                  color: 'var(--q-accent)',
                }}
              >
                <IconDownload size={13} />
                <span>Install</span>
              </button>
            )}

            {/* Desktop Exit with inline confirm */}
            {showExit && onExit && (
              !confirmExit ? (
                <button
                  type="button"
                  onClick={() => setConfirmExit(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer"
                  style={{
                    backgroundColor: 'var(--q-surface)',
                    borderColor: 'var(--q-border)',
                    color: 'var(--q-ink-muted)',
                  }}
                >
                  <IconLogOut size={14} />
                  <span>Exit</span>
                </button>
              ) : (
                <div className="inline-flex items-center gap-1 animate-fade-up">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmExit(false);
                      onExit();
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: 'var(--q-error)' }}
                  >
                    Leave
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmExit(false)}
                    className="px-2 py-1.5 rounded-lg text-xs font-medium border cursor-pointer"
                    style={{
                      backgroundColor: 'var(--q-surface)',
                      borderColor: 'var(--q-border)',
                      color: 'var(--q-ink)',
                    }}
                  >
                    Stay
                  </button>
                </div>
              )
            )}
          </div>
        </div>
      </header>

      {/* Hidden shared audio file picker */}
      <input
        ref={audioInputRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onUploadCustomBgm(file);
            setBgmOpen(false);
            setSheetOpen(false);
          }
          e.target.value = '';
        }}
      />

      {/* MOBILE BOTTOM SHEET (Theme + Music + SFX + Install App) */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 sm:hidden flex items-end justify-center no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Quixam settings"
        >
          <div
            className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setSheetOpen(false)}
          />
          <div
            className="relative w-full max-w-lg rounded-t-2xl border-t p-5 pb-7 safe-bottom space-y-5 shadow-2xl animate-sheet-up max-h-[85vh] overflow-y-auto"
            style={{
              backgroundColor: 'var(--q-surface)',
              borderColor: 'var(--q-border)',
            }}
          >
            {/* Drag handle + header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PixelOwlMascot theme={theme} size={26} />
                <span className="font-bold text-base">Appearance &amp; Audio</span>
              </div>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Close settings"
                className="w-9 h-9 rounded-xl border inline-flex items-center justify-center cursor-pointer"
                style={{
                  borderColor: 'var(--q-border)',
                  color: 'var(--q-ink-muted)',
                }}
              >
                <IconX size={16} />
              </button>
            </div>

            {/* Theme Cards */}
            <div className="space-y-2">
              <div
                className="text-xs font-semibold"
                style={{ color: 'var(--q-ink-muted)' }}
              >
                Theme &amp; Mascot
              </div>
              <div className="grid grid-cols-3 gap-2">
                {THEMES.map(({ id, label, Icon }) => {
                  const active = theme === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChangeTheme(id)}
                      className="min-h-[64px] rounded-xl border p-2.5 flex flex-col items-center justify-center gap-1.5 text-xs font-semibold transition-all cursor-pointer"
                      style={{
                        backgroundColor: active
                          ? 'var(--q-accent-soft)'
                          : 'var(--q-surface-muted)',
                        borderColor: active ? 'var(--q-accent)' : 'var(--q-border)',
                        color: active ? 'var(--q-accent)' : 'var(--q-ink)',
                      }}
                    >
                      <Icon size={18} />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Background Music Selector */}
            <div className="space-y-2">
              <div
                className="text-xs font-semibold"
                style={{ color: 'var(--q-ink-muted)' }}
              >
                Background Music
              </div>
              <div className="space-y-1.5">
                {BGM_OPTIONS.map((opt) => {
                  const selected = bgmTrack === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSelectBgm(opt.id)}
                      className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-left cursor-pointer"
                      style={{
                        backgroundColor: selected
                          ? 'var(--q-accent-soft)'
                          : 'var(--q-surface)',
                        borderColor: selected
                          ? 'var(--q-accent)'
                          : 'var(--q-border)',
                      }}
                    >
                      <div>
                        <div className="text-sm font-semibold">{opt.label}</div>
                        <div
                          className="text-xs"
                          style={{ color: 'var(--q-ink-muted)' }}
                        >
                          {opt.sub}
                        </div>
                      </div>
                      {selected && (
                        <IconCheck size={16} style={{ color: 'var(--q-accent)' }} />
                      )}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => audioInputRef.current?.click()}
                  className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-dashed flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer"
                  style={{
                    borderColor: 'var(--q-border-strong)',
                    color: 'var(--q-ink)',
                  }}
                >
                  <IconUpload size={15} />
                  <span>
                    {bgmTrack === 'custom' && customBgmName
                      ? `Custom: ${customBgmName}`
                      : 'Upload custom .mp3 / .wav'}
                  </span>
                </button>
              </div>
            </div>

            {/* Sound Effects Row */}
            <button
              type="button"
              onClick={onToggleSound}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border flex items-center justify-between text-sm font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--q-surface-muted)',
                borderColor: 'var(--q-border)',
              }}
            >
              <span className="inline-flex items-center gap-2">
                <IconVolume size={16} muted={!soundEnabled} />
                <span>Sound Effects (SFX)</span>
              </span>
              <span
                className="text-xs px-2.5 py-1 rounded-full font-semibold"
                style={{
                  backgroundColor: soundEnabled
                    ? 'var(--q-success-soft)'
                    : 'var(--q-surface)',
                  color: soundEnabled
                    ? 'var(--q-success)'
                    : 'var(--q-ink-muted)',
                }}
              >
                {soundEnabled ? 'On' : 'Muted'}
              </span>
            </button>

            {/* PWA Install Action inside Mobile Sheet */}
            {pwaInstall?.canShowInstallCta && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="q-btn-primary w-full"
              >
                <IconSmartphone size={16} />
                <span>Install Quixam as App</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* iOS Safari Add-to-Home-Screen Guide Modal */}
      {iosGuideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Install Quixam on iPhone or iPad"
        >
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={() => setIosGuideOpen(false)}
          />
          <div
            className="relative w-full max-w-sm rounded-2xl border p-5 space-y-4 shadow-2xl animate-sheet-up"
            style={{
              backgroundColor: 'var(--q-surface)',
              borderColor: 'var(--q-border)',
            }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PixelOwlMascot theme={theme} size={28} />
                <h2 className="font-bold text-base">Install Quixam</h2>
              </div>
              <button
                type="button"
                onClick={() => setIosGuideOpen(false)}
                aria-label="Close install instructions"
                className="w-8 h-8 rounded-lg border inline-flex items-center justify-center cursor-pointer"
                style={{ borderColor: 'var(--q-border)' }}
              >
                <IconX size={15} />
              </button>
            </div>
            <ol className="text-sm space-y-2.5 list-decimal list-inside leading-relaxed">
              <li>
                Tap the <strong>Share</strong> button in Safari&apos;s bottom
                toolbar.
              </li>
              <li>
                Scroll down and tap <strong>Add to Home Screen</strong>.
              </li>
              <li>
                Tap <strong>Add</strong> to open Quixam full-screen like a native
                app—even offline.
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setIosGuideOpen(false)}
              className="q-btn-primary w-full"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
