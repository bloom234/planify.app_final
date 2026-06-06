import React from 'react';
import { ToolData, PlannerData, Flashcard, QuizQuestion, MindMapNode, NotesData } from '../types';
import { PlannerCard } from './PlannerCard';
import { FlashcardDeck } from './FlashcardDeck';
import { Quiz } from './Quiz';
import { MindMap } from './MindMap';
import { Notes } from './Notes';

interface ToolRendererProps {
  toolData: ToolData;
}

export const ToolRenderer: React.FC<ToolRendererProps> = ({ toolData }) => {
  switch (toolData.type) {
    case 'planner':
      return <PlannerCard data={toolData.data as PlannerData} />;
    case 'flashcards': {
      const fcData = toolData.data as { deck: Flashcard[]; topic: string };
      return <FlashcardDeck deck={fcData.deck} topic={fcData.topic} />;
    }
    case 'quiz': {
      const quizData = toolData.data as { questions: QuizQuestion[]; topic: string };
      return <Quiz questions={quizData.questions} topic={quizData.topic} />;
    }
    case 'mindmap': {
      const mmData = toolData.data as { root: MindMapNode; topic: string };
      return <MindMap root={mmData.root} topic={mmData.topic} />;
    }
    case 'notes':
      return <Notes data={toolData.data as NotesData} />;
    default:
      return null;
  }
};
