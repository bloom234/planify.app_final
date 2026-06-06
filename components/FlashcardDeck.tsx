import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flashcard } from '../types';
import { Button } from './Button';

interface FlashcardDeckProps {
  deck: Flashcard[];
  topic: string;
}

// SM-2 Algorithm Implementation
export const calculateSRS = (card: Flashcard, quality: number): Flashcard => {
  let { interval = 0, repetition = 0, easeFactor = 2.5 } = card;

  if (quality >= 3) {
    // Correct response
    if (repetition === 0) {
      interval = 1;
    } else if (repetition === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * easeFactor);
    }
    repetition += 1;
  } else {
    // Incorrect response - Reset logic
    repetition = 0;
    interval = 1; // 1 day (conceptually), but in session we re-queue immediately
  }

  // Update Ease Factor
  easeFactor = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  if (easeFactor < 1.3) easeFactor = 1.3;

  return {
    ...card,
    interval,
    repetition,
    easeFactor,
    dueDate: Date.now() + interval * 24 * 60 * 60 * 1000 // Future timestamp
  };
};

export const FlashcardDeck: React.FC<FlashcardDeckProps> = ({ deck, topic }) => {
  // We maintain a local queue for the active study session
  const [studyQueue, setStudyQueue] = useState<Flashcard[]>([]);
  const [completedCards, setCompletedCards] = useState<Flashcard[]>([]);
  const [isFlipped, setIsFlipped] = useState(false);
  const [sessionStarted, setSessionStarted] = useState(false);

  // Initialize deck with IDs and default SRS values if missing
  useEffect(() => {
    const initializedDeck = deck.map((card, index) => ({
      ...card,
      id: card.id || `card-${index}`,
      interval: card.interval || 0,
      repetition: card.repetition || 0,
      easeFactor: card.easeFactor || 2.5
    }));
    setStudyQueue(initializedDeck);
  }, [deck]);

  const currentCard = studyQueue[0];

  const handleRate = (quality: number) => {
    if (!currentCard) return;

    const updatedCard = calculateSRS(currentCard, quality);
    
    // Animation reset
    setIsFlipped(false);

    setTimeout(() => {
      if (quality < 3) {
        // "Again": Re-queue card at the end of current session (or slightly delayed)
        // We create a new array without the first element, then push the updated card to the end
        setStudyQueue(prev => [...prev.slice(1), updatedCard]);
      } else {
        // "Hard/Good/Easy": Mark as done for this session
        setCompletedCards(prev => [...prev, updatedCard]);
        setStudyQueue(prev => prev.slice(1));
      }
    }, 200);
  };

  const handleReset = () => {
    setStudyQueue([...completedCards, ...studyQueue]); // Rough restart
    setCompletedCards([]);
    setSessionStarted(false);
  };

  if (!sessionStarted && studyQueue.length > 0) {
    return (
      <div className="w-full max-w-md mx-auto my-4 bg-white dark:bg-dark-800 p-8 rounded-2xl border border-primary-100 dark:border-dark-700 text-center shadow-lg">
        <div className="text-4xl mb-4">🗂️</div>
        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{topic}</h3>
        <p className="text-gray-500 dark:text-gray-400 mb-6">{studyQueue.length} cards due for review.</p>
        <Button onClick={() => setSessionStarted(true)} className="w-full">Start Study Session</Button>
      </div>
    );
  }

  if (studyQueue.length === 0 && completedCards.length > 0) {
    return (
      <div className="w-full max-w-md mx-auto my-4 bg-gray-50 dark:bg-dark-800 p-8 rounded-2xl border border-green-200 dark:border-dark-700 text-center shadow-lg">
        <div className="text-6xl mb-4">🎉</div>
        <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">You're all caught up!</h3>
        <p className="text-gray-500 dark:text-gray-400 mb-6">You reviewed {completedCards.length} cards.</p>
        <Button variant="secondary" onClick={handleReset}>Review Again</Button>
      </div>
    );
  }

  if (!currentCard) return null;

  return (
    <div className="w-full max-w-md mx-auto my-4 bg-gray-50 dark:bg-dark-800/50 p-6 rounded-2xl border border-primary-100 dark:border-dark-700">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-display font-bold text-sm text-primary-600 dark:text-primary-400 truncate max-w-[200px]">{topic}</h3>
        <span className="text-xs font-mono text-gray-500">Remaining: {studyQueue.length}</span>
      </div>

      <div className="relative h-80 perspective-1000 group cursor-pointer mb-6" onClick={() => setIsFlipped(!isFlipped)}>
        <motion.div
          className="w-full h-full relative preserve-3d transition-all duration-500"
          animate={{ rotateY: isFlipped ? 180 : 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Front (Question) */}
          <div 
            className="absolute inset-0 bg-white dark:bg-dark-700 rounded-xl shadow-lg border-2 border-primary-100 dark:border-dark-600 flex flex-col items-center justify-center p-8 text-center"
            style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
          >
            <div className="absolute top-4 left-4 bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide border border-primary-200 dark:border-primary-800/50">
              Question
            </div>
            
            <div className="flex-1 flex items-center justify-center overflow-y-auto w-full custom-scrollbar">
               <p className="text-xl font-medium text-gray-800 dark:text-gray-100 leading-relaxed">{currentCard.front}</p>
            </div>
            
            <p className="mt-4 text-xs text-gray-400 animate-pulse flex items-center gap-1">
              <span>Tap to flip</span> 
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            </p>
          </div>

          {/* Back (Answer) */}
          <div 
            className="absolute inset-0 bg-white dark:bg-dark-800 text-gray-900 dark:text-white rounded-xl shadow-lg border-2 border-indigo-100 dark:border-indigo-900 flex flex-col items-center justify-center p-8 text-center"
            style={{ transform: 'rotateY(180deg)', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
          >
             <div className="absolute top-4 left-4 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide border border-indigo-200 dark:border-indigo-800/50">
               Answer
             </div>
            
            <div className="flex-1 flex items-center justify-center overflow-y-auto w-full custom-scrollbar">
              <p className="text-lg font-medium leading-relaxed">{currentCard.back}</p>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="h-16">
        <AnimatePresence mode="wait">
          {!isFlipped ? (
             <motion.div 
               key="placeholder"
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               className="flex items-center justify-center h-full text-sm text-gray-400 italic"
             >
               Flip card to rate recall
             </motion.div>
          ) : (
            <motion.div 
              key="controls"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="grid grid-cols-4 gap-2"
            >
              <button 
                onClick={() => handleRate(1)}
                className="flex flex-col items-center justify-center p-2 rounded-lg bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/40 text-red-600 dark:text-red-400 transition-colors"
              >
                <span className="text-xs font-bold">Again</span>
                <span className="text-[10px] opacity-70">&lt; 1m</span>
              </button>

              <button 
                onClick={() => handleRate(3)}
                className="flex flex-col items-center justify-center p-2 rounded-lg bg-orange-50 hover:bg-orange-100 dark:bg-orange-900/20 dark:hover:bg-orange-900/40 text-orange-600 dark:text-orange-400 transition-colors"
              >
                <span className="text-xs font-bold">Hard</span>
                <span className="text-[10px] opacity-70">2d</span>
              </button>
              
              <button 
                onClick={() => handleRate(4)}
                className="flex flex-col items-center justify-center p-2 rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/20 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-400 transition-colors"
              >
                <span className="text-xs font-bold">Good</span>
                <span className="text-[10px] opacity-70">3d</span>
              </button>
              
              <button 
                onClick={() => handleRate(5)}
                className="flex flex-col items-center justify-center p-2 rounded-lg bg-green-50 hover:bg-green-100 dark:bg-green-900/20 dark:hover:bg-green-900/40 text-green-600 dark:text-green-400 transition-colors"
              >
                <span className="text-xs font-bold">Easy</span>
                <span className="text-[10px] opacity-70">4d</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};