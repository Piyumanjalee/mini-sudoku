import React from 'react';

/**
 * GameBoard Component
 * Renders a 6x6 Sudoku grid, styled with borders dividing the grid into six 2x3 subgrids.
 * 
 * Props:
 * - grid: 2D array [row][col] of cells containing { value, isOriginal, isError }
 * - selectedCell: { r, c } or null indicating the currently active cell
 * - onSelectCell: callback (r, c) when a cell is clicked
 */
const GameBoard = ({ grid, selectedCell, onSelectCell }) => {
  // Check if a cell is highlighted (in the same row or column as the selected cell)
  const isHighlighted = (r, c) => {
    if (!selectedCell) return false;
    return r === selectedCell.r || c === selectedCell.c;
  };

  // Check if a cell has the same value as the selected cell (for duplicate value highlighting)
  const isSameValue = (r, c) => {
    if (!selectedCell) return false;
    const selectedVal = grid[selectedCell.r][selectedCell.c].value;
    return selectedVal !== 0 && grid[r][c].value === selectedVal;
  };

  return (
    <div className="relative p-1.5 bg-slate-900/60 backdrop-blur-md rounded-3xl border border-slate-700/40 shadow-2xl overflow-hidden max-w-md w-full mx-auto">
      <div className="grid grid-cols-6 gap-0 bg-slate-850 rounded-[18px] overflow-hidden">
        {grid.map((row, rIndex) =>
          row.map((cell, cIndex) => {
            const isSelected = selectedCell && selectedCell.r === rIndex && selectedCell.c === cIndex;
            const highlighted = isHighlighted(rIndex, cIndex);
            const sameValue = isSameValue(rIndex, cIndex);
            
            // Determine border styles for 2x3 blocks
            const borderTop = rIndex === 0 ? 'border-t-4' : 'border-t';
            const borderBottom = (rIndex === 1 || rIndex === 3 || rIndex === 5) ? 'border-b-4' : 'border-b';
            const borderLeft = cIndex === 0 ? 'border-l-4' : 'border-l';
            const borderRight = (cIndex === 2 || cIndex === 5) ? 'border-r-4' : 'border-r';

            // Apply selected glow or default divider colors
            const borderTopColor = isSelected ? 'border-t-blue-400' : (rIndex === 0 ? 'border-t-slate-400' : 'border-t-slate-800/40');
            const borderBottomColor = isSelected ? 'border-b-blue-400' : ((rIndex === 1 || rIndex === 3 || rIndex === 5) ? 'border-b-slate-400' : 'border-b-slate-800/40');
            const borderLeftColor = isSelected ? 'border-l-blue-400' : (cIndex === 0 ? 'border-l-slate-400' : 'border-l-slate-800/40');
            const borderRightColor = isSelected ? 'border-r-blue-400' : ((cIndex === 2 || cIndex === 5) ? 'border-r-slate-400' : 'border-r-slate-800/40');

            // Determine background, shadow depth, and text colors based on state
            let bgClass = 'bg-slate-800/40 hover:bg-indigo-600/15';
            let textClass = cell.isOriginal ? 'text-slate-100 font-bold' : 'text-blue-400 font-medium';
            let shadowClass = 'shadow-[inset_0_2px_4px_rgba(0,0,0,0.45)] hover:shadow-[inset_0_2px_4px_rgba(0,0,0,0.35),0_0_12px_rgba(99,102,241,0.4)]';
            let scaleClass = 'hover:scale-[1.04] hover:border-indigo-400/40';
            let zClass = 'z-0 hover:z-10';
            let animClass = '';

            if (isSelected) {
              bgClass = 'bg-blue-600/30 hover:bg-blue-600/40';
              shadowClass = 'shadow-[inset_0_2px_4px_rgba(0,0,0,0.35),0_0_20px_rgba(59,130,246,0.65)]';
              scaleClass = 'scale-[1.03]';
              zClass = 'z-10'; // Elevate to display glow on top of adjacent cell borders
            } else if (cell.isError) {
              bgClass = 'bg-red-500/20 hover:bg-red-500/30 animate-pulse';
              textClass = 'text-red-400 font-bold';
              scaleClass = 'hover:scale-[1.03]';
            } else if (sameValue) {
              bgClass = 'bg-indigo-500/25 hover:bg-indigo-500/35';
              scaleClass = 'hover:scale-[1.04] scale-[1.01]';
            } else if (highlighted) {
              bgClass = 'bg-slate-700/20 hover:bg-slate-700/30';
              scaleClass = 'hover:scale-[1.04]';
            }

            if (cell.isCompletedGroup) {
              animClass = 'animate-success-glow';
              if (!isSelected && !cell.isError) {
                textClass = cell.isOriginal ? 'text-slate-100 font-black' : 'text-emerald-400 font-bold';
              }
            }

            return (
              <button
                key={`${rIndex}-${cIndex}-${cell.completionKey || ''}`}
                onClick={() => onSelectCell(rIndex, cIndex)}
                className={`
                  aspect-square flex items-center justify-center 
                  text-xl sm:text-2xl md:text-3xl transition-all duration-150 outline-none select-none
                  ${borderTop} ${borderBottom} ${borderLeft} ${borderRight}
                  ${borderTopColor} ${borderBottomColor} ${borderLeftColor} ${borderRightColor}
                  ${bgClass} ${textClass} ${shadowClass} ${scaleClass} ${zClass} ${animClass}
                `}
                aria-label={`Cell at row ${rIndex + 1}, column ${cIndex + 1}. Value: ${cell.value || 'Empty'}`}
              >
                {cell.value !== 0 ? cell.value : ''}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

export default GameBoard;
