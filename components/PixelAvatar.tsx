import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

interface PixelAvatarProps {
  amplitude: number;
  isTalking: boolean;
}

// Individual Pixel Component
const Pixel: React.FC<{ active: boolean }> = ({ active }) => (
  <div
    className={`w-2 h-2 md:w-3 md:h-3 lg:w-4 lg:h-4 m-[2px] border-[1.5px] border-cyan-400 rounded-[1px] shadow-[0_0_8px_rgba(34,211,238,0.6)] transition-all duration-75 ${
      active 
        ? 'bg-cyan-400/30 opacity-100 scale-100' 
        : 'bg-transparent opacity-10 border-cyan-900 scale-90'
    }`}
  />
);

// Helper to render a grid of pixels based on a binary pattern
const GridBlock = ({ rows, cols, activePattern }: { rows: number; cols: number; activePattern: number[][] }) => {
  return (
    <div className="flex flex-col">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex">
          {Array.from({ length: cols }).map((_, c) => (
             <Pixel key={`${r}-${c}`} active={!!(activePattern[r] && activePattern[r][c])} />
          ))}
        </div>
      ))}
    </div>
  );
};

export const PixelAvatar: React.FC<PixelAvatarProps> = ({ amplitude, isTalking }) => {
  const [blinkState, setBlinkState] = useState(0); // 0: Open, 1: Closing, 2: Closed, 3: Opening

  // Natural Blinking Logic
  useEffect(() => {
    const blinkInterval = setInterval(() => {
        // 30% chance to blink every 3 seconds, or forced periodic blinking
        if (Math.random() > 0.6) { 
            setBlinkState(1); // Start closing
            setTimeout(() => setBlinkState(2), 50); // Closed
            setTimeout(() => setBlinkState(3), 200); // Opening
            setTimeout(() => setBlinkState(0), 300); // Open
        }
    }, 3000);
    return () => clearInterval(blinkInterval);
  }, []);

  // Eye Pattern Generator (3x5 Grid)
  const getEyePattern = () => {
     // Standard Open Eye
     const base = [
       [1,1,1],
       [1,1,1],
       [1,1,1],
       [1,1,1],
       [1,1,1]
     ];
     
     if (blinkState === 2) {
         // Fully Closed (Single line)
         return [
            [0,0,0],
            [0,0,0],
            [1,1,1],
            [0,0,0],
            [0,0,0]
         ];
     } else if (blinkState === 1 || blinkState === 3) {
         // Half Open
         return [
            [0,0,0],
            [1,1,1],
            [1,1,1],
            [1,1,1],
            [0,0,0]
         ];
     }
     
     return base;
  };

  // Mouth Pattern Generator (8x5 Grid to accommodate the U-shape smile)
  const getMouthPattern = () => {
     // Base Smile (The "U" shape)
     const smile = [
        [1,1,0,0,0,0,1,1], // Top corners
        [1,1,0,0,0,0,1,1],
        [0,1,1,0,0,1,1,0], // Diagonal transition
        [0,0,1,1,1,1,0,0], // Bottom flat
        [0,0,0,0,0,0,0,0]
     ];

     // Talking State 1: Slightly Open / Modulating
     const talkOpen = [
        [1,1,0,0,0,0,1,1], 
        [1,1,0,0,0,0,1,1],
        [0,1,1,1,1,1,1,0], // Wider middle
        [0,0,1,1,1,1,0,0],
        [0,0,0,0,0,0,0,0] 
     ];

     // Talking State 2: Wide Open (High Amplitude)
     const talkWide = [
        [1,1,0,0,0,0,1,1], 
        [1,1,0,0,0,0,1,1],
        [1,1,1,0,0,1,1,1],
        [0,1,1,1,1,1,1,0],
        [0,0,1,1,1,1,0,0]
     ];
     
     // Talking State 3: O Shape
     const talkO = [
        [0,0,0,0,0,0,0,0], 
        [0,0,1,1,1,1,0,0],
        [0,1,1,0,0,1,1,0],
        [0,1,1,0,0,1,1,0],
        [0,0,1,1,1,1,0,0]
     ];

     if (!isTalking) return smile;

     // Modulate based on amplitude
     if (amplitude > 0.4) return talkWide;
     if (amplitude > 0.2) return talkO;
     if (amplitude > 0.05) return talkOpen;
     
     return smile;
  };

  return (
    <motion.div 
      animate={{ y: [0, -8, 0] }}
      transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      className="flex flex-col items-center justify-center p-8 bg-black/80 rounded-[2rem] border-2 border-cyan-500/30 shadow-[0_0_50px_rgba(6,182,212,0.25)] backdrop-blur-xl"
    >
       {/* Eyes Container */}
       <div className="flex gap-12 mb-8">
          <div className="relative">
             <GridBlock rows={5} cols={3} activePattern={getEyePattern()} />
             {/* Glow effect behind eye */}
             <div className="absolute inset-0 bg-cyan-400/20 blur-xl rounded-full -z-10" />
          </div>
          <div className="relative">
             <GridBlock rows={5} cols={3} activePattern={getEyePattern()} />
             <div className="absolute inset-0 bg-cyan-400/20 blur-xl rounded-full -z-10" />
          </div>
       </div>
       
       {/* Mouth Container */}
       <div className="relative mt-2">
          <GridBlock rows={5} cols={8} activePattern={getMouthPattern()} />
          {isTalking && <div className="absolute inset-0 bg-cyan-400/10 blur-lg rounded-full -z-10" />}
       </div>

       {/* Decorative Antenna/Headphones elements could go here, but keeping it clean to the face */}
       <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-20 h-1 bg-cyan-900/50 rounded-full" />
       <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-12 h-1 bg-cyan-900/50 rounded-full" />
    </motion.div>
  );
};