import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Message, MessageAction, Attachment, Language, PlannerData, Flashcard, QuizQuestion, MindMapNode, NotesData, ToolData } from '../types';
import { Typewriter } from './Typewriter';
import { PlannerCard } from './PlannerCard';
import { FlashcardDeck } from './FlashcardDeck';
import { Quiz } from './Quiz';
import { MindMap } from './MindMap';
import { Notes } from './Notes';
import { LiveSessionOverlay } from './LiveSessionOverlay';
import { sendMessageToGemini, startChat } from '../services/geminiService';

interface ChatInterfaceProps {
  currentSessionId: string | null;
  initialMessages?: Message[];
  onUpdateSession: (messages: Message[]) => void;
  onNewSession: () => void;
  userEmail: string;
  language: Language;
  isTutorMode: boolean;
  isStudent: boolean;
  voiceName?: string;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({ 
  currentSessionId, initialMessages = [], onUpdateSession, onNewSession, userEmail, language, isTutorMode, isStudent, voiceName
}) => {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [showResources, setShowResources] = useState(false);
  const [isLiveMode, setIsLiveMode] = useState(false); // Live Mode State
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
    const timeout = setTimeout(scrollToBottom, 150);
    return () => clearTimeout(timeout);
  }, [messages, isTyping]);

  useEffect(() => {
    const initializeSession = async () => {
      try {
        if (initialMessages.length > 0) {
          await startChat(initialMessages, language, isTutorMode, isStudent);
        } else {
          setIsTyping(true);
          const welcomeText = await startChat([], language, isTutorMode, isStudent);
          
          let initialActions: MessageAction[] = [];
          if (!isTutorMode) {
            initialActions = [{ label: 'Create New Folder', value: 'Create New Folder', icon: '📁' }];
          } else {
            initialActions = isStudent 
            ? [
              { label: 'Teach me Math', value: 'Teach me Math', icon: '📐' },
              { label: 'Help with History', value: 'Help with History', icon: '📜' },
            ]
            : [
              { label: 'Learn new skill', value: 'I want to learn a new skill', icon: '🚀' },
              { label: 'Project Concept', value: 'Explain a project management concept', icon: '📊' },
            ];
          }
          
          const welcomeMsg: Message = {
            id: Date.now().toString(),
            text: welcomeText,
            sender: 'bot',
            timestamp: Date.now(),
            actions: initialActions
          };
          
          setMessages([welcomeMsg]);
          onUpdateSession([welcomeMsg]);
          setIsTyping(false);
        }
      } catch (error) {
        console.error("Failed to initialize chat session:", error);
        setIsTyping(false);
      }
    };
    
    initializeSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); 

  const addMessage = (msg: Message) => {
    setMessages(prev => {
      const newMsgs = [...prev, msg];
      onUpdateSession(newMsgs);
      return newMsgs;
    });
  };

  const handleActionClick = (action: MessageAction) => {
    handleSendMessage(action.value);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) { 
        alert("File too large. Please select a file under 10MB.");
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        const base64Data = result.split(',')[1];
        setAttachment({
          name: file.name,
          type: file.type.startsWith('image/') ? 'image' : 'file',
          mimeType: file.type || 'text/plain',
          data: base64Data
        });
      };
      reader.onerror = () => {
        console.error("Failed to read file:", reader.error);
        alert("Failed to read the selected file. Please try again.");
      };
      reader.readAsDataURL(file);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSendMessage = async (text: string) => {
    if (!text.trim() && !attachment) return;

    const currentAttachment = attachment;
    setAttachment(null);
    setShowResources(false);

    const userMsg: Message = {
      id: Date.now().toString(),
      text: text,
      sender: 'user',
      timestamp: Date.now(),
      attachment: currentAttachment || undefined
    };
    
    // Capture current history BEFORE adding the new message for the API call
    // (The API expects "history" + "new message")
    const currentHistory = [...messages];
    
    addMessage(userMsg);
    setInputText('');
    setIsTyping(true);

    let response: { text: string; toolData?: ToolData };
    try {
      response = await sendMessageToGemini(
        currentHistory, 
        text, 
        { language, isTutorMode, isStudent },
        currentAttachment || undefined
      );
    } catch (error) {
      console.error("Unexpected error sending message:", error);
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        text: "Something went wrong. Please try again.",
        sender: 'bot',
        timestamp: Date.now(),
      };
      addMessage(errorMsg);
      setIsTyping(false);
      return;
    }
    
    // Actions Logic
    let actions: MessageAction[] = [];
    const lowerText = response.text.toLowerCase();
    
    if (!isTutorMode) {
      // Planner Type: Daily, Weekly, Monthly
      if (lowerText.includes('daily') && lowerText.includes('weekly') && lowerText.includes('monthly')) {
        actions = [
          { label: 'Daily', value: 'I want a Daily plan', icon: '📅' },
          { label: 'Weekly', value: 'I want a Weekly plan', icon: '📆' },
          { label: 'Monthly', value: 'I want a Monthly plan', icon: '🗓️' }
        ];
      }
      // Template Style: Simple, Minimal, Aesthetic
      else if (lowerText.includes('simple') && lowerText.includes('minimal') && lowerText.includes('aesthetic')) {
        actions = [
          { label: 'Simple & Plain', value: 'Simple and Plain', icon: '📝' },
          { label: 'Minimal & Professional', value: 'Minimal and Professional', icon: '💼' },
          { label: 'Cute & Aesthetic', value: 'Cute and Aesthetic', icon: '✨' }
        ];
      }
      // Finished / Restart
      else if (lowerText.includes('created') || lowerText.includes('generated')) {
         actions = [{ label: 'Start New Plan', value: 'Create another plan', icon: '🔄' }];
      }
    }

    const botMsg: Message = {
      id: (Date.now() + 1).toString(),
      text: response.text,
      sender: 'bot',
      timestamp: Date.now(),
      actions: actions.length > 0 ? actions : undefined,
      toolData: response.toolData
    };

    addMessage(botMsg);
    setIsTyping(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(inputText);
    }
  };

  const handleLiveSessionEnd = (data: { transcripts: Array<{sender: 'user' | 'bot', text: string}>, tools: ToolData[] }) => {
    setIsLiveMode(false);
    
    const { transcripts, tools } = data;
    let timestamp = Date.now();
    const newMessages: Message[] = [];
    
    // 1. Add Transcripts
    transcripts.forEach((t, idx) => {
      newMessages.push({
        id: (timestamp + idx).toString(),
        text: t.text,
        sender: t.sender,
        timestamp: timestamp + idx
      });
    });

    // 2. Add Generated Tools (as bot messages)
    if (tools.length > 0) {
      // Filter out duplicate tools if needed, or just append the last one if that's preferred.
      // We'll append all unique tools generated.
      tools.forEach((tool, i) => {
         newMessages.push({
           id: (timestamp + transcripts.length + i).toString(),
           text: "Here is the content I generated during our call:",
           sender: 'bot',
           timestamp: timestamp + transcripts.length + i,
           toolData: tool
         });
      });
    }
    
    if (newMessages.length > 0) {
      setMessages(prev => {
        const updated = [...prev, ...newMessages];
        onUpdateSession(updated);
        return updated;
      });
    }
  };

  const renderTool = (toolData: Message['toolData']) => {
    if (!toolData) return null;
    
    switch (toolData.type) {
      case 'planner':
        return <PlannerCard data={toolData.data as PlannerData} />;
      case 'flashcards':
        const fcData = toolData.data as { deck: Flashcard[], topic: string };
        return <FlashcardDeck deck={fcData.deck} topic={fcData.topic} />;
      case 'quiz':
        const quizData = toolData.data as { questions: QuizQuestion[], topic: string };
        return <Quiz questions={quizData.questions} topic={quizData.topic} />;
      case 'mindmap':
        const mmData = toolData.data as { root: MindMapNode, topic: string };
        return <MindMap root={mmData.root} topic={mmData.topic} />;
      case 'notes':
        const notesData = toolData.data as NotesData;
        return <Notes data={notesData} />;
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-dark-900 transition-colors duration-300 relative">
      {/* Live Mode Overlay */}
      <AnimatePresence>
        {isLiveMode && (
          <LiveSessionOverlay 
            config={{ language, isTutorMode, isStudent, voiceName }}
            onClose={handleLiveSessionEnd}
          />
        )}
      </AnimatePresence>

      <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6">
        <AnimatePresence>
          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.3 }}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] lg:max-w-[75%] px-5 py-4 rounded-2xl shadow-sm text-sm md:text-base ${
                    isUser
                      ? 'bg-gradient-to-br from-primary-500 to-primary-600 text-white rounded-br-none'
                      : 'bg-gray-100 dark:bg-dark-800 text-gray-800 dark:text-gray-200 rounded-bl-none border border-gray-200 dark:border-gray-700'
                  }`}
                >
                  {msg.attachment && (
                     <div className="mb-4">
                       {msg.attachment.type === 'image' ? (
                         <div className={`rounded-xl overflow-hidden border-2 shadow-sm max-w-sm ${isUser ? 'border-white/20' : 'border-gray-200 dark:border-gray-700'}`}>
                           <img 
                             src={`data:${msg.attachment.mimeType};base64,${msg.attachment.data}`} 
                             alt={msg.attachment.name}
                             className="w-full h-auto max-h-[300px] object-cover bg-white dark:bg-black/20"
                           />
                           <div className="px-3 py-2 bg-black/40 text-white text-xs truncate font-medium backdrop-blur-sm">
                             {msg.attachment.name}
                           </div>
                         </div>
                       ) : (
                         <div className={`flex items-center gap-3 p-3 rounded-xl border max-w-sm ${
                            isUser 
                              ? 'bg-white/10 border-white/20' 
                              : 'bg-white dark:bg-dark-700 border-gray-200 dark:border-dark-600'
                         }`}>
                           <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-xl shadow-inner ${
                              isUser 
                                ? 'bg-white/20 text-white' 
                                : 'bg-gray-100 dark:bg-dark-600 text-gray-700 dark:text-gray-200'
                           }`}>
                             {msg.attachment.mimeType.includes('pdf') ? '📄' : '📎'}
                           </div>
                           <div className="flex-1 overflow-hidden min-w-0">
                             <p className={`text-sm font-bold truncate ${!isUser ? 'text-gray-900 dark:text-gray-100' : ''}`}>{msg.attachment.name}</p>
                             <p className={`text-[10px] uppercase ${isUser ? 'opacity-75' : 'text-gray-500 dark:text-gray-300'}`}>{msg.attachment.mimeType.split('/')[1] || 'FILE'}</p>
                           </div>
                           <div className={`text-sm font-medium px-2 py-1 rounded ${
                              isUser
                                ? 'text-white/80 bg-white/10'
                                : 'text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-dark-600'
                           }`}>Imported</div>
                         </div>
                       )}
                     </div>
                  )}

                  {msg.sender === 'bot' ? (
                     <Typewriter text={msg.text} speed={15} />
                  ) : (
                    msg.text
                  )}

                  {isTutorMode && msg.sender === 'bot' && !msg.toolData && (
                    <div className="mt-2 pt-2 border-t border-black/10 dark:border-white/10">
                       <button 
                         onClick={() => handleSendMessage("Explain this like I'm 5")}
                         className="text-xs font-bold text-primary-600 dark:text-primary-400 hover:underline flex items-center gap-1"
                       >
                         👶 Explain like I'm 5
                       </button>
                    </div>
                  )}
                </div>

                {msg.actions && msg.sender === 'bot' && (
                  <div className="flex flex-wrap gap-3 mt-4 ml-2">
                    {msg.actions.map((action, idx) => (
                      <motion.button
                        key={idx}
                        initial={{ opacity: 0, scale: 0.8, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        onClick={() => handleActionClick(action)}
                        className="px-5 py-3 rounded-3xl bg-white dark:bg-dark-800 border-2 border-primary-100 dark:border-dark-700 text-primary-600 dark:text-primary-400 font-bold text-sm shadow-sm hover:shadow-md hover:border-primary-400 dark:hover:border-primary-500 transition-all duration-300"
                      >
                        <span className="flex items-center gap-2">
                           {action.icon && <span className="text-xl">{action.icon}</span>}
                           {action.label}
                        </span>
                      </motion.button>
                    ))}
                  </div>
                )}

                {msg.toolData && renderTool(msg.toolData)}

              </motion.div>
            );
          })}
          
          {isTyping && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-1 ml-2 p-2">
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 bg-white dark:bg-dark-900 border-t border-gray-100 dark:border-gray-800 relative z-20">
        
        {isTutorMode && (
          <div className="absolute -top-16 right-4 z-30">
            <AnimatePresence>
              {showResources && (
                <motion.div 
                   initial={{ opacity: 0, scale: 0.8, y: 10 }}
                   animate={{ opacity: 1, scale: 1, y: 0 }}
                   exit={{ opacity: 0, scale: 0.8, y: 10 }}
                   className="absolute bottom-14 right-0 flex flex-col gap-2 min-w-[160px]"
                >
                  <button onClick={() => { setShowResources(false); fileInputRef.current?.click(); }} className="bg-white dark:bg-dark-800 p-3 rounded-xl shadow-lg border border-gray-100 dark:border-dark-700 text-sm font-medium hover:bg-primary-50 dark:hover:bg-dark-700 text-left flex items-center gap-2 text-gray-800 dark:text-gray-200">📂 Upload File</button>
                  <button onClick={() => handleSendMessage("Make flashcards based on this")} className="bg-white dark:bg-dark-800 p-3 rounded-xl shadow-lg border border-gray-100 dark:border-dark-700 text-sm font-medium hover:bg-primary-50 dark:hover:bg-dark-700 text-left flex items-center gap-2 text-gray-800 dark:text-gray-200">🗂️ Flashcards</button>
                  <button onClick={() => handleSendMessage("Quiz me on this")} className="bg-white dark:bg-dark-800 p-3 rounded-xl shadow-lg border border-gray-100 dark:border-dark-700 text-sm font-medium hover:bg-primary-50 dark:hover:bg-dark-700 text-left flex items-center gap-2 text-gray-800 dark:text-gray-200">❓ Quiz Me</button>
                  <button onClick={() => handleSendMessage("Make a mind map for this")} className="bg-white dark:bg-dark-800 p-3 rounded-xl shadow-lg border border-gray-100 dark:border-dark-700 text-sm font-medium hover:bg-primary-50 dark:hover:bg-dark-700 text-left flex items-center gap-2 text-gray-800 dark:text-gray-200">🧠 Mind Map</button>
                  <button onClick={() => handleSendMessage("Create concise notes for this")} className="bg-white dark:bg-dark-800 p-3 rounded-xl shadow-lg border border-gray-100 dark:border-dark-700 text-sm font-medium hover:bg-primary-50 dark:hover:bg-dark-700 text-left flex items-center gap-2 text-gray-800 dark:text-gray-200">📝 Make Notes</button>
                </motion.div>
              )}
            </AnimatePresence>
            <button
               onClick={() => setShowResources(!showResources)}
               className={`p-3 rounded-full shadow-lg transition-all duration-300 ${showResources ? 'bg-indigo-600 rotate-45 text-white' : 'bg-white dark:bg-dark-800 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-dark-700'}`}
               title="Learning Resources"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
               </svg>
            </button>
          </div>
        )}

        <div className="max-w-4xl mx-auto flex flex-col gap-2">
           <AnimatePresence>
             {attachment && (
               <motion.div 
                 initial={{ opacity: 0, y: 10 }}
                 animate={{ opacity: 1, y: 0 }}
                 exit={{ opacity: 0, y: 10 }}
                 className="flex items-center justify-between p-3 bg-gray-50 dark:bg-dark-800 rounded-xl border border-gray-100 dark:border-gray-700 self-start min-w-[200px]"
               >
                 <div className="flex items-center gap-2">
                   <div className="w-8 h-8 rounded-lg bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-600">
                     {attachment.type === 'image' ? '🖼️' : '📎'}
                   </div>
                   <div className="flex flex-col">
                      <span className="text-xs font-medium truncate max-w-[150px] text-gray-900 dark:text-gray-200">{attachment.name}</span>
                      <span className="text-[10px] text-gray-500 uppercase">{attachment.type}</span>
                   </div>
                 </div>
                 <button 
                   onClick={() => setAttachment(null)}
                   className="ml-4 p-1 rounded-full hover:bg-gray-200 dark:hover:bg-dark-700 text-gray-400 hover:text-red-500 transition-colors"
                 >
                   ✕
                 </button>
               </motion.div>
             )}
           </AnimatePresence>

           <div className="flex gap-2 items-center">
             <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileSelect} 
                className="hidden" 
                accept="image/*,application/pdf,text/plain,text/markdown,text/csv,application/json" 
             />
             
             {/* File Attachment Button */}
             <button
               onClick={() => fileInputRef.current?.click()}
               className="p-3 rounded-full bg-gray-100 dark:bg-dark-800 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-dark-700 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
               title="Attach file"
             >
               <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
               </svg>
             </button>

             {/* Live Mode Microphone Button */}
             <button
               onClick={() => setIsLiveMode(true)}
               className="p-3 rounded-full bg-red-50 dark:bg-red-900/20 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"
               title="Start Voice Chat"
             >
               <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
               </svg>
             </button>

             <input
               type="text"
               value={inputText}
               onChange={(e) => setInputText(e.target.value)}
               onKeyDown={handleKeyPress}
               placeholder={attachment ? "Type to add context, or send to analyze..." : isTutorMode ? "Ask Prof. Planify..." : "Type your message..."}
               className="flex-1 px-5 py-3 rounded-full bg-gray-100 dark:bg-dark-800 text-gray-900 dark:text-white border-none focus:ring-2 focus:ring-primary-500 outline-none transition-all placeholder-gray-400 dark:placeholder-gray-500"
             />
             <button
               onClick={() => handleSendMessage(inputText)}
               disabled={(!inputText.trim() && !attachment) || isTyping}
               className="p-3 rounded-full bg-primary-600 text-white shadow-lg hover:shadow-primary-500/30 hover:scale-105 disabled:opacity-50 disabled:scale-100 transition-all"
             >
               <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
               </svg>
             </button>
           </div>
        </div>
      </div>
    </div>
  );
}