import React, { useState, useEffect, useCallback, useRef } from 'react';
import GameBoard from './components/GameBoard';
import NumberPad from './components/NumberPad';
import SplashScreen from './components/SplashScreen';
import confetti from 'canvas-confetti';

// Base solved 6x6 Sudoku grid
const BASE_GRID = [
  [1, 2, 3, 4, 5, 6],
  [4, 5, 6, 1, 2, 3],
  [2, 3, 4, 5, 6, 1],
  [5, 6, 1, 2, 3, 4],
  [3, 4, 5, 6, 1, 2],
  [6, 1, 2, 3, 4, 5]
];

// Helper to generate a random valid solved board by shuffling BASE_GRID
const generateSolvedBoard = () => {
  const board = BASE_GRID.map((row) => [...row]);

  // 1. Shuffle digits (1-6) mapping
  const digits = [1, 2, 3, 4, 5, 6];
  for (let i = digits.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [digits[i], digits[j]] = [digits[j], digits[i]];
  }
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      board[r][c] = digits[board[r][c] - 1];
    }
  }

  // 2. Shuffle row bands (rows 0-1, rows 2-3, rows 4-5)
  const swapRows = (r1, r2) => {
    const temp = board[r1];
    board[r1] = board[r2];
    board[r2] = temp;
  };
  if (Math.random() > 0.5) swapRows(0, 1);
  if (Math.random() > 0.5) swapRows(2, 3);
  if (Math.random() > 0.5) swapRows(4, 5);

  // 3. Shuffle column bands (cols 0-2, cols 3-5)
  const swapCols = (c1, c2) => {
    for (let r = 0; r < 6; r++) {
      const temp = board[r][c1];
      board[r][c1] = board[r][c2];
      board[r][c2] = temp;
    }
  };
  if (Math.random() > 0.5) swapCols(0, 1);
  if (Math.random() > 0.5) swapCols(1, 2);
  if (Math.random() > 0.5) swapCols(0, 2);

  if (Math.random() > 0.5) swapCols(3, 4);
  if (Math.random() > 0.5) swapCols(4, 5);
  if (Math.random() > 0.5) swapCols(3, 5);

  return board;
};

// Calculate number of clues based on difficulty and level
const getCluesCount = (diff, level) => {
  let baseClues = 24; // Easy
  if (diff === 'medium') baseClues = 18;
  if (diff === 'hard') baseClues = 12;

  // Reduce clues count by 1 for every level, capped at a reasonable minimum
  const targetClues = baseClues - (level - 1);

  let minClues = 16;
  if (diff === 'medium') minClues = 12;
  if (diff === 'hard') minClues = 9;

  return Math.max(targetClues, minClues);
};

// Generate a new puzzle dynamically
const generatePuzzle = (diff, level) => {
  const solved = generateSolvedBoard();
  const cluesCount = getCluesCount(diff, level);
  const cellsToRemove = 36 - cluesCount;

  // Gather all cell positions
  const positions = [];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      positions.push({ r, c });
    }
  }

  // Shuffle positions list using Fisher-Yates
  for (let i = positions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }

  // Clear cells
  const puzzle = solved.map((row) => [...row]);
  for (let i = 0; i < cellsToRemove; i++) {
    const { r, c } = positions[i];
    puzzle[r][c] = 0;
  }

  return puzzle;
};

// Calculate score details (base difficulty multiply + time bonus)
const calculateLevelScore = (diff, time) => {
  const baseScore = 100;
  let multiplier = 1;
  let targetTime = 90; // target completion time in seconds

  if (diff === 'medium') {
    multiplier = 2;
    targetTime = 150;
  } else if (diff === 'hard') {
    multiplier = 3;
    targetTime = 240;
  }

  const diffScore = baseScore * multiplier;
  const timeBonus = Math.max(0, (targetTime - time) * 2);

  return diffScore + timeBonus;
};

