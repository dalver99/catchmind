// ============================================================
// Drawing Canvas component for Catchmind
// Provides a canvas for the drawer to create their artwork
// ============================================================

'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';

interface DrawingCanvasProps {
  isDrawer: boolean;
  drawingData: string;
  onDrawingChange?: (data: string) => void;
}

const COLORS = [
  '#1a1a2e', '#16213e', '#0f3460', '#e94560',
  '#f39c12', '#27ae60', '#3498db', '#9b59b6',
  '#e74c3c', '#1abc9c', '#f1c40f', '#95a5a6',
];

const BRUSH_SIZES = [2, 5, 10, 20];

export default function DrawingCanvas({ isDrawer, drawingData, onDrawingChange }: DrawingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState('#1a1a2e');
  const [brushSize, setBrushSize] = useState(5);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);

  // Load drawing data when it changes (for viewers)
  useEffect(() => {
    if (!isDrawer && drawingData && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
      };
      img.src = drawingData;
    }
  }, [drawingData, isDrawer]);

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  const getPos = useCallback((e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    if ('touches' in e) {
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY,
      };
    }
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }, []);

  const startDrawing = useCallback((e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawer) return;
    setIsDrawing(true);
    lastPosRef.current = getPos(e);
  }, [isDrawer, getPos]);

  const draw = useCallback((e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !isDrawer) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pos = getPos(e);
    const lastPos = lastPosRef.current;

    if (lastPos) {
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = brushSize;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.moveTo(lastPos.x, lastPos.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
    }

    lastPosRef.current = pos;

    // Emit drawing data
    if (onDrawingChange) {
      onDrawingChange(canvas.toDataURL());
    }
  }, [isDrawing, isDrawer, color, brushSize, getPos, onDrawingChange]);

  const stopDrawing = useCallback(() => {
    setIsDrawing(false);
    lastPosRef.current = null;
  }, []);

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (onDrawingChange) {
      onDrawingChange(canvas.toDataURL());
    }
  }, [onDrawingChange]);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative">
        <canvas
          ref={canvasRef}
          width={600}
          height={450}
          className="border-4 border-slate-700 rounded-xl shadow-2xl bg-white cursor-crosshair"
          style={{ maxWidth: '100%', height: 'auto', touchAction: 'none' }}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
        />
        {!isDrawer && (
          <div className="absolute inset-0 pointer-events-none" />
        )}
      </div>

      {isDrawer && (
        <div className="flex flex-wrap justify-center gap-4 p-4 bg-slate-800/50 rounded-xl backdrop-blur-sm">
          {/* Color palette */}
          <div className="flex gap-2">
            {COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`w-8 h-8 rounded-full transition-transform hover:scale-110 ${
                  color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-800 scale-110' : ''
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>

          {/* Brush sizes */}
          <div className="flex gap-2 items-center border-l border-slate-600 pl-4">
            {BRUSH_SIZES.map((size) => (
              <button
                key={size}
                onClick={() => setBrushSize(size)}
                className={`flex items-center justify-center w-10 h-10 rounded-lg transition-all ${
                  brushSize === size
                    ? 'bg-amber-500 text-slate-900'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                <div
                  className="rounded-full bg-current"
                  style={{ width: size, height: size }}
                />
              </button>
            ))}
          </div>

          {/* Clear button */}
          <button
            onClick={clearCanvas}
            className="px-4 py-2 bg-red-500/80 hover:bg-red-500 text-white rounded-lg transition-colors border-l border-slate-600 ml-2"
          >
            Clear
          </button>
        </div>
      )}
    </div>
  );
}

