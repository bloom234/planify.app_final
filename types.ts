
export type Theme = 'light' | 'dark';
export type Language = 'English' | 'Urdu' | 'Hindi' | 'Arabic' | 'Persian';

export interface User {
  email: string;
  isStudent: boolean;
  age: string;
  id: string;
  language: Language;
  isTutorMode?: boolean;
  voiceName?: string; // 'Puck', 'Charon', 'Kore', 'Fenrir'
}

export interface PlannerData {
  title: string;
  type: 'Daily' | 'Weekly' | 'Monthly';
  schedule: Array<{ time: string; activity: string; category: string; done?: boolean }>;
  theme: string;
}

export interface Flashcard {
  id?: string;
  front: string;
  back: string;
  // SRS Fields
  interval?: number; // Days until next review
  repetition?: number; // Number of successful recalls
  easeFactor?: number; // Difficulty multiplier (default 2.5)
  dueDate?: number; // Timestamp for next review
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
}

export interface MindMapNode {
  id: string;
  label: string;
  children?: MindMapNode[];
}

export interface NotesData {
  title: string;
  content?: string;
  bulletPoints?: string[];
}

export interface ToolData {
  type: 'planner' | 'flashcards' | 'quiz' | 'mindmap' | 'notes';
  data: PlannerData | { deck: Flashcard[], topic: string } | { questions: QuizQuestion[], topic: string } | { root: MindMapNode, topic: string } | NotesData;
}

export interface MessageAction {
  label: string;
  value: string;
  icon?: string;
  handler?: () => void;
}

export interface Attachment {
  name: string;
  type: 'image' | 'file';
  mimeType: string;
  data: string; // base64 string without data URI prefix
}

export interface Message {
  id: string;
  text: string;
  sender: 'bot' | 'user';
  timestamp: number;
  actions?: MessageAction[];
  toolData?: ToolData; // Replaces 'planner' to support multiple tools
  isTyping?: boolean;
  attachment?: Attachment;
}

export interface ChatSession {
  id: string;
  folderName: string;
  messages: Message[];
  createdAt: number;
}

export interface AppState {
  user: User | null;
  theme: Theme;
  currentSessionId: string | null;
  sessions: ChatSession[];
  isSidebarOpen: boolean;
  view: 'auth' | 'chat' | 'focus';
}

// Focus Mode Types
export type FocusTheme = 
  | 'default' 
  | 'bw' 
  | 'pink-black' 
  | 'white-blue' 
  | 'pink-yellow';

export interface RecordedVideo {
  id: string;
  url: string;
  timestamp: number;
  themeUsed: FocusTheme;
  bgSound?: string;
  blob?: Blob;
  duration?: number;
}
