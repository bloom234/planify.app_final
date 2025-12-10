import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PixelAvatar } from './PixelAvatar';
import { connectToLiveSession, ChatConfig } from '../services/geminiService';
import { ToolData, PlannerData, Flashcard, QuizQuestion, MindMapNode, NotesData } from '../types';
import { PlannerCard } from './PlannerCard';
import { FlashcardDeck } from './FlashcardDeck';
import { Quiz } from './Quiz';
import { MindMap } from './MindMap';
import { Notes } from './Notes';

interface LiveSessionOverlayProps {
  config: ChatConfig;
  onClose: (data: { transcripts: Array<{sender: 'user' | 'bot', text: string}>, tools: ToolData[] }) => void;
}

export const LiveSessionOverlay: React.FC<LiveSessionOverlayProps> = ({ config, onClose }) => {
  const [amplitude, setAmplitude] = useState(0);
  const [activeTool, setActiveTool] = useState<ToolData | null>(null);
  const sessionRef = useRef<{ close: () => Promise<void> } | null>(null);

  // Use Refs to track data for the closure in handleClose
  const transcriptsRef = useRef<Array<{sender: 'user' | 'bot', text: string}>>([]);
  const toolsRef = useRef<ToolData[]>([]);

  // Gesture State
  const [clickCount, setClickCount] = useState(0);
  const touchStartRef = useRef<number | null>(null);

  useEffect(() => {
    // Start Session
    const start = async () => {
      try {
        const session = await connectToLiveSession(config, {
          onAudioData: (amp) => setAmplitude(amp),
          onTranscript: (sender, text) => {
             const newTranscript = { sender, text };
             transcriptsRef.current.push(newTranscript);
          },
          onToolData: (toolData) => {
             setActiveTool(toolData);
             toolsRef.current.push(toolData);
          },
          onClose: () => handleClose()
        });
        sessionRef.current = session;
      } catch (e) {
        console.error("Failed to connect live", e);
        handleClose();
      }
    };
    start();

    return () => {
      sessionRef.current?.close();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleClose = async () => {
    await sessionRef.current?.close();
    onClose({ 
        transcripts: transcriptsRef.current, 
        tools: toolsRef.current 
    });
  };

  // Triple Click Handler
  const handleContainerClick = () => {
    setClickCount(prev => prev + 1);
    setTimeout(() => setClickCount(0), 500); // Reset after 500ms
    if (clickCount >= 2) {
      handleClose();
    }
  };

  // Two Finger Swipe
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      touchStartRef.current = e.touches[0].clientY;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && touchStartRef.current) {
      const diff = e.touches[0].clientY - touchStartRef.current;
      if (Math.abs(diff) > 100) { // Significant swipe
        handleClose();
      }
    }
  };

  const renderTool = (tool: ToolData) => {
    switch (tool.type) {
      case 'planner': return <PlannerCard data={tool.data as PlannerData} />;
      case 'flashcards': {
         const d = tool.data as {deck: Flashcard[], topic: string};
         return <FlashcardDeck deck={d.deck} topic={d.topic} />;
      }
      case 'quiz': {
         const d = tool.data as {questions: QuizQuestion[], topic: string};
         return <Quiz questions={d.questions} topic={d.topic} />;
      }
      case 'mindmap': {
         const d = tool.data as {root: MindMapNode, topic: string};
         return <MindMap root={d.root} topic={d.topic} />;
      }
      case 'notes': return <Notes data={tool.data as NotesData} />;
      default: return null;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="fixed inset-0 z-50 bg-gradient-to-br from-indigo-900 to-black text-white flex flex-col items-center justify-center overflow-hidden"
      onClick={handleContainerClick}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
    >
       {/* Background Particles/Effect can go here */}
       
       <div className="absolute top-8 text-white/50 text-sm text-center">
          Triple tap or 2-finger swipe to end call
       </div>

       {/* Avatar */}
       <div className="z-10 mb-10 transition-transform duration-300" style={{ transform: activeTool ? 'scale(0.5) translateY(-200px)' : 'scale(1)' }}>
         <PixelAvatar amplitude={amplitude} isTalking={amplitude > 0.05} />
       </div>

       {/* Draggable Tool Container */}
       <AnimatePresence>
         {activeTool && (
           <motion.div
             drag
             // Larger drag area to allow moving it around nicely
             dragConstraints={{ left: -window.innerWidth/2, right: window.innerWidth/2, top: -window.innerHeight/2, bottom: window.innerHeight/2 }}
             initial={{ y: 500, opacity: 0 }}
             animate={{ y: 0, opacity: 1 }}
             exit={{ y: 500, opacity: 0 }}
             className="absolute bottom-10 z-20 w-[95%] md:w-[600px] max-h-[70vh] overflow-y-auto bg-white dark:bg-dark-900 rounded-2xl shadow-2xl p-4 cursor-grab active:cursor-grabbing border border-white/20"
             onClick={(e) => e.stopPropagation()} // Prevent closing when interacting with tool
           >
              <div className="w-12 h-1 bg-gray-300 rounded-full mx-auto mb-4" />
              {renderTool(activeTool)}
           </motion.div>
         )}
       </AnimatePresence>
       
       {/* Live Indicator */}
       <div className="absolute bottom-10 left-10 flex items-center gap-2">
          <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
          <span className="font-mono text-sm uppercase">Live</span>
       </div>
    </motion.div>
  );
};