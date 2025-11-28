// ============================================================
// Main game page for Catchmind
// Displays drawing canvas, guessing interface, and game state
// ============================================================

'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import DrawingCanvas from '@/components/DrawingCanvas';

type Player = 'YE' | 'SH' | 'SJ' | 'JY';

interface GameState {
  currentDrawerIndex: number;
  currentWord: string;
  drawingData: string;
  drawingFinished: boolean;
  guesses: Record<Player, string>;
  acknowledgments: Record<Player, boolean>;
  phase: 'waiting' | 'drawing' | 'guessing' | 'reveal' | 'acknowledge';
  connectedPlayers: Player[];
  round: number;
  scores: Record<Player, number>;
}

const PLAYERS: Player[] = ['YE', 'SH', 'SJ', 'JY'];

const PLAYER_COLORS: Record<Player, string> = {
  YE: 'from-rose-500 to-pink-500',
  SH: 'from-blue-500 to-cyan-500',
  SJ: 'from-emerald-500 to-teal-500',
  JY: 'from-amber-500 to-orange-500',
};

const PLAYER_AVATARS: Record<Player, string> = {
  YE: '🌸',
  SH: '🌊',
  SJ: '🌿',
  JY: '🌟',
};

export default function GamePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const player = searchParams.get('player') as Player | null;
  
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [guess, setGuess] = useState('');
  const [hasGuessed, setHasGuessed] = useState(false);
  const lastDrawingUpdateRef = useRef<number>(0);
  const drawingUpdateQueueRef = useRef<string>('');

  // Fetch game state periodically
  const fetchGameState = useCallback(async () => {
    try {
      const res = await fetch(`/api/game?player=${player}`);
      const data = await res.json();
      setGameState(data);
      
      // Reset guess state when phase changes
      if (data.phase === 'drawing') {
        setHasGuessed(false);
        setGuess('');
      }
    } catch (error) {
      console.error('Failed to fetch game state:', error);
    }
  }, [player]);

  // Join game on mount
  useEffect(() => {
    if (!player) {
      router.push('/');
      return;
    }

    const joinGame = async () => {
      await fetch('/api/game', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'join', player }),
      });
      fetchGameState();
    };

    joinGame();

    // Poll for updates
    const interval = setInterval(fetchGameState, 500);
    return () => clearInterval(interval);
  }, [player, router, fetchGameState]);

  // Debounced drawing update
  const sendDrawingUpdate = useCallback(async () => {
    if (!player || !drawingUpdateQueueRef.current) return;
    
    const drawingData = drawingUpdateQueueRef.current;
    drawingUpdateQueueRef.current = '';
    
    await fetch('/api/game', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'updateDrawing',
        player,
        data: { drawingData },
      }),
    });
  }, [player]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (drawingUpdateQueueRef.current) {
        sendDrawingUpdate();
      }
    }, 100);
    return () => clearInterval(interval);
  }, [sendDrawingUpdate]);

  const handleDrawingChange = useCallback((data: string) => {
    const now = Date.now();
    if (now - lastDrawingUpdateRef.current > 50) {
      drawingUpdateQueueRef.current = data;
      lastDrawingUpdateRef.current = now;
    }
  }, []);

  const handleFinishDrawing = async () => {
    await fetch('/api/game', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'finishDrawing', player }),
    });
    fetchGameState();
  };

  const handleSubmitGuess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guess.trim()) return;

    await fetch('/api/game', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'guess', player, data: { guess } }),
    });
    setHasGuessed(true);
    fetchGameState();
  };

  const handleAcknowledge = async () => {
    await fetch('/api/game', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'acknowledge', player }),
    });
    fetchGameState();
  };

  if (!player || !gameState) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <div className="text-2xl text-white animate-pulse">Loading...</div>
      </div>
    );
  }

  const currentDrawer = PLAYERS[gameState.currentDrawerIndex];
  const isDrawer = player === currentDrawer;
  const guessers = PLAYERS.filter(p => p !== currentDrawer);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-4 md:p-8">
      {/* Decorative elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl" />
      </div>

      <div className="relative max-w-6xl mx-auto">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-4">
            <h1 className="text-3xl md:text-4xl font-black bg-gradient-to-r from-amber-400 via-pink-400 to-purple-400 bg-clip-text text-transparent">
              CatchMind
            </h1>
            <span className="px-3 py-1 bg-slate-700/50 rounded-full text-slate-300 text-sm">
              Round {gameState.round}
            </span>
          </div>
          
          <div className="flex items-center gap-3">
            <div className={`px-4 py-2 rounded-xl bg-gradient-to-r ${PLAYER_COLORS[player]} text-white font-bold shadow-lg`}>
              {PLAYER_AVATARS[player]} {player}
            </div>
          </div>
        </header>

        {/* Players panel */}
        <div className="grid grid-cols-4 gap-3 mb-6">
          {PLAYERS.map((p) => (
            <div
              key={p}
              className={`relative p-3 rounded-xl transition-all ${
                gameState.connectedPlayers.includes(p)
                  ? `bg-gradient-to-br ${PLAYER_COLORS[p]} shadow-lg`
                  : 'bg-slate-800/50 opacity-50'
              } ${p === currentDrawer ? 'ring-2 ring-yellow-400 ring-offset-2 ring-offset-slate-900' : ''}`}
            >
              <div className="flex items-center gap-2">
                <span className="text-2xl">{PLAYER_AVATARS[p]}</span>
                <div>
                  <div className="font-bold text-white">{p}</div>
                  <div className="text-xs text-white/70">{gameState.scores[p]} pts</div>
                </div>
              </div>
              {p === currentDrawer && (
                <div className="absolute -top-2 -right-2 px-2 py-0.5 bg-yellow-400 text-yellow-900 text-xs font-bold rounded-full">
                  ✏️ Drawing
                </div>
              )}
              {gameState.phase === 'guessing' && p !== currentDrawer && gameState.guesses[p] && (
                <div className="absolute -top-2 -right-2 px-2 py-0.5 bg-green-400 text-green-900 text-xs font-bold rounded-full">
                  ✓ Guessed
                </div>
              )}
              {(gameState.phase === 'reveal' || gameState.phase === 'acknowledge') && gameState.acknowledgments[p] && (
                <div className="absolute -top-2 -right-2 px-2 py-0.5 bg-blue-400 text-blue-900 text-xs font-bold rounded-full">
                  ✓ Ready
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Waiting phase */}
        {gameState.phase === 'waiting' && (
          <div className="text-center py-16">
            <div className="inline-block p-8 bg-slate-800/50 rounded-2xl backdrop-blur-sm">
              <div className="text-6xl mb-4 animate-bounce">⏳</div>
              <h2 className="text-2xl font-bold text-white mb-2">Waiting for players...</h2>
              <p className="text-slate-400">
                {gameState.connectedPlayers.length} / 4 players connected
              </p>
              <div className="flex justify-center gap-2 mt-4">
                {PLAYERS.map((p) => (
                  <div
                    key={p}
                    className={`w-3 h-3 rounded-full ${
                      gameState.connectedPlayers.includes(p) ? 'bg-green-400' : 'bg-slate-600'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Drawing phase */}
        {gameState.phase === 'drawing' && (
          <div className="space-y-4">
            {isDrawer && (
              <div className="text-center p-4 bg-gradient-to-r from-amber-500/20 to-orange-500/20 rounded-xl border border-amber-500/30">
                <p className="text-slate-300 text-sm mb-1">Draw this word:</p>
                <p className="text-3xl font-black text-amber-400">{gameState.currentWord}</p>
              </div>
            )}
            
            {!isDrawer && (
              <div className="text-center p-4 bg-slate-800/50 rounded-xl">
                <p className="text-slate-300">
                  <span className="font-bold text-white">{currentDrawer}</span> is drawing...
                </p>
                <p className="text-slate-400 text-sm mt-1">Get ready to guess!</p>
              </div>
            )}

            <DrawingCanvas
              isDrawer={isDrawer}
              drawingData={gameState.drawingData}
              onDrawingChange={handleDrawingChange}
            />

            {isDrawer && (
              <div className="text-center">
                <button
                  onClick={handleFinishDrawing}
                  className="px-8 py-3 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-400 hover:to-emerald-400 text-white font-bold rounded-xl shadow-lg shadow-green-500/25 transition-all hover:scale-105"
                >
                  ✓ Finish Drawing
                </button>
              </div>
            )}
          </div>
        )}

        {/* Guessing phase */}
        {gameState.phase === 'guessing' && (
          <div className="space-y-4">
            <div className="text-center p-4 bg-slate-800/50 rounded-xl">
              <p className="text-slate-300 text-sm">
                <span className="font-bold text-white">{currentDrawer}</span> has finished drawing!
              </p>
              <p className="text-white font-bold mt-1">What is it?</p>
            </div>

            <DrawingCanvas
              isDrawer={false}
              drawingData={gameState.drawingData}
            />

            {!isDrawer && !hasGuessed && (
              <form onSubmit={handleSubmitGuess} className="flex gap-3 justify-center">
                <input
                  type="text"
                  value={guess}
                  onChange={(e) => setGuess(e.target.value)}
                  placeholder="Enter your guess..."
                  className="px-4 py-3 bg-slate-800 border border-slate-600 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500 w-64"
                  autoFocus
                />
                <button
                  type="submit"
                  className="px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white font-bold rounded-xl shadow-lg shadow-amber-500/25 transition-all hover:scale-105"
                >
                  Submit
                </button>
              </form>
            )}

            {!isDrawer && hasGuessed && (
              <div className="text-center p-4 bg-green-500/20 rounded-xl border border-green-500/30">
                <p className="text-green-400 font-bold">✓ Your guess has been submitted!</p>
                <p className="text-slate-400 text-sm mt-1">Waiting for others...</p>
              </div>
            )}

            {isDrawer && (
              <div className="text-center p-4 bg-slate-800/50 rounded-xl">
                <p className="text-slate-300">Waiting for guesses...</p>
                <div className="flex justify-center gap-4 mt-3">
                  {guessers.map((p) => (
                    <div
                      key={p}
                      className={`px-3 py-1 rounded-full text-sm ${
                        gameState.guesses[p]
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-slate-700 text-slate-400'
                      }`}
                    >
                      {PLAYER_AVATARS[p]} {p} {gameState.guesses[p] ? '✓' : '...'}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Reveal / Acknowledge phase */}
        {(gameState.phase === 'reveal' || gameState.phase === 'acknowledge') && (
          <div className="space-y-6">
            <div className="text-center p-6 bg-gradient-to-r from-purple-500/20 to-pink-500/20 rounded-xl border border-purple-500/30">
              <p className="text-slate-300 text-sm mb-2">The answer was:</p>
              <p className="text-4xl font-black bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                {gameState.currentWord}
              </p>
            </div>

            <DrawingCanvas
              isDrawer={false}
              drawingData={gameState.drawingData}
            />

            {/* Show all guesses */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {guessers.map((p) => {
                const isCorrect = gameState.guesses[p]?.toLowerCase() === gameState.currentWord.toLowerCase();
                return (
                  <div
                    key={p}
                    className={`p-4 rounded-xl ${
                      isCorrect
                        ? 'bg-green-500/20 border border-green-500/30'
                        : 'bg-red-500/20 border border-red-500/30'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xl">{PLAYER_AVATARS[p]}</span>
                      <span className="font-bold text-white">{p}</span>
                      {isCorrect ? (
                        <span className="ml-auto text-green-400">+10 pts ✓</span>
                      ) : (
                        <span className="ml-auto text-red-400">✗</span>
                      )}
                    </div>
                    <p className={`text-lg ${isCorrect ? 'text-green-300' : 'text-red-300'}`}>
                      &quot;{gameState.guesses[p] || '(no guess)'}&quot;
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Drawer score */}
            {(() => {
              const correctCount = guessers.filter(
                p => gameState.guesses[p]?.toLowerCase() === gameState.currentWord.toLowerCase()
              ).length;
              if (correctCount > 0) {
                return (
                  <div className="text-center p-4 bg-amber-500/20 rounded-xl border border-amber-500/30">
                    <p className="text-amber-400">
                      {PLAYER_AVATARS[currentDrawer]} <span className="font-bold">{currentDrawer}</span> (drawer) earned{' '}
                      <span className="font-bold">+{correctCount * 5} pts</span> for {correctCount} correct guess(es)!
                    </p>
                  </div>
                );
              }
              return null;
            })()}

            {/* Acknowledge button */}
            {!gameState.acknowledgments[player] && (
              <div className="text-center">
                <button
                  onClick={handleAcknowledge}
                  className="px-8 py-3 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-400 hover:to-cyan-400 text-white font-bold rounded-xl shadow-lg shadow-blue-500/25 transition-all hover:scale-105"
                >
                  👍 Next Round
                </button>
              </div>
            )}

            {gameState.acknowledgments[player] && (
              <div className="text-center p-4 bg-blue-500/20 rounded-xl border border-blue-500/30">
                <p className="text-blue-400 font-bold">Waiting for others to continue...</p>
                <div className="flex justify-center gap-2 mt-3">
                  {PLAYERS.map((p) => (
                    <div
                      key={p}
                      className={`px-3 py-1 rounded-full text-sm ${
                        gameState.acknowledgments[p]
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-slate-700 text-slate-400'
                      }`}
                    >
                      {PLAYER_AVATARS[p]} {gameState.acknowledgments[p] ? '✓' : '...'}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

