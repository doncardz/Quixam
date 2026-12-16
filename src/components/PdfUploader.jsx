import React, { useRef, useState } from 'react';
import { parsePdfFile } from '../utils/pdfParser';

function PixelSantaHat() {
  return (
    <svg
      width="34"
      height="28"
      viewBox="0 0 17 14"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="inline-block -mt-4 -mr-2 select-none"
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    >
      <rect x="6" y="1" width="5" height="2" fill="#000" />
      <rect x="4" y="3" width="9" height="2" fill="#000" />
      <rect x="2" y="5" width="11" height="4" fill="#000" />
      <rect x="0" y="9" width="14" height="5" fill="#000" />
      <rect x="13" y="4" width="4" height="4" fill="#000" />
      <rect x="6" y="2" width="5" height="2" fill="#e43b44" />
      <rect x="4" y="4" width="8" height="2" fill="#e43b44" />
      <rect x="3" y="6" width="9" height="3" fill="#e43b44" />
      <rect x="12" y="5" width="2" height="2" fill="#e43b44" />
      <rect x="1" y="10" width="12" height="3" fill="#f4f1de" />
      <rect x="14" y="5" width="2" height="2" fill="#ffffff" />
    </svg>
  );
}

export default function PdfUploader({
  onDeckLoaded,
  onLoadSample,
  bgmEnabled,
  onToggleBgm,
  soundEnabled,
  onToggleSound,
}) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [progress, setProgress] = useState({ page: 0, totalPages: 0 });
  const [error, setError] = useState('');

  const handleFile = async (file) => {
    if (!file) return;
    setError('');

    const isPdf =
      file.type === 'application/pdf' ||
      file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('INVALID CARTRIDGE! Please upload a .PDF file.');
      return;
    }

    setIsParsing(true);
    setProgress({ page: 0, totalPages: 0 });

    try {
      const parsed = await parsePdfFile(file, (prog) => {
        setProgress(prog);
      });

      onDeckLoaded({
        title: parsed.title,
        questions: parsed.questions,
        hasAnswerKey: parsed.hasAnswerKey,
        selfCheckMode: !parsed.hasAnswerKey,
        totalPages: parsed.totalPages,
      });
    } catch (err) {
      setError(
        err?.message || 'Failed to parse PDF. Please check the file and try again.'
      );
    } finally {
      setIsParsing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const droppedFile = e.dataTransfer?.files?.[0];
    if (droppedFile) {
      handleFile(droppedFile);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  return (
    <div className="w-full max-w-xl mx-auto px-3 py-3 flex flex-col items-center">
      {/* Compact Audio Controls Row */}
      <div className="w-full flex items-center justify-between mb-2">
        <span className="pixel-badge bg-[#e43b44] text-white !text-[9px]">
          ❄ XMAS EDITION
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleBgm}
            className={`pixel-btn px-2.5 py-1.5 !text-[9px] ${
              bgmEnabled
                ? 'bg-[#38b764] hover:bg-[#42cb71] text-white'
                : 'bg-[#232742] hover:bg-[#313a63] text-[#f4f1de]'
            }`}
          >
            {bgmEnabled ? '♫ XMAS BGM: ON' : '♫ XMAS BGM: OFF'}
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            className="pixel-btn px-2 py-1.5 bg-[#3b4678] hover:bg-[#4b5896] text-[#f4f1de] !text-[9px]"
          >
            {soundEnabled ? '♪ SFX: ON' : '♪ SFX: OFF'}
          </button>
        </div>
      </div>

      {/* Compact Arcade Title with Pixel Santa Hat */}
      <div className="text-center mb-3 select-none">
        <div className="inline-flex items-start justify-center">
          <PixelSantaHat />
          <h1
            className="font-pixel text-3xl sm:text-5xl text-[#ffcd75] tracking-wider leading-tight"
            style={{
              textShadow:
                '3px 3px 0px #000, -2px -2px 0px #000, 2px -2px 0px #000, -2px 2px 0px #000, 0px 5px 0px #e43b44',
            }}
          >
            QUIXAM
          </h1>
        </div>
        <p className="mt-1 font-retro text-xs sm:text-sm text-[#f4f1de]/95 drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
          8-Bit Retro PDF Exam Reviewer • Auto-Check &amp; Untimed
        </p>
      </div>

      {/* Compact Cartridge Upload Card */}
      <div className="pixel-card w-full overflow-hidden">
        <div className="h-2.5 w-full candy-cane-bar border-b-4 border-black" />
        <div className="p-4 sm:p-5">
          {/* Dropzone */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => !isParsing && fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !isParsing) {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            className={`relative border-4 border-dashed border-black p-4 sm:p-5 text-center transition-colors cursor-pointer ${
              isDragging
                ? 'bg-[#ffcd75]/75'
                : 'bg-[#e9e4c9] hover:bg-[#ffcd75]/35'
            } ${isParsing ? 'pointer-events-none opacity-80' : ''}`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => handleFile(e.target.files?.[0])}
              className="hidden"
              aria-label="Upload PDF reviewer file"
            />

            <div className="mx-auto mb-2 w-11 h-11 border-4 border-black bg-[#e43b44] flex items-center justify-center shadow-[3px_3px_0px_#000] animate-pixel-bounce">
              <span className="font-pixel text-[#ffcd75] text-xs">PDF</span>
            </div>

            {isParsing ? (
              <div className="space-y-2">
                <p className="font-pixel text-xs text-[#1a1c2c]">
                  READING CARTRIDGE...
                </p>
                <p className="font-retro text-xs font-bold text-[#29366f]">
                  {progress.totalPages > 0
                    ? `Scanning Page ${progress.page} / ${progress.totalPages}`
                    : 'Initializing PDF parser...'}
                </p>
                <div className="w-full max-w-xs mx-auto h-4 border-2 border-black bg-[#1a1c2c] p-0.5">
                  <div
                    className="h-full bg-[#38b764] transition-all duration-150"
                    style={{
                      width:
                        progress.totalPages > 0
                          ? `${Math.round(
                              (progress.page / progress.totalPages) * 100
                            )}%`
                          : '30%',
                    }}
                  />
                </div>
              </div>
            ) : (
              <>
                <p className="font-pixel text-xs sm:text-sm text-[#1a1c2c]">
                  INSERT PDF TO START
                </p>
                <p className="mt-1 font-retro text-xs text-[#1a1c2c]/80">
                  Drag &amp; drop <span className="font-bold">.pdf</span> here
                  or click to browse
                </p>
                <div className="mt-2 inline-block font-pixel text-[9px] text-[#e43b44] animate-blink">
                  ▼ DROP CARTRIDGE HERE ▼
                </div>
              </>
            )}
          </div>

          {/* Auto-Detection Capabilities Note */}
          <div className="mt-3 px-2.5 py-2 border-2 border-black bg-[#e9e4c9]/75 font-retro text-[11px] text-[#1a1c2c]/90">
            <strong>Auto-Check Quiz:</strong> Automatically detects answers from{' '}
            <strong>bold</strong>, <strong>highlighted</strong>,{' '}
            <strong>colored</strong>, <strong>*marked</strong>,{' '}
            <code>Answer:</code>, or <code>Answer Key</code> PDFs.
          </div>

          {/* Error Message */}
          {error && (
            <div
              role="alert"
              className="mt-3 border-4 border-black bg-[#e43b44] text-[#f4f1de] p-2.5 shadow-[3px_3px_0px_#000] animate-pop-in"
            >
              <p className="font-pixel text-[9px] mb-0.5">✖ PARSE ERROR</p>
              <p className="font-retro text-xs leading-snug">{error}</p>
            </div>
          )}

          {/* Load Sample Deck */}
          <div className="mt-3.5 pt-3 border-t-2 border-black/15 flex flex-col sm:flex-row items-center justify-between gap-2.5">
            <span className="font-retro text-xs text-[#1a1c2c]/80 text-center sm:text-left">
              No PDF yet? Try 5 OOP &amp; DSA questions:
            </span>
            <button
              type="button"
              disabled={isParsing}
              onClick={() => onLoadSample()}
              className="pixel-btn w-full sm:w-auto px-4 py-2.5 bg-[#38b764] hover:bg-[#42cb71] text-white !text-[10px] sm:!text-xs shrink-0"
            >
              <span>▶</span>
              <span>LOAD SAMPLE DECK</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
