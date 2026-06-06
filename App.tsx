
import React, { useState, useEffect } from 'react';
import { User, ChatSession, Message, Language } from './types';
import { AuthScreen } from './components/AuthScreen';
import { ChatInterface } from './components/ChatInterface';
import { Sidebar } from './components/Sidebar';
import { FocusMode } from './components/FocusMode';

const App: React.FC = () => {
  // State
  const [user, setUser] = useState<User | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [view, setView] = useState<'auth' | 'chat' | 'focus'>('auth');

  // Touch handling for swipe gesture
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  // Load from LocalStorage
  useEffect(() => {
    // Check theme - Default to Light Mode
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
      setIsDarkMode(true);
      document.documentElement.classList.add('dark');
    } else {
      setIsDarkMode(false);
      document.documentElement.classList.remove('dark');
      // Set default to light if nothing is saved
      if (!savedTheme) localStorage.setItem('theme', 'light');
    }

    // Check for active user session
    const activeUser = localStorage.getItem('planify_active_user');
    if (activeUser) {
      try {
        const parsedUser = JSON.parse(activeUser);
        // Validate required fields before trusting localStorage data
        if (parsedUser && typeof parsedUser.email === 'string' && parsedUser.email.includes('@')) {
          if (!parsedUser.language) parsedUser.language = 'English';
          handleLogin(parsedUser);
        } else {
          localStorage.removeItem('planify_active_user');
        }
      } catch (e) {
        console.error("Failed to restore user session", e);
        localStorage.removeItem('planify_active_user');
      }
    }
  }, []);

  // Handle Login/Load Data
  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
    localStorage.setItem('planify_active_user', JSON.stringify(loggedInUser));
    
    // Load data for this user
    const savedData = localStorage.getItem(`planify_data_${loggedInUser.email}`);
    if (savedData) {
      const parsed = JSON.parse(savedData);
      setSessions(parsed.sessions || []);
      if (parsed.sessions && parsed.sessions.length > 0) {
        setCurrentSessionId(parsed.sessions[parsed.sessions.length - 1].id);
      }
    }
    setView('chat');
  };

  const handleUpdateSession = (messages: Message[]) => {
    let folderNameUpdate: string | undefined;

    // Check if the latest message has a toolData (planner) with a title
    const lastMsg = messages[messages.length - 1];
    if (lastMsg && lastMsg.toolData && lastMsg.toolData.type === 'planner' && 'title' in lastMsg.toolData.data) {
      folderNameUpdate = lastMsg.toolData.data.title;
    }

    if (!currentSessionId) {
      // Create new session
      const newId = Date.now().toString();
      const newSession: ChatSession = {
        id: newId,
        folderName: folderNameUpdate || `Chat ${sessions.length + 1}`,
        messages,
        createdAt: Date.now()
      };
      setSessions([...sessions, newSession]);
      setCurrentSessionId(newId);
      saveData(user!, [...sessions, newSession]);
    } else {
      // Update existing
      const updatedSessions = sessions.map(s => {
        if (s.id === currentSessionId) {
          return { 
            ...s, 
            messages,
            folderName: folderNameUpdate || s.folderName 
          };
        }
        return s;
      });
      setSessions(updatedSessions);
      saveData(user!, updatedSessions);
    }
  };

  const handleRenameSession = (sessionId: string, newName: string) => {
    const updatedSessions = sessions.map(s =>
      s.id === sessionId ? { ...s, folderName: newName } : s
    );
    setSessions(updatedSessions);
    saveData(user!, updatedSessions);
  };

  const handleDeleteSession = (sessionId: string) => {
    if (confirm("Are you sure?")) {
      const updatedSessions = sessions.filter(s => s.id !== sessionId);
      setSessions(updatedSessions);
      saveData(user!, updatedSessions);
      
      if (currentSessionId === sessionId) {
        setCurrentSessionId(null);
      }
    }
  };

  const saveData = (currentUser: User, currentSessions: ChatSession[]) => {
    localStorage.setItem(`planify_data_${currentUser.email}`, JSON.stringify({
      user: currentUser,
      sessions: currentSessions
    }));
  };

  const handleToggleTheme = () => {
    setIsDarkMode(prev => {
      const next = !prev;
      if (next) document.documentElement.classList.add('dark');
      else document.documentElement.classList.remove('dark');
      localStorage.theme = next ? 'dark' : 'light';
      return next;
    });
  };

  const handleUpdateLanguage = (lang: Language) => {
    if (!user) return;
    const updatedUser = { ...user, language: lang };
    setUser(updatedUser);
    localStorage.setItem('planify_active_user', JSON.stringify(updatedUser));
    saveData(updatedUser, sessions);
  };

  const handleToggleTutorMode = (enabled: boolean) => {
    if (!user) return;
    const updatedUser = { ...user, isTutorMode: enabled };
    setUser(updatedUser);
    localStorage.setItem('planify_active_user', JSON.stringify(updatedUser));
    saveData(updatedUser, sessions);
  };
  
  const handleUpdateVoice = (voice: string) => {
    if (!user) return;
    const updatedUser = { ...user, voiceName: voice };
    setUser(updatedUser);
    localStorage.setItem('planify_active_user', JSON.stringify(updatedUser));
    saveData(updatedUser, sessions);
  }

  const handleDeleteAll = () => {
    if (confirm("Are you sure? This will delete all your chats and account info.")) {
      if (user) {
        localStorage.removeItem(`planify_data_${user.email}`);
        localStorage.removeItem('planify_active_user');
      }
      handleLogout();
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('planify_active_user');
    setSessions([]);
    setCurrentSessionId(null);
    setView('auth');
    setIsSidebarOpen(false);
  };

  const getCurrentMessages = () => {
    if (!currentSessionId) return [];
    const session = sessions.find(s => s.id === currentSessionId);
    return session ? session.messages : [];
  };

  // Touch Handlers for Swipe
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isRightSwipe = distance < -50; // Negative distance means moving right
    
    if (isRightSwipe && view !== 'focus') {
      setIsSidebarOpen(true);
    }
  };

  return (
    <div className={`h-screen w-full overflow-hidden flex flex-col ${isDarkMode ? 'dark' : ''}`}>
      {view === 'auth' && (
        <AuthScreen onComplete={handleLogin} />
      )}

      {view === 'focus' && (
        <FocusMode onBack={() => setView('chat')} />
      )}

      {view === 'chat' && (
        <div className="relative h-full flex flex-col lg:flex-row bg-white dark:bg-dark-900">
          {/* Sidebar Trigger Area (Desktop Hover) */}
          <div 
            className="hidden lg:block fixed top-0 left-0 w-4 h-full z-50 hover:bg-transparent"
            onMouseEnter={() => setIsSidebarOpen(true)}
          />

          {/* Mobile Edge Swipe Detector */}
          {!isSidebarOpen && (
            <div 
              className="fixed top-0 bottom-0 left-0 w-6 z-40 lg:hidden"
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
            />
          )}

          <Sidebar
            isOpen={isSidebarOpen}
            onClose={() => setIsSidebarOpen(false)}
            user={user}
            sessions={sessions}
            onSelectSession={(id) => {
              setCurrentSessionId(id);
              setIsSidebarOpen(false);
            }}
            onNewChat={() => {
              setCurrentSessionId(null);
              setIsSidebarOpen(false);
            }}
            onRenameSession={handleRenameSession}
            onDeleteSession={handleDeleteSession}
            onDeleteAll={handleDeleteAll}
            onLogout={handleLogout}
            toggleTheme={handleToggleTheme}
            isDarkMode={isDarkMode}
            onUpdateLanguage={handleUpdateLanguage}
            onToggleTutorMode={handleToggleTutorMode}
            onUpdateVoice={handleUpdateVoice}
            onOpenFocusMode={() => {
              setIsSidebarOpen(false);
              setView('focus');
            }}
          />

          {/* Mobile Header Bar */}
          {!isSidebarOpen && (
            <div className="lg:hidden flex items-center px-4 py-3 bg-white dark:bg-dark-900 border-b border-gray-100 dark:border-dark-800 shrink-0 z-20 transition-colors duration-300">
               <button 
                 onClick={() => setIsSidebarOpen(true)}
                 className="p-2 -ml-2 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-800 text-gray-600 dark:text-gray-300 transition-colors"
               >
                 <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                 </svg>
               </button>
               <span className="font-display font-bold text-lg ml-2 text-gray-900 dark:text-white">Planify</span>
            </div>
          )}

          {/* Main Chat Area */}
          <main className="flex-1 min-h-0 relative">
            <ChatInterface
              key={currentSessionId || 'new'}
              currentSessionId={currentSessionId}
              initialMessages={getCurrentMessages()}
              onUpdateSession={handleUpdateSession}
              onNewSession={() => setCurrentSessionId(null)}
              userEmail={user?.email || ''}
              language={user?.language || 'English'}
              isTutorMode={user?.isTutorMode || false}
              isStudent={user?.isStudent ?? true}
              voiceName={user?.voiceName}
            />
          </main>
        </div>
      )}
    </div>
  );
};

export default App;
