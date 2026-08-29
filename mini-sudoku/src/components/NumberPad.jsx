import React from 'react';

/**
 * NumberPad Component
 * Renders buttons from 1 to 6 in a grid, and an action panel row below containing
 * ↩️ (Undo), Clear Cell (with trash icon), and ↪️ (Redo) buttons.
 * Highly responsive and touch-friendly for small and large screens.
 * 
 * Props:
 * - onNumberClick: callback (num) when a number button is clicked
 * - onClearClick: callback () when the clear button is clicked
 * - selectedCell: the current active cell
 * - onUndo: callback () to undo the last move
 * - onRedo: callback () to redo the last move
 * - canUndo: boolean if undo is enabled
 * - canRedo: boolean if redo is enabled
 */
const NumberPad = ({ 
  onNumberClick, 
  onClearClick, 
  selectedCell,
  onUndo,
  onRedo,
  canUndo,
  canRedo
}) => {
  return (
    <div className="w-full max-w-md mx-auto mt-5 sm:mt-6">
      {/* 1-6 Numbers Row */}
      <div className="grid grid-cols-6 gap-2.5 sm:gap-3">
        {[1, 2, 3, 4, 5, 6].map((num) => (
          <button
            key={num}
            onClick={() => onNumberClick(num)}
            disabled={!selectedCell}
            className={`
              aspect-square flex items-center justify-center text-xl sm:text-2xl font-bold 
              rounded-full border transition-all duration-150 select-none outline-none
              ${selectedCell 
                ? 'bg-slate-900/60 border-blue-500/30 text-blue-400 hover:text-white hover:bg-blue-600/90 hover:border-blue-400 hover:scale-108 active:scale-92 cursor-pointer shadow-[0_0_10px_rgba(59,130,246,0.15)] hover:shadow-[0_0_15px_rgba(59,130,246,0.4)]' 
                : 'bg-slate-900/10 text-slate-700 border-slate-900/25 cursor-not-allowed'}
            `}
            aria-label={`Insert number ${num}`}
          >
            {num}
          </button>
        ))}
      </div>
      
      {/* Undo, Clear Cell, & Redo Action Row */}
      <div className="flex gap-2 mt-3">
        {/* Undo Button */}
        <button
          onClick={onUndo}
          disabled={!canUndo}
          className={`
            flex-1 py-3 flex items-center justify-center text-xs sm:text-sm font-bold 
            rounded-2xl border transition-all duration-150 select-none outline-none
            ${canUndo 
              ? 'bg-slate-900/60 border-slate-700/50 text-slate-300 hover:text-white hover:bg-slate-800 hover:border-slate-500 hover:scale-[1.04] active:scale-[0.96] cursor-pointer shadow-[0_0_10px_rgba(100,116,139,0.15)]' 
              : 'bg-slate-900/10 text-slate-700 border-slate-900/25 cursor-not-allowed'}
          `}
          title="Undo last action"
          aria-label="Undo"
        >
          ↩️ Undo
        </button>

        {/* Clear Button */}
        <button
          onClick={onClearClick}
          disabled={!selectedCell}
          className={`
            flex-[1.5] py-3 flex items-center justify-center text-xs sm:text-sm font-extrabold 
            rounded-2xl border transition-all duration-150 select-none outline-none
            ${selectedCell 
              ? 'bg-slate-900/60 border-red-500/30 text-red-400 hover:text-white hover:bg-red-650 hover:border-red-400 hover:scale-[1.04] active:scale-[0.96] cursor-pointer shadow-[0_0_10px_rgba(239,68,68,0.15)] hover:shadow-[0_0_15px_rgba(239,68,68,0.4)]' 
              : 'bg-slate-900/10 text-slate-700 border-slate-900/25 cursor-not-allowed'}
          `}
          title="Clear cell"
          aria-label="Clear cell value"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          Clear
        </button>

        {/* Redo Button */}
        <button
          onClick={onRedo}
          disabled={!canRedo}
          className={`
            flex-1 py-3 flex items-center justify-center text-xs sm:text-sm font-bold 
            rounded-2xl border transition-all duration-150 select-none outline-none
            ${canRedo 
              ? 'bg-slate-900/60 border-slate-700/50 text-slate-300 hover:text-white hover:bg-slate-800 hover:border-slate-500 hover:scale-[1.04] active:scale-[0.96] cursor-pointer shadow-[0_0_10px_rgba(100,116,139,0.15)]' 
              : 'bg-slate-900/10 text-slate-700 border-slate-900/25 cursor-not-allowed'}
          `}
          title="Redo last action"
          aria-label="Redo"
        >
          Redo ↪️
        </button>
      </div>
    </div>
  );
};

export default NumberPad;
