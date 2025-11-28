// ============================================================
// In-memory game state store for Catchmind
// Manages all game state including players, drawings, guesses
// ============================================================

import { getRandomWord } from './words';

export type Player = 'YE' | 'SH' | 'SJ' | 'JY';

export const PLAYERS: Player[] = ['YE', 'SH', 'SJ', 'JY'];

export const PASSWORDS: Record<Player, string> = {
  'YE': 'ye2024',
  'SH': 'sh2024',
  'SJ': 'sj2024',
  'JY': 'jy2024',
};

export interface GameState {
  // Current drawer index (0-3)
  currentDrawerIndex: number;
  // Current word to draw
  currentWord: string;
  // Drawing data (base64 or stroke data)
  drawingData: string;
  // Whether drawing is finished
  drawingFinished: boolean;
  // Guesses from each player (excluding drawer)
  guesses: Record<Player, string>;
  // Acknowledgments after reveal
  acknowledgments: Record<Player, boolean>;
  // Game phase: 'waiting' | 'drawing' | 'guessing' | 'reveal' | 'acknowledge'
  phase: 'waiting' | 'drawing' | 'guessing' | 'reveal' | 'acknowledge';
  // Connected players
  connectedPlayers: Set<Player>;
  // Round number
  round: number;
  // Scores
  scores: Record<Player, number>;
}

// Global game state (in-memory)
let gameState: GameState = createInitialState();

function createInitialState(): GameState {
  return {
    currentDrawerIndex: 0,
    currentWord: getRandomWord(),
    drawingData: '',
    drawingFinished: false,
    guesses: { YE: '', SH: '', SJ: '', JY: '' },
    acknowledgments: { YE: false, SH: false, SJ: false, JY: false },
    phase: 'waiting',
    connectedPlayers: new Set(),
    round: 1,
    scores: { YE: 0, SH: 0, SJ: 0, JY: 0 },
  };
}

export function getGameState(): Omit<GameState, 'connectedPlayers'> & { connectedPlayers: Player[] } {
  return {
    ...gameState,
    connectedPlayers: Array.from(gameState.connectedPlayers),
  };
}

export function getCurrentDrawer(): Player {
  return PLAYERS[gameState.currentDrawerIndex];
}

export function joinGame(player: Player): boolean {
  gameState.connectedPlayers.add(player);
  
  // Start game when all 4 players are connected
  if (gameState.connectedPlayers.size === 4 && gameState.phase === 'waiting') {
    gameState.phase = 'drawing';
  }
  
  return true;
}

export function leaveGame(player: Player): void {
  gameState.connectedPlayers.delete(player);
}

export function updateDrawing(player: Player, drawingData: string): boolean {
  if (getCurrentDrawer() !== player) return false;
  if (gameState.phase !== 'drawing') return false;
  
  gameState.drawingData = drawingData;
  return true;
}

export function finishDrawing(player: Player): boolean {
  if (getCurrentDrawer() !== player) return false;
  if (gameState.phase !== 'drawing') return false;
  
  gameState.drawingFinished = true;
  gameState.phase = 'guessing';
  return true;
}

export function submitGuess(player: Player, guess: string): boolean {
  if (getCurrentDrawer() === player) return false;
  if (gameState.phase !== 'guessing') return false;
  
  gameState.guesses[player] = guess.trim();
  
  // Check if all guessers have submitted
  const guessers = PLAYERS.filter(p => p !== getCurrentDrawer());
  const allGuessed = guessers.every(p => gameState.guesses[p] !== '');
  
  if (allGuessed) {
    gameState.phase = 'reveal';
    
    // Calculate scores
    guessers.forEach(p => {
      if (gameState.guesses[p].toLowerCase() === gameState.currentWord.toLowerCase()) {
        gameState.scores[p] += 10;
        gameState.scores[getCurrentDrawer()] += 5;
      }
    });
  }
  
  return true;
}

export function acknowledge(player: Player): boolean {
  if (gameState.phase !== 'reveal' && gameState.phase !== 'acknowledge') return false;
  
  gameState.acknowledgments[player] = true;
  gameState.phase = 'acknowledge';
  
  // Check if all players acknowledged
  const allAcknowledged = PLAYERS.every(p => gameState.acknowledgments[p]);
  
  if (allAcknowledged) {
    // Move to next round
    gameState.currentDrawerIndex = (gameState.currentDrawerIndex + 1) % 4;
    gameState.currentWord = getRandomWord();
    gameState.drawingData = '';
    gameState.drawingFinished = false;
    gameState.guesses = { YE: '', SH: '', SJ: '', JY: '' };
    gameState.acknowledgments = { YE: false, SH: false, SJ: false, JY: false };
    gameState.phase = 'drawing';
    gameState.round += 1;
  }
  
  return true;
}

export function resetGame(): void {
  gameState = createInitialState();
}

export function authenticatePlayer(password: string): Player | null {
  for (const [player, pwd] of Object.entries(PASSWORDS)) {
    if (pwd === password) {
      return player as Player;
    }
  }
  return null;
}

