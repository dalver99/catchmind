// ============================================================
// Game API routes for Catchmind
// Handles all game actions: join, draw, guess, acknowledge
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import {
  getGameState,
  joinGame,
  updateDrawing,
  finishDrawing,
  submitGuess,
  acknowledge,
  resetGame,
  authenticatePlayer,
  getCurrentDrawer,
  type Player,
} from '@/lib/gameStore';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const player = searchParams.get('player') as Player | null;
  
  const state = getGameState();
  
  // Hide the word from guessers
  const responseState = {
    ...state,
    currentWord: player === getCurrentDrawer() ? state.currentWord : (state.phase === 'reveal' || state.phase === 'acknowledge' ? state.currentWord : '???'),
  };
  
  return NextResponse.json(responseState);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, player, data } = body;
    
    let success = false;
    let message = '';
    
    switch (action) {
      case 'auth':
        const authenticatedPlayer = authenticatePlayer(data.password);
        if (authenticatedPlayer) {
          return NextResponse.json({ success: true, player: authenticatedPlayer });
        }
        return NextResponse.json({ success: false, message: 'Invalid password' });
      
      case 'join':
        success = joinGame(player as Player);
        message = success ? 'Joined game' : 'Failed to join';
        break;
      
      case 'updateDrawing':
        success = updateDrawing(player as Player, data.drawingData);
        message = success ? 'Drawing updated' : 'Failed to update drawing';
        break;
      
      case 'finishDrawing':
        success = finishDrawing(player as Player);
        message = success ? 'Drawing finished' : 'Failed to finish drawing';
        break;
      
      case 'guess':
        success = submitGuess(player as Player, data.guess);
        message = success ? 'Guess submitted' : 'Failed to submit guess';
        break;
      
      case 'acknowledge':
        success = acknowledge(player as Player);
        message = success ? 'Acknowledged' : 'Failed to acknowledge';
        break;
      
      case 'reset':
        resetGame();
        success = true;
        message = 'Game reset';
        break;
      
      default:
        return NextResponse.json({ success: false, message: 'Unknown action' });
    }
    
    return NextResponse.json({ success, message, state: getGameState() });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Server error', error: String(error) });
  }
}

