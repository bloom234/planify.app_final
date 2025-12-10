
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, ChatSession, Language } from '../types';
import { Typewriter } from './Typewriter';
import { Button } from './Button';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  sessions: ChatSession[];
  onSelectSession: (id: string) => void;
  onNewChat: () => void;
  onRenameSession: (id: string, newName: string) => void;
  onDeleteSession: (id: string) => void;
  onDeleteAll: () => void;
  onLogout: () => void;
  toggleTheme: () => void;
  isDarkMode: boolean;
  onUpdateLanguage: (lang: Language) => void;
  onToggleTutorMode: (enabled: boolean) => void;
  onUpdateVoice: (voice: string) => void;
  onOpenFocusMode: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen, onClose, user, sessions, onSelectSession, onNewChat, onRenameSession, onDeleteSession, onDeleteAll, onLogout, toggleTheme, isDarkMode, onUpdateLanguage, onToggleTutorMode, onUpdateVoice, onOpenFocusMode
}) => {
  const [showSettings, setShowSettings] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const toggleMenu = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setOpenMenuId(openMenuId === id ? null : id);
    setEditingSessionId(null); // Cancel editing if opening another menu
  };

  const handleStartRename = (session: ChatSession, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingSessionId(session.id);
    setEditName(session.folderName);
    setOpenMenuId(null);
  };

  const handleSaveRename = () => {
    if (editingSessionId) {
      if (editName.trim()) {
        onRenameSession(editingSessionId, editName.trim());
      }
      setEditingSessionId(null);
    }
  };

  const languages: Language[] = ['English', 'Urdu', 'Hindi', 'Arabic', 'Persian'];
  
  // Voices mapping: Display Name -> API Name
  const voices = [
    { label: 'Female 1', id: 'Kore' },
    { label: 'Female 2', id: 'Aoede' },
    { label: 'Male 1', id: 'Puck' },
    { label: 'Male 2', id: 'Charon' },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black z-40 lg:hidden"
          />
          
          {/* Panel */}
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            drag="x"
            dragConstraints={{ right: 0 }}
            dragElastic={0.1}
            onDragEnd={(e, { offset, velocity }) => {
              if (offset.x < -100 || velocity.x < -500) {
                onClose();
              }
            }}
            className="fixed top-0 left-0 h-full w-80 bg-white dark:bg-dark-900 text-gray-900 dark:text-gray-100 shadow-2xl z-50 flex flex-col border-r border-gray-200 dark:border-gray-800"
            onClick={() => {
               setOpenMenuId(null);
               if (editingSessionId) handleSaveRename();
            }}
          >
            <div className="p-6 border-b border-gray-200 dark:border-gray-800 flex justify-between items-center">
              <h2 className="text-xl font-display font-bold text-primary-600 dark:text-primary-400">
                <Typewriter text={showSettings ? "Settings" : "Planify"} speed={50} />
              </h2>
              <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-dark-800 transition-colors lg:hidden">
                <svg className="w-5 h-5 text-gray-500 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 relative">
              <AnimatePresence mode="wait">
                {showSettings ? (
                  // Settings View
                  <motion.div 
                    key="settings"
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-6"
                  >
                    <button 
                      onClick={() => setShowSettings(false)}
                      className="flex items-center gap-2 text-sm text-gray-500 hover:text-primary-600 dark:text-gray-400 dark:hover:text-primary-400 transition-colors"
                    >
                      ← Back to Planners
                    </button>

                    <div className="bg-gray-50 dark:bg-dark-800 p-4 rounded-xl border border-gray-100 dark:border-dark-700">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-400 to-indigo-500 flex items-center justify-center text-white font-bold text-lg shadow-lg">
                          {user?.email[0].toUpperCase()}
                        </div>
                        <div className="overflow-hidden">
                          <p className="text-sm font-medium truncate text-gray-900 dark:text-gray-100">{user?.email}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">{user?.isStudent ? 'Student' : 'User'} • Age {user?.age}</p>
                        </div>
                      </div>
                    </div>

                    {/* Focus Mode Button */}
                    <div className="space-y-2">
                       <h3 className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Productivity</h3>
                       <Button 
                         onClick={onOpenFocusMode}
                         className="w-full justify-between group bg-gradient-to-r from-indigo-500 to-purple-600 text-white border-none"
                       >
                         <span className="flex items-center gap-2">🧠 Enter Focus Mode</span>
                         <span className="group-hover:translate-x-1 transition-transform">→</span>
                       </Button>
                    </div>

                    {/* AI Tutor Mode Toggle */}
                    <div className="bg-gradient-to-br from-primary-50 to-indigo-50 dark:from-dark-800 dark:to-dark-700 p-4 rounded-xl border border-primary-100 dark:border-dark-600 shadow-sm">
                      <div className="flex justify-between items-center">
                        <div>
                          <h3 className="font-semibold text-primary-900 dark:text-primary-100">AI Tutor Mode 🎓</h3>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Friendly explanations & teaching tools.</p>
                        </div>
                        <button
                          onClick={() => onToggleTutorMode(!user?.isTutorMode)}
                          className={`w-12 h-6 rounded-full p-1 transition-colors duration-300 ${user?.isTutorMode ? 'bg-primary-500' : 'bg-gray-300 dark:bg-gray-600'}`}
                        >
                          <div className={`w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform duration-300 ${user?.isTutorMode ? 'translate-x-6' : 'translate-x-0'}`} />
                        </button>
                      </div>
                    </div>

                    {/* Voice Selection */}
                    <div>
                      <h3 className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3">Bot Voice</h3>
                      <div className="grid grid-cols-2 gap-2">
                        {voices.map((v) => (
                           <Button
                             key={v.id}
                             variant={(user?.voiceName || 'Puck') === v.id ? 'primary' : 'secondary'}
                             onClick={() => onUpdateVoice(v.id)}
                             className="text-xs px-2 py-1 justify-center"
                           >
                             {v.label} {((user?.voiceName || 'Puck') === v.id) && '🔊'}
                           </Button>
                        ))}
                      </div>
                    </div>

                    {/* Language Selection */}
                    <div>
                      <h3 className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3">Language</h3>
                      <div className="flex flex-wrap gap-2">
                        {languages.map((lang) => (
                          <Button 
                            key={lang}
                            variant={user?.language === lang ? 'primary' : 'secondary'}
                            onClick={() => onUpdateLanguage(lang)}
                            className={`text-xs px-3 py-1 ${user?.language === lang ? 'ring-2 ring-offset-1 ring-primary-500' : ''}`}
                          >
                            {lang}
                          </Button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h3 className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Account</h3>
                      <Button variant="secondary" className="w-full justify-start text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20" onClick={onLogout}>
                        Log Out
                      </Button>
                      <Button variant="danger" className="w-full justify-start" onClick={onDeleteAll}>
                        Delete All Data
                      </Button>
                    </div>
                  </motion.div>
                ) : (
                  // Main View
                  <motion.div 
                     key="main"
                     initial={{ opacity: 0, x: -20 }}
                     animate={{ opacity: 1, x: 0 }}
                     exit={{ opacity: 0, x: -20 }}
                     transition={{ duration: 0.2 }}
                  >
                     <Button 
                        onClick={onNewChat} 
                        className="w-full mb-6 justify-center shadow-md shadow-primary-500/20"
                        variant="primary"
                     >
                       <span className="text-xl">+</span> New Chat
                     </Button>

                     <div className="flex justify-between items-center mb-3">
                       <h3 className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Folders</h3>
                     </div>
                     <div className="space-y-2 pb-10">
                       {sessions.length === 0 ? (
                         <p className="text-sm text-gray-500 dark:text-gray-400 italic text-center py-4">No conversations yet.</p>
                       ) : (
                         sessions.map(session => (
                           <div key={session.id} className="relative group">
                             {editingSessionId === session.id ? (
                               <div className="w-full px-3 py-3 flex items-center gap-2">
                                  <span className="text-primary-500 text-lg">📁</span>
                                  <input
                                      autoFocus
                                      type="text"
                                      value={editName}
                                      onChange={(e) => setEditName(e.target.value)}
                                      onBlur={handleSaveRename}
                                      onKeyDown={(e) => {
                                          if (e.key === 'Enter') handleSaveRename();
                                          if (e.key === 'Escape') setEditingSessionId(null);
                                      }}
                                      className="flex-1 bg-white dark:bg-dark-900 border border-primary-500 rounded px-2 py-1 text-sm outline-none text-gray-900 dark:text-gray-100 shadow-sm"
                                      onClick={(e) => e.stopPropagation()}
                                  />
                               </div>
                             ) : (
                               <button
                                 onClick={() => onSelectSession(session.id)}
                                 className="w-full text-left px-3 py-3 rounded-lg text-sm hover:bg-gray-100 dark:hover:bg-dark-800 transition-colors flex items-center gap-2 text-gray-700 dark:text-gray-300 pr-8"
                               >
                                  <span className="text-primary-500 text-lg">📁</span>
                                  <span className="truncate flex-1 font-medium">{session.folderName || 'Untitled Folder'}</span>
                               </button>
                             )}
                             
                             {/* Three Dots Button - Only show if not editing */}
                             {editingSessionId !== session.id && (
                               <button 
                                 onClick={(e) => toggleMenu(e, session.id)}
                                 className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full hover:bg-gray-200 dark:hover:bg-dark-700 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 opacity-0 group-hover:opacity-100 transition-all focus:opacity-100"
                               >
                                 <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                                   <circle cx="12" cy="12" r="2" />
                                   <circle cx="12" cy="5" r="2" />
                                   <circle cx="12" cy="19" r="2" />
                                 </svg>
                               </button>
                             )}

                             {/* Dropdown Menu */}
                             <AnimatePresence>
                               {openMenuId === session.id && (
                                 <motion.div 
                                   initial={{ opacity: 0, scale: 0.9, y: 5 }}
                                   animate={{ opacity: 1, scale: 1, y: 0 }}
                                   exit={{ opacity: 0, scale: 0.9, y: 5 }}
                                   className="absolute right-0 top-full mt-1 w-36 bg-white dark:bg-dark-800 rounded-lg shadow-xl border border-gray-100 dark:border-gray-700 z-10 overflow-hidden"
                                 >
                                   <button 
                                     onClick={(e) => handleStartRename(session, e)}
                                     className="w-full text-left px-4 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-dark-700 transition-colors flex items-center gap-2"
                                   >
                                     ✏️ Rename
                                   </button>
                                   <button 
                                     onClick={(e) => { e.stopPropagation(); onDeleteSession(session.id); }}
                                     className="w-full text-left px-4 py-2 text-xs text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors flex items-center gap-2"
                                   >
                                     🗑️ Delete
                                   </button>
                                 </motion.div>
                               )}
                             </AnimatePresence>
                           </div>
                         ))
                       )}
                     </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="p-4 border-t border-gray-200 dark:border-gray-800 flex items-center justify-between gap-2">
              <button
                onClick={toggleTheme}
                className="flex-1 px-3 py-2 rounded-lg bg-gray-50 dark:bg-dark-800 text-sm font-medium hover:bg-gray-100 dark:hover:bg-dark-700 transition-colors text-gray-700 dark:text-gray-300 flex items-center justify-center gap-2"
              >
                {isDarkMode ? '☀️ Light' : '🌙 Dark'}
              </button>
              
              <button
                 onClick={() => {
                   setShowSettings(!showSettings);
                   setEditingSessionId(null);
                 }}
                 className={`p-2 rounded-lg transition-colors ${showSettings ? 'bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400' : 'bg-gray-50 dark:bg-dark-800 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-dark-700'}`}
                 title="Settings"
              >
                <motion.div
                  animate={{ rotate: showSettings ? 90 : 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </motion.div>
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
