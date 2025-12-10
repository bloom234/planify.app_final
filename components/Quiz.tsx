import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { QuizQuestion } from '../types';
import { Button } from './Button';

interface QuizProps {
  questions: QuizQuestion[];
  topic: string;
}

export const Quiz: React.FC<QuizProps> = ({ questions, topic }) => {
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [completed, setCompleted] = useState(false);

  const handleOptionClick = (index: number) => {
    if (showResult) return;
    setSelectedOption(index);
  };

  const handleSubmit = () => {
    if (selectedOption === null) return;
    
    const isCorrect = selectedOption === questions[currentQIndex].correctAnswerIndex;
    if (isCorrect) setScore(s => s + 1);
    
    setShowResult(true);
  };

  const handleNext = () => {
    if (currentQIndex < questions.length - 1) {
      setCurrentQIndex(prev => prev + 1);
      setSelectedOption(null);
      setShowResult(false);
    } else {
      setCompleted(true);
    }
  };

  if (completed) {
    return (
      <div className="w-full max-w-md mx-auto my-4 bg-white dark:bg-dark-800 p-8 rounded-2xl shadow-lg border border-primary-100 dark:border-dark-700 text-center">
        <div className="text-6xl mb-4">🏆</div>
        <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Quiz Completed!</h3>
        <p className="text-gray-500 dark:text-gray-400 mb-6">Topic: {topic}</p>
        
        <div className="text-4xl font-display font-bold text-primary-600 mb-6">
          {score} / {questions.length}
        </div>
        
        <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700 mb-6">
          <div className="bg-primary-600 h-2.5 rounded-full" style={{ width: `${(score / questions.length) * 100}%` }}></div>
        </div>
        
        <p className="text-sm text-gray-500">Great job practicing!</p>
      </div>
    );
  }

  const question = questions[currentQIndex];

  return (
    <div className="w-full max-w-md mx-auto my-4 bg-white dark:bg-dark-800 p-6 rounded-2xl shadow-md border border-primary-100 dark:border-dark-700">
      <div className="flex justify-between items-center mb-6">
        <span className="text-xs font-bold uppercase text-primary-600 bg-primary-50 dark:bg-primary-900/20 px-2 py-1 rounded">Quiz</span>
        <span className="text-xs text-gray-500">Question {currentQIndex + 1} of {questions.length}</span>
      </div>

      <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-6 leading-relaxed">
        {question.question}
      </h4>

      <div className="space-y-3 mb-6">
        {question.options.map((option, idx) => {
           let stateStyles = "border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-dark-700";
           if (selectedOption === idx) stateStyles = "border-primary-500 bg-primary-50 dark:bg-primary-900/20 ring-1 ring-primary-500";
           if (showResult) {
             if (idx === question.correctAnswerIndex) stateStyles = "border-green-500 bg-green-50 dark:bg-green-900/20 ring-1 ring-green-500";
             else if (selectedOption === idx && idx !== question.correctAnswerIndex) stateStyles = "border-red-500 bg-red-50 dark:bg-red-900/20 ring-1 ring-red-500";
           }

           return (
            <button
              key={idx}
              onClick={() => handleOptionClick(idx)}
              disabled={showResult}
              className={`w-full text-left p-4 rounded-xl border transition-all duration-200 text-sm md:text-base dark:text-gray-200 ${stateStyles}`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-6 h-6 rounded-full border flex items-center justify-center text-xs ${
                    showResult && idx === question.correctAnswerIndex ? 'bg-green-500 text-white border-green-500' :
                    showResult && selectedOption === idx && idx !== question.correctAnswerIndex ? 'bg-red-500 text-white border-red-500' :
                    selectedOption === idx ? 'bg-primary-500 text-white border-primary-500' : 'border-gray-300 dark:border-gray-600'
                }`}>
                  {String.fromCharCode(65 + idx)}
                </div>
                {option}
              </div>
            </button>
           );
        })}
      </div>

      {showResult && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 p-4 bg-gray-50 dark:bg-dark-900 rounded-lg text-sm text-gray-700 dark:text-gray-300">
          <p><span className="font-bold">Explanation:</span> {question.explanation}</p>
        </motion.div>
      )}

      <Button className="w-full" onClick={showResult ? handleNext : handleSubmit} disabled={selectedOption === null}>
        {showResult ? (currentQIndex === questions.length - 1 ? "Finish Quiz" : "Next Question") : "Check Answer"}
      </Button>
    </div>
  );
};