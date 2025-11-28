// ============================================================
// Home page for Catchmind
// Password-based login to identify which player you are
// ============================================================

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/game', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'auth', data: { password } }),
      });

      const data = await res.json();

      if (data.success) {
        router.push(`/game?player=${data.player}`);
      } else {
        setError('Invalid password. Please try again.');
      }
    } catch {
      setError('Connection error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = async () => {
    await fetch('/api/game', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reset' }),
    });
    alert('Game has been reset!');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-4 relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 -left-32 w-64 h-64 bg-pink-500/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 -right-32 w-64 h-64 bg-cyan-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
        
        {/* Floating icons */}
        <div className="absolute top-20 left-20 text-6xl opacity-20 animate-bounce" style={{ animationDuration: '3s' }}>🎨</div>
        <div className="absolute top-40 right-32 text-5xl opacity-20 animate-bounce" style={{ animationDuration: '2.5s', animationDelay: '0.5s' }}>✏️</div>
        <div className="absolute bottom-32 left-32 text-5xl opacity-20 animate-bounce" style={{ animationDuration: '2.8s', animationDelay: '1s' }}>🖼️</div>
        <div className="absolute bottom-20 right-20 text-6xl opacity-20 animate-bounce" style={{ animationDuration: '3.2s', animationDelay: '0.3s' }}>💭</div>
      </div>

      <div className="relative w-full max-w-md">
        {/* Logo / Title */}
        <div className="text-center mb-8">
          <div className="inline-block mb-4 relative">
            <span className="text-8xl filter drop-shadow-lg">🎯</span>
            <div className="absolute -top-2 -right-2 w-6 h-6 bg-yellow-400 rounded-full animate-ping" />
          </div>
          <h1 className="text-5xl md:text-6xl font-black mb-3">
            <span className="bg-gradient-to-r from-amber-400 via-pink-400 to-purple-400 bg-clip-text text-transparent">
              CatchMind
            </span>
          </h1>
          <p className="text-slate-400 text-lg">Draw, Guess, Have Fun!</p>
        </div>

        {/* Login Card */}
        <div className="bg-slate-800/50 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-slate-700/50">
          <div className="text-center mb-6">
            <h2 className="text-xl font-bold text-white mb-2">Enter Your Password</h2>
            <p className="text-slate-400 text-sm">Your password identifies who you are</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password..."
                className="w-full px-5 py-4 bg-slate-900/50 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent text-center text-lg tracking-widest"
                autoFocus
              />
              <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                <span className="text-slate-500">🔐</span>
              </div>
            </div>

            {error && (
              <div className="p-3 bg-red-500/20 border border-red-500/30 rounded-xl text-red-400 text-center text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-4 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 disabled:from-slate-600 disabled:to-slate-600 text-white font-bold rounded-xl shadow-lg shadow-amber-500/25 transition-all hover:scale-105 disabled:scale-100 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Joining...
                </span>
              ) : (
                'Join Game'
              )}
            </button>
          </form>

          {/* Players hint */}
          <div className="mt-6 p-4 bg-slate-900/30 rounded-xl">
            <p className="text-center text-slate-500 text-xs mb-3">Players</p>
            <div className="flex justify-center gap-3">
              {['YE', 'SH', 'SJ', 'JY'].map((player, i) => (
                <div
                  key={player}
                  className="w-10 h-10 rounded-full bg-gradient-to-br flex items-center justify-center text-white font-bold text-sm shadow-lg"
                  style={{
                    backgroundImage: [
                      'linear-gradient(to bottom right, #f43f5e, #ec4899)',
                      'linear-gradient(to bottom right, #3b82f6, #06b6d4)',
                      'linear-gradient(to bottom right, #10b981, #14b8a6)',
                      'linear-gradient(to bottom right, #f59e0b, #f97316)',
                    ][i],
                  }}
                >
                  {player}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Reset button */}
        <div className="mt-6 text-center">
          <button
            onClick={handleReset}
            className="text-slate-500 hover:text-slate-300 text-sm transition-colors"
          >
            🔄 Reset Game
          </button>
        </div>

        {/* Password hints for testing */}
        <div className="mt-8 p-4 bg-slate-800/30 rounded-xl border border-slate-700/30">
          <p className="text-center text-slate-500 text-xs mb-2">Password Hints (for setup)</p>
          <div className="grid grid-cols-2 gap-2 text-xs text-slate-400">
            <div className="text-center">YE → ye2024</div>
            <div className="text-center">SH → sh2024</div>
            <div className="text-center">SJ → sj2024</div>
            <div className="text-center">JY → jy2024</div>
          </div>
        </div>
      </div>
    </div>
  );
}