function App() {
  const [difficulty, setDifficulty] = useState('easy');
  const [currentLevel, setCurrentLevel] = useState(1);
  const [grid, setGrid] = useState([]);
  const [selectedCell, setSelectedCell] = useState(null);
  const [autoCheck, setAutoCheck] = useState(true);
  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [gameWon, setGameWon] = useState(false);
  const [timer, setTimer] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [score, setScore] = useState(0);
  const [gainedPoints, setGainedPoints] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [showGuide, setShowGuide] = useState(false);

  const timerRef = useRef(null);

  // Initialize Board
  const initGame = useCallback((diff = difficulty, lvl = currentLevel) => {
    const puzzle = generatePuzzle(diff, lvl);
    const initialGrid = puzzle.map((row) =>
      row.map((val) => ({
        value: val,
        isOriginal: val !== 0,
        isError: false
      }))
    );

    // Validate to set initial completion, error, and key states
    const { newGrid: validatedGrid } = validateGrid(initialGrid, false);
    
    setGrid(validatedGrid);
    setSelectedCell(null);
    setGameWon(false);
    setTimer(0);
    setIsPaused(false);
    
    // Set up history
    const initialHistoryState = JSON.stringify(validatedGrid);
    setHistory([initialHistoryState]);
    setHistoryIndex(0);
  }, [difficulty, currentLevel]);

  // Run on mount or difficulty change
  useEffect(() => {
    initGame();
  }, [initGame]);

  // Timer Effect
  useEffect(() => {
    if (!isPaused && !gameWon && !showSplash) {
      timerRef.current = setInterval(() => {
        setTimer((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }

    return () => clearInterval(timerRef.current);
  }, [isPaused, gameWon, showSplash]);

  // Load High Score from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('mini-sudoku-highscore');
    if (saved) {
      const parsed = parseInt(saved, 10);
      if (!isNaN(parsed)) {
        setHighScore(parsed);
      }
    }
  }, []);

  // Validate grid helper
  const validateGrid = (currentGrid, forceShowErrors = autoCheck) => {
    let hasConflicts = false;
    const newGrid = currentGrid.map((row) =>
      row.map((cell) => ({ ...cell, isError: false, isCompletedGroup: false }))
    );

    const markDuplicates = (cells) => {
      const seen = {};
      cells.forEach(({ r, c, val }) => {
        if (val === 0) return;
        if (seen[val]) {
          seen[val].push({ r, c });
        } else {
          seen[val] = [{ r, c }];
        }
      });

      Object.keys(seen).forEach((val) => {
        if (seen[val].length > 1) {
          hasConflicts = true;
          if (forceShowErrors) {
            seen[val].forEach(({ r, c }) => {
              newGrid[r][c].isError = true;
            });
          }
        }
      });
    };

    // Check rows
    const rowCompleteStatus = Array(6).fill(false);
    for (let r = 0; r < 6; r++) {
      const rowCells = [];
      const values = new Set();
      let isRowValid = true;
      for (let c = 0; c < 6; c++) {
        const val = newGrid[r][c].value;
        rowCells.push({ r, c, val });
        if (val === 0 || values.has(val)) {
          isRowValid = false;
        }
        values.add(val);
      }
      markDuplicates(rowCells);
      if (isRowValid && values.size === 6) {
        rowCompleteStatus[r] = true;
      }
    }

    // Check columns
    const colCompleteStatus = Array(6).fill(false);
    for (let c = 0; c < 6; c++) {
      const colCells = [];
      const values = new Set();
      let isColValid = true;
      for (let r = 0; r < 6; r++) {
        const val = newGrid[r][c].value;
        colCells.push({ r, c, val });
        if (val === 0 || values.has(val)) {
          isColValid = false;
        }
        values.add(val);
      }
      markDuplicates(colCells);
      if (isColValid && values.size === 6) {
        colCompleteStatus[c] = true;
      }
    }

    // Check 2x3 blocks
    const blockCompleteStatus = Array(6).fill(false);
    for (let block = 0; block < 6; block++) {
      const blockCells = [];
      const values = new Set();
      const startRow = Math.floor(block / 2) * 2;
      const startCol = (block % 2) * 3;
      let isBlockValid = true;
      for (let r = startRow; r < startRow + 2; r++) {
        for (let c = startCol; c < startCol + 3; c++) {
          const val = newGrid[r][c].value;
          blockCells.push({ r, c, val });
          if (val === 0 || values.has(val)) {
            isBlockValid = false;
          }
          values.add(val);
        }
      }
      markDuplicates(blockCells);
      if (isBlockValid && values.size === 6) {
        blockCompleteStatus[block] = true;
      }
    }

    // Apply isCompletedGroup flag to cells in completed groups
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const block = Math.floor(r / 2) * 2 + Math.floor(c / 3);
        const completedGroups = [];
        if (rowCompleteStatus[r]) completedGroups.push(`row-${r}`);
        if (colCompleteStatus[c]) completedGroups.push(`col-${c}`);
        if (blockCompleteStatus[block]) completedGroups.push(`block-${block}`);

        newGrid[r][c].isCompletedGroup = completedGroups.length > 0;
        newGrid[r][c].completionKey = completedGroups.join(',');
      }
    }

    // Check if the board is completely filled
    let isFilled = true;
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        if (newGrid[r][c].value === 0) {
          isFilled = false;
          break;
        }
      }
      if (!isFilled) break;
    }

    return { newGrid, hasConflicts, isFilled };
  };

  // Push new state to history
  const updateGridAndHistory = (newGrid) => {
    const { newGrid: validatedGrid, hasConflicts, isFilled } = validateGrid(newGrid);
    
    setGrid(validatedGrid);

    // Save to history
    const stateStr = JSON.stringify(validatedGrid);
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(stateStr);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);

    // Check Win Condition
    if (isFilled && !hasConflicts) {
      setGameWon(true);
      const gained = calculateLevelScore(difficulty, timer);
      const newScore = score + gained;
      setScore(newScore);
      setGainedPoints(gained);
      
      // Update high score if current score exceeds it
      if (newScore > highScore) {
        setHighScore(newScore);
        localStorage.setItem('mini-sudoku-highscore', newScore.toString());
      }

      // Celebrate with confetti!
      confetti({
        particleCount: 150,
        spread: 85,
        origin: { y: 0.6 }
      });
    }
  };

  // Update cell value
  const handleCellValue = useCallback((val) => {
    if (!selectedCell || gameWon || isPaused) return;
    const { r, c } = selectedCell;

    // Do not edit original puzzle cells
    if (grid[r][c].isOriginal) return;

    const newGrid = grid.map((row, rIdx) =>
      row.map((cell, cIdx) => {
        if (rIdx === r && cIdx === c) {
          return { ...cell, value: val };
        }
        return cell;
      })
    );

    updateGridAndHistory(newGrid);
  }, [selectedCell, grid, gameWon, isPaused, history, historyIndex]);

  // Handle number click on pad
  const handleNumberClick = (num) => {
    handleCellValue(num);
  };

  // Handle cell clear
  const handleClearClick = () => {
    handleCellValue(0);
  };

  // Cell Selection
  const handleSelectCell = (r, c) => {
    if (isPaused || gameWon) return;
    setSelectedCell({ r, c });
  };

  // Undo/Redo actions
  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevIndex = historyIndex - 1;
      const prevGrid = JSON.parse(history[prevIndex]);
      setGrid(prevGrid);
      setHistoryIndex(prevIndex);
      setSelectedCell(null);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextIndex = historyIndex + 1;
      const nextGrid = JSON.parse(history[nextIndex]);
      setGrid(nextGrid);
      setHistoryIndex(nextIndex);
      setSelectedCell(null);
    }
  };

  // Restart Current Puzzle
  const handleRestart = () => {
    const originalGrid = grid.map((row) =>
      row.map((cell) => ({
        ...cell,
        value: cell.isOriginal ? cell.value : 0,
        isError: false
      }))
    );
    updateGridAndHistory(originalGrid);
    setSelectedCell(null);
    setGameWon(false);
    setTimer(0);
  };

  // Keyboard navigation and input
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!selectedCell || gameWon || isPaused) return;
      const { r, c } = selectedCell;

      // Handle number inputs (1-6)
      if (e.key >= '1' && e.key <= '6') {
        handleCellValue(parseInt(e.key));
      }
      // Handle delete/backspace
      else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        handleCellValue(0);
      }
      // Handle arrow key navigation
      else if (e.key === 'ArrowUp' && r > 0) {
        setSelectedCell({ r: r - 1, c });
      } else if (e.key === 'ArrowDown' && r < 5) {
        setSelectedCell({ r: r + 1, c });
      } else if (e.key === 'ArrowLeft' && c > 0) {
        setSelectedCell({ r, c: c - 1 });
      } else if (e.key === 'ArrowRight' && c < 5) {
        setSelectedCell({ r, c: c + 1 });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCell, handleCellValue, gameWon, isPaused]);

  // Format Timer
  const formatTime = (timeInSeconds) => {
    const minutes = Math.floor(timeInSeconds / 60);
    const seconds = timeInSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  // Change difficulty
  const handleDifficultyChange = (e) => {
    const diff = e.target.value;
    setDifficulty(diff);
    setCurrentLevel(1);
    setScore(0);
    initGame(diff, 1);
  };

  // Start New Game from Level 1
  const handleNewGame = () => {
    setCurrentLevel(1);
    setScore(0);
    initGame(difficulty, 1);
  };

  // Next Level Progression
  const handleNextLevel = () => {
    const nextLvl = currentLevel + 1;
    setCurrentLevel(nextLvl);
    initGame(difficulty, nextLvl);
  };

  if (showSplash) {
    return <SplashScreen onComplete={() => setShowSplash(false)} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-3 sm:p-6 md:p-8">
      {/* Container Card */}
      <div className="w-full max-w-md bg-slate-900/40 border border-slate-800/80 rounded-3xl p-4 sm:p-6 md:p-8 backdrop-blur-xl shadow-2xl flex flex-col my-auto">
        
        {/* Header */}
        <header className="relative text-center mb-6">
          <h1 className="font-playful font-black text-3.5xl md:text-4xl tracking-wide bg-gradient-to-b from-slate-100 via-blue-300 to-indigo-500 bg-clip-text text-transparent drop-shadow-[0_2px_8px_rgba(59,130,246,0.35)] select-none">
            Mini Sudoku 6x6
          </h1>
          <p className="text-slate-400 text-xs md:text-sm mt-1.5 font-medium">
            Solve the 6x6 grid with 2x3 blocks
          </p>
          <button
            onClick={() => setShowGuide(true)}
            className="absolute top-0.5 right-0.5 p-1.5 rounded-full border border-slate-800/80 bg-slate-900/40 text-slate-400 hover:text-white hover:border-slate-650 hover:scale-105 active:scale-95 transition-all cursor-pointer shadow-sm hover:shadow-[0_0_10px_rgba(100,116,139,0.2)]"
            title="How to Play Guide"
            aria-label="Open how to play guide"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4.5 w-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </button>
        </header>

        {/* Dashboard Status Bar */}
        <div className="flex items-center justify-between mb-5 bg-slate-950/50 px-4 py-3 rounded-2xl border border-slate-800/60 text-sm">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="font-semibold text-slate-300 capitalize">{difficulty}</span>
          </div>

          <div className="flex items-center gap-3">
            {/* Score & High Score */}
            <div className="flex items-center gap-2 select-none">
              <div className="flex items-center gap-1 font-semibold">
                <span className="text-[10px] text-slate-500 font-bold tracking-wider uppercase">Score</span>
                <span className="font-mono text-indigo-400 font-bold drop-shadow-[0_0_6px_rgba(129,140,248,0.45)]">{score}</span>
              </div>
              <span className="text-slate-800 text-[11px] font-bold">/</span>
              <div className="flex items-center gap-1 font-semibold">
                <span className="text-[10px] text-slate-500 font-bold tracking-wider uppercase">High</span>
                <span className="font-mono text-amber-400 font-bold drop-shadow-[0_0_6px_rgba(251,191,36,0.45)]">{highScore}</span>
              </div>
            </div>

            {/* Vertical Divider */}
            <span className="h-4 w-[1px] bg-slate-800/80"></span>

            {/* Timer */}
            <div className="flex items-center gap-2.5">
              <button 
                onClick={() => setIsPaused(!isPaused)} 
                className="text-slate-400 hover:text-white transition-colors outline-none cursor-pointer"
                title={isPaused ? "Resume Game" : "Pause Game"}
              >
                {isPaused ? (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                )}
              </button>
              <span className="font-mono text-cyan-400 font-bold tracking-widest drop-shadow-[0_0_8px_rgba(34,211,238,0.5)]">
                {formatTime(timer)}
              </span>
            </div>
          </div>
        </div>

        {/* Board Section */}
        <div className="relative">
          {isPaused ? (
            <div className="aspect-square w-full bg-slate-900/90 backdrop-blur-md rounded-2xl flex flex-col items-center justify-center border border-slate-800 text-center p-6 select-none">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-indigo-500 mb-3 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              <h2 className="text-xl font-bold mb-1 text-slate-100">Game Paused</h2>
              <p className="text-sm text-slate-400 mb-4">Your timer is stopped</p>
              <button 
                onClick={() => setIsPaused(false)}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white font-semibold rounded-xl shadow-lg shadow-indigo-600/35 transition-all cursor-pointer"
              >
                Resume
              </button>
            </div>
          ) : (
            <>
              {grid.length > 0 && (
                <GameBoard
                  grid={grid}
                  selectedCell={selectedCell}
                  onSelectCell={handleSelectCell}
                />
              )}

              {/* Victory Overlay */}
              {gameWon && (
                <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm rounded-2xl flex flex-col items-center justify-center border border-emerald-500/35 text-center p-6 animate-fade-in select-none">
                  <span className="text-5xl mb-3 animate-bounce">🏆</span>
                  <h2 className="text-2xl font-extrabold text-emerald-400 mb-1">Level Completed!</h2>
                  <p className="text-slate-300 text-sm font-semibold mb-1">Level {currentLevel} finished successfully</p>
                  <p className="text-slate-400 text-xs mb-3">Time taken: {formatTime(timer)}</p>
                  
                  {/* Score Report Box */}
                  <div className="bg-slate-900/80 border border-slate-800/85 rounded-xl px-4 py-2.5 mb-5 text-sm select-none w-48 mx-auto">
                    <div className="flex justify-between items-center gap-4 mb-1.5">
                      <span className="text-slate-400 text-xs font-semibold">Gained:</span>
                      <span className="text-emerald-400 font-bold font-mono">+{gainedPoints}</span>
                    </div>
                    <div className="flex justify-between items-center gap-4 border-t border-slate-800/80 pt-1.5 mt-1.5">
                      <span className="text-slate-400 text-xs font-semibold">Total Score:</span>
                      <span className="text-indigo-400 font-bold font-mono">{score}</span>
                    </div>
                  </div>

                  <button 
                    onClick={handleNextLevel}
                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-extrabold rounded-xl shadow-lg shadow-emerald-600/35 transition-all cursor-pointer flex items-center gap-2 hover:shadow-emerald-500/20"
                  >
                    Next Level
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
        <NumberPad
          onNumberClick={handleNumberClick}
          onClearClick={handleClearClick}
          selectedCell={selectedCell}
          onUndo={handleUndo}
          onRedo={handleRedo}
          canUndo={historyIndex > 0 && !gameWon && !isPaused}
          canRedo={historyIndex < history.length - 1 && !gameWon && !isPaused}
        />

        {/* Action Controls & Settings */}
        <div className="mt-6 flex flex-col gap-4">
          {/* Difficulty & Level row */}
          <div className="flex items-center justify-between gap-3 bg-slate-950/20 sm:bg-transparent p-3 sm:p-0 rounded-2xl border border-slate-850/40 sm:border-none">
            <div className="flex items-center justify-between gap-3 w-full">
              {/* Level Display */}
              <div className="bg-indigo-650/40 border border-indigo-500/30 px-2.5 py-1 rounded-xl text-xs font-extrabold text-indigo-300 shadow-sm select-none">
                Level {currentLevel}
              </div>

              {/* Difficulty */}
              <div className="flex items-center gap-1.5">
                <select
                  id="difficulty-select"
                  value={difficulty}
                  onChange={handleDifficultyChange}
                  className="bg-slate-800 border border-slate-700/60 text-slate-200 text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                  title="Difficulty Select"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
            </div>
          </div>

          {/* Reset / New Game Buttons */}
          <div className="flex gap-3">
            <button
              onClick={handleRestart}
              className="flex-1 py-2.5 flex items-center justify-center bg-slate-900/60 border border-slate-700/60 text-slate-350 hover:text-white font-bold rounded-2xl text-sm transition-all hover:scale-[1.04] active:scale-[0.96] hover:border-slate-500 cursor-pointer shadow-[0_0_10px_rgba(100,116,139,0.15)] hover:shadow-[0_0_15px_rgba(100,116,139,0.35)]"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 8H12" />
              </svg>
              Restart
            </button>
            <button
              onClick={handleNewGame}
              className="flex-1 py-2.5 flex items-center justify-center bg-indigo-950/40 border border-indigo-500/40 text-indigo-300 hover:text-white font-bold rounded-2xl text-sm transition-all hover:scale-[1.04] active:scale-[0.96] hover:bg-indigo-600 hover:border-indigo-400 cursor-pointer shadow-[0_0_10px_rgba(99,102,241,0.2)] hover:shadow-[0_0_15px_rgba(99,102,241,0.45)]"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
              </svg>
              New Game
            </button>
          </div>

          {/* Auto-check errors Toggle */}
          <div className="flex items-center justify-between text-xs text-slate-400 bg-slate-950/30 px-3 py-2 rounded-xl border border-slate-850/60">
            <span className="font-medium">Highlight errors automatically:</span>
            <button
              onClick={() => {
                const newAutoCheck = !autoCheck;
                setAutoCheck(newAutoCheck);
                // Revalidate with new toggle state
                const { newGrid } = validateGrid(grid, newAutoCheck);
                setGrid(newGrid);
              }}
              className={`w-9 h-5 rounded-full transition-colors relative cursor-pointer outline-none ${
                autoCheck ? 'bg-indigo-600' : 'bg-slate-700'
              }`}
              aria-label="Toggle auto-check errors"
            >
              <span
                className={`absolute top-0.5 left-0.5 bg-white w-4 h-4 rounded-full transition-transform ${
                  autoCheck ? 'transform translate-x-4' : ''
                }`}
              />
            </button>
          </div>
        </div>

      </div>

      {/* How to Play Modal */}
      {showGuide && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-850 rounded-3xl p-6 shadow-2xl flex flex-col items-center select-none transform transition-transform scale-100 animate-scale-in">
            <span className="text-4xl mb-3">🎮</span>
            <h3 className="text-xl font-extrabold text-indigo-400 mb-3 font-playful">How to Play Mini Sudoku</h3>
            
            <div className="text-slate-300 text-xs leading-relaxed space-y-3 mb-6 text-left">
              <p>
                The goal is to fill a <strong className="text-slate-100">6x6 grid</strong> with numbers from <strong className="text-slate-100">1 to 6</strong>.
              </p>
              <div className="border-t border-slate-800/80 my-2"></div>
              <ul className="list-disc pl-4 space-y-1.5 text-slate-350">
                <li>Each <strong className="text-slate-100 font-medium">row</strong> must contain numbers 1 to 6 exactly once.</li>
                <li>Each <strong className="text-slate-100 font-medium">column</strong> must contain numbers 1 to 6 exactly once.</li>
                <li>Each shaded <strong className="text-slate-100 font-medium">2x3 block</strong> (thick border) must contain numbers 1 to 6 exactly once.</li>
              </ul>
              <div className="border-t border-slate-800/80 my-2"></div>
              <p className="text-slate-400 font-medium">
                Select a cell and tap number keys on the board or your keyboard to solve. Real-time error highlight detects duplicate values.
              </p>
            </div>

            <button
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white font-extrabold rounded-xl shadow-lg shadow-indigo-600/35 hover:shadow-indigo-500/20 transition-all cursor-pointer text-center text-sm"
            >
              Got it!
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
