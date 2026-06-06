import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from './Button';
import { FocusTheme, RecordedVideo } from '../types';

// ==========================================
// 1. FLIP CLOCK COMPONENT
// ==========================================

interface FlipDigitProps {
  digit: string;
  theme: FocusTheme;
}

const FlipDigit: React.FC<FlipDigitProps> = ({ digit, theme }) => {
  const [prevDigit, setPrevDigit] = useState(digit);
  const [isFlipping, setIsFlipping] = useState(false);

  useEffect(() => {
    if (digit !== prevDigit) {
      setIsFlipping(true);
      const timeout = setTimeout(() => {
        setPrevDigit(digit);
        setIsFlipping(false);
      }, 600); // Matches animation duration
      return () => clearTimeout(timeout);
    }
  }, [digit, prevDigit]);

  // Theme Styles
  const getThemeStyles = () => {
    switch (theme) {
      case 'bw': return 'bg-black text-white border-white';
      case 'pink-black': return 'bg-pink-500 text-black border-black';
      case 'white-blue': return 'bg-white text-blue-900 border-blue-900';
      case 'pink-yellow': return 'bg-pink-600 text-yellow-300 border-yellow-300';
      case 'default':
      default: return 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-200 dark:border-gray-700';
    }
  };

  const style = getThemeStyles();

  return (
    <div className={`relative w-20 h-32 md:w-32 md:h-48 rounded-lg perspective-1000 mx-1 ${style} border-2 overflow-hidden shadow-2xl`}>
      {/* Top Half (Static Background) */}
      <div className="absolute top-0 left-0 right-0 h-1/2 overflow-hidden flex items-end justify-center border-b border-black/10 z-0">
        <span className="text-6xl md:text-9xl font-bold translate-y-1/2">{digit}</span>
      </div>
      
      {/* Bottom Half (Static Background) */}
      <div className="absolute bottom-0 left-0 right-0 h-1/2 overflow-hidden flex items-start justify-center border-t border-black/10 z-0">
         <span className="text-6xl md:text-9xl font-bold -translate-y-1/2">{digit}</span>
      </div>

      {/* Flipper Top (Front) */}
      <motion.div
        initial={{ rotateX: 0 }}
        animate={{ rotateX: isFlipping ? -180 : 0 }}
        transition={{ duration: 0.6, ease: "easeInOut" }}
        className={`absolute top-0 left-0 right-0 h-1/2 overflow-hidden flex items-end justify-center border-b border-black/10 z-10 origin-bottom backface-hidden ${style}`}
        style={{ backfaceVisibility: 'hidden', transformStyle: 'preserve-3d' }}
      >
        <span className="text-6xl md:text-9xl font-bold translate-y-1/2">{prevDigit}</span>
      </motion.div>

      {/* Flipper Bottom (Back) */}
      <motion.div
         initial={{ rotateX: 180 }}
         animate={{ rotateX: isFlipping ? 0 : 180 }}
         transition={{ duration: 0.6, ease: "easeInOut" }}
         className={`absolute bottom-0 left-0 right-0 h-1/2 overflow-hidden flex items-start justify-center border-t border-black/10 z-10 origin-top backface-hidden ${style}`}
         style={{ backfaceVisibility: 'hidden', transformStyle: 'preserve-3d' }}
      >
         <span className="text-6xl md:text-9xl font-bold -translate-y-1/2">{digit}</span>
      </motion.div>
    </div>
  );
};

const FlipClock: React.FC<{ seconds: number; theme: FocusTheme; isFullScreen: boolean }> = ({ seconds, theme, isFullScreen }) => {
  const format = (num: number) => num.toString().padStart(2, '0');
  
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  return (
    <motion.div 
      layout
      className={`flex items-center justify-center gap-2 md:gap-4 ${isFullScreen ? 'scale-125 md:scale-150' : ''}`}
    >
      <div className="flex gap-1">
        <FlipDigit digit={format(hrs)[0]} theme={theme} />
        <FlipDigit digit={format(hrs)[1]} theme={theme} />
      </div>
      <div className="text-4xl md:text-8xl font-bold opacity-50 flex flex-col justify-center pb-4">:</div>
      <div className="flex gap-1">
        <FlipDigit digit={format(mins)[0]} theme={theme} />
        <FlipDigit digit={format(mins)[1]} theme={theme} />
      </div>
      <div className="text-4xl md:text-8xl font-bold opacity-50 flex flex-col justify-center pb-4">:</div>
      <div className="flex gap-1">
        <FlipDigit digit={format(secs)[0]} theme={theme} />
        <FlipDigit digit={format(secs)[1]} theme={theme} />
      </div>
    </motion.div>
  );
};

// ==========================================
// 2. NOISE PLAYER COMPONENT
// ==========================================

const NoisePlayer: React.FC<{ theme: FocusTheme }> = ({ theme }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [noiseType, setNoiseType] = useState<'white' | 'pink' | 'brown' | 'green'>('white');
  const [isOpen, setIsOpen] = useState(true);
  
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);

  useEffect(() => {
    return () => {
      stopNoise();
      audioCtxRef.current?.close();
    };
  }, []);

  useEffect(() => {
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = volume;
    }
  }, [volume]);

  useEffect(() => {
    if (isPlaying) {
      stopNoise();
      playNoise();
    }
  }, [noiseType]);

  const createNoiseBuffer = (ctx: AudioContext, type: string) => {
    const bufferSize = 2 * ctx.sampleRate;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      if (type === 'white') {
        data[i] = white;
      } else if (type === 'pink') {
        const b = [0,0,0,0,0,0,0]; // Simplified pink noise approx
        b[0] = 0.99886 * b[0] + white * 0.0555179;
        b[1] = 0.99332 * b[1] + white * 0.0750759;
        b[2] = 0.96900 * b[2] + white * 0.1538520;
        b[3] = 0.86650 * b[3] + white * 0.3104856;
        b[4] = 0.55000 * b[4] + white * 0.5329522;
        b[5] = -0.7616 * b[5] - white * 0.0168980;
        data[i] = (b[0] + b[1] + b[2] + b[3] + b[4] + b[5] + white * 0.5362) * 0.11;
      } else if (type === 'brown') {
        const lastOut = i > 0 ? data[i-1] : 0;
        data[i] = (lastOut + (0.02 * white)) / 1.02;
      } else {
         // Green Noise (Approximation - focuses on mid freqs)
         data[i] = white * 0.5; // Placeholder
      }
    }
    return buffer;
  };

  const playNoise = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    const ctx = audioCtxRef.current;
    const buffer = createNoiseBuffer(ctx, noiseType);
    
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    
    const gainNode = ctx.createGain();
    gainNode.gain.value = volume;
    
    source.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    source.start();
    
    sourceRef.current = source;
    gainNodeRef.current = gainNode;
    setIsPlaying(true);
  };

  const stopNoise = () => {
    if (sourceRef.current) {
      sourceRef.current.stop();
      sourceRef.current.disconnect();
    }
    setIsPlaying(false);
  };

  const togglePlay = () => isPlaying ? stopNoise() : playNoise();

  return (
    <div className="relative">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 50, opacity: 0 }}
            className="bg-black/70 backdrop-blur-md border border-white/10 p-4 rounded-full flex items-center gap-4 shadow-xl text-white"
          >
            <button 
              onClick={togglePlay}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${isPlaying ? 'bg-primary-500 text-white' : 'bg-white/20 text-white'}`}
            >
              {isPlaying ? '⏸' : '▶'}
            </button>
            
            <div className="flex gap-2">
              {['white', 'pink', 'brown', 'green'].map(t => (
                <button
                  key={t}
                  onClick={() => setNoiseType(t as any)}
                  className={`w-8 h-8 rounded-full text-xs font-bold uppercase transition-all ${noiseType === t ? 'bg-white text-black scale-110' : 'bg-black/20 text-white hover:bg-white/20'}`}
                  title={`${t} noise`}
                >
                  {t[0]}
                </button>
              ))}
            </div>

            <input 
              type="range" 
              min="0" 
              max="1" 
              step="0.01" 
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-24 h-1 bg-white/30 rounded-lg appearance-none cursor-pointer"
            />
          </motion.div>
        )}
      </AnimatePresence>
      
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="absolute -top-12 left-1/2 -translate-x-1/2 p-2 bg-white/10 rounded-full hover:bg-white/20 text-white transition-colors"
      >
        {isOpen ? '🔽' : '🎵'}
      </button>
    </div>
  );
};

// ==========================================
// 3. CAMERA RECORDER COMPONENT
// ==========================================

const CameraRecorder: React.FC<{ onSave: (blob: Blob) => void }> = ({ onSave }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [zoom, setZoom] = useState(1);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      setStream(s);
      if (videoRef.current) {
        videoRef.current.srcObject = s;
      }
    } catch (e) {
      console.error("Camera access denied or unavailable:", e);
      alert("Camera access is required for recording. Please grant camera permission and try again.");
    }
  };

  const stopCamera = () => {
    stream?.getTracks().forEach(t => t.stop());
    setStream(null);
  };

  const toggleRecording = () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
    } else {
      if (!stream) return;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        onSave(blob);
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    }
  };

  return (
    <motion.div 
      drag
      dragConstraints={{ left: 0, right: window.innerWidth - 300, top: 0, bottom: window.innerHeight - 300 }}
      className="absolute top-20 right-20 w-64 md:w-80 bg-black rounded-2xl overflow-hidden shadow-2xl border-4 border-white/20 z-40 group"
    >
      <div className="relative aspect-video overflow-hidden bg-gray-900">
        <video 
           ref={videoRef} 
           autoPlay 
           muted 
           playsInline 
           className="w-full h-full object-cover transition-transform duration-200"
           style={{ transform: `scale(${zoom})` }}
        />
        
        {/* Recording Indicator */}
        {isRecording && (
          <div className="absolute top-2 left-2 flex items-center gap-2 bg-black/50 px-2 py-1 rounded-full">
            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            <span className="text-[10px] text-white font-mono">REC</span>
          </div>
        )}

        {/* Controls Overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/80 to-transparent flex justify-between items-end opacity-0 group-hover:opacity-100 transition-opacity">
           <div className="flex flex-col gap-1 w-full mr-2">
             <label className="text-[10px] text-white/70">Zoom</label>
             <input 
               type="range" 
               min="1" 
               max="3" 
               step="0.1" 
               value={zoom} 
               onChange={(e) => setZoom(parseFloat(e.target.value))}
               className="w-24 h-1 bg-white/30 rounded-lg appearance-none cursor-pointer"
             />
           </div>
           
           <button 
             onClick={toggleRecording}
             className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${isRecording ? 'border-red-500 bg-red-500/20' : 'border-white bg-white/20'}`}
           >
             <div className={`transition-all duration-300 ${isRecording ? 'w-4 h-4 bg-red-500 rounded-sm' : 'w-4 h-4 bg-white rounded-full'}`} />
           </button>
        </div>
      </div>
    </motion.div>
  );
};

// ==========================================
// 4. MAIN FOCUS MODE COMPONENT
// ==========================================

interface FocusModeProps {
  onBack: () => void;
}

export const FocusMode: React.FC<FocusModeProps> = ({ onBack }) => {
  const [theme, setTheme] = useState<FocusTheme>('default');
  const [timeLeft, setTimeLeft] = useState(25 * 60); // 25 minutes default
  const [isActive, setIsActive] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [recordings, setRecordings] = useState<RecordedVideo[]>([]);
  
  // Timer Logic
  useEffect(() => {
    let interval: any = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      setIsActive(false);
      // Play alarm sound if needed
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft]);

  // Styles based on theme
  const getContainerStyle = () => {
    switch (theme) {
      case 'bw': return 'bg-white';
      case 'pink-black': return 'bg-black';
      case 'white-blue': return 'bg-blue-900';
      case 'pink-yellow': return 'bg-pink-400';
      case 'default':
      default: return 'bg-gray-900';
    }
  };

  const handleSaveVideo = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const newVideo: RecordedVideo = {
      id: Date.now().toString(),
      blob: blob,
      url,
      timestamp: Date.now(),
      duration: 0, // Would need metadata parsing
      themeUsed: theme,
    };
    setRecordings(prev => [newVideo, ...prev]);
  };
  
  const handleDeleteVideo = (id: string) => {
     if(confirm("Delete this recording?")) {
        setRecordings(prev => prev.filter(v => v.id !== id));
     }
  };

  const handleDownloadVideo = (video: RecordedVideo, speedMultiplier: number = 1) => {
    const a = document.createElement('a');
    a.href = video.url;
    // Note: Actual speed encoding is client-heavy. We simulate "2x" by naming convention
    // or rely on player speed.
    a.download = `focus_session_${speedMultiplier}x_${video.id}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className={`relative w-full h-full overflow-hidden transition-colors duration-500 ${getContainerStyle()}`}>
      
      {/* Top Controls */}
      <div className="absolute top-0 left-0 right-0 p-6 flex justify-between z-30 pointer-events-none">
        <Button onClick={onBack} variant="ghost" className="pointer-events-auto bg-white/10 hover:bg-white/20 text-white backdrop-blur-md">
          ← Back
        </Button>

        {/* Hover Area for Settings Trigger */}
        <div 
          className="pointer-events-auto"
          onMouseEnter={() => setShowSettings(true)}
        >
           <Button onClick={() => setShowSettings(true)} variant="ghost" className="bg-white/10 hover:bg-white/20 text-white backdrop-blur-md">
             ⚙️ Settings
           </Button>
        </div>
      </div>

      {/* Main Timer Area */}
      <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
        <FlipClock seconds={timeLeft} theme={theme} isFullScreen={!showSettings} />
        
        <div className="mt-12 flex gap-4">
          <Button 
            onClick={() => setIsActive(!isActive)}
            className={`px-8 py-4 text-xl font-bold shadow-2xl transition-transform active:scale-95 ${isActive ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'} text-white border-none`}
          >
            {isActive ? 'STOP' : 'START FOCUS'}
          </Button>
          
          <Button 
            onClick={() => setTimeLeft(25 * 60)}
            variant="ghost" 
            className="px-6 bg-white/10 hover:bg-white/20 text-white backdrop-blur-md"
          >
            RESET
          </Button>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="absolute bottom-10 left-0 right-0 flex justify-center z-30 pointer-events-none">
         <div className="pointer-events-auto">
           <NoisePlayer theme={theme} />
         </div>
      </div>

      {/* Camera Recorder Overlay */}
      <AnimatePresence>
        {showCamera && (
          <CameraRecorder onSave={handleSaveVideo} />
        )}
      </AnimatePresence>

      {/* Settings Side Panel */}
      <AnimatePresence>
        {showSettings && (
          <>
            <motion.div 
               initial={{ opacity: 0 }} 
               animate={{ opacity: 0.5 }} 
               exit={{ opacity: 0 }}
               onClick={() => setShowSettings(false)}
               className="absolute inset-0 bg-black z-40"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              drag="x"
              dragConstraints={{ left: 0 }}
              dragElastic={0.1}
              onDragEnd={(e, { offset, velocity }) => {
                if (offset.x > 100 || velocity.x > 500) setShowSettings(false);
              }}
              className="absolute top-0 right-0 h-full w-full max-w-md bg-white dark:bg-gray-900 shadow-2xl z-50 overflow-y-auto"
            >
               <div className="p-6">
                 <div className="flex justify-between items-center mb-8">
                   <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Focus Settings</h2>
                   <button onClick={() => setShowSettings(false)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 dark:text-white">✕</button>
                 </div>

                 {/* Timer Duration */}
                 <section className="mb-8">
                    <h3 className="text-sm font-bold uppercase text-gray-500 dark:text-gray-400 mb-4">Timer Duration (min)</h3>
                    <input 
                      type="range" 
                      min="5" 
                      max="120" 
                      step="5" 
                      value={Math.floor(timeLeft / 60)}
                      onChange={(e) => {
                         const val = parseInt(e.target.value);
                         setTimeLeft(val * 60);
                         setIsActive(false);
                      }}
                      className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer"
                    />
                    <div className="text-right mt-2 font-mono text-gray-900 dark:text-white">{Math.floor(timeLeft / 60)} mins</div>
                 </section>

                 {/* Themes */}
                 <section className="mb-8">
                   <h3 className="text-sm font-bold uppercase text-gray-500 dark:text-gray-400 mb-4">Color Theme</h3>
                   <div className="grid grid-cols-2 gap-3">
                     {[
                       { id: 'default', label: 'Dark Mode', colors: 'bg-gray-900 border-gray-700' },
                       { id: 'bw', label: 'B & W', colors: 'bg-white border-black' },
                       { id: 'pink-black', label: 'Pink & Black', colors: 'bg-black border-pink-500' },
                       { id: 'white-blue', label: 'White & Blue', colors: 'bg-blue-900 border-white' },
                       { id: 'pink-yellow', label: 'Pink & Yellow', colors: 'bg-pink-400 border-yellow-300' },
                     ].map(t => (
                       <button
                         key={t.id}
                         onClick={() => setTheme(t.id as FocusTheme)}
                         className={`p-3 rounded-lg border-2 flex items-center gap-2 transition-all ${theme === t.id ? 'ring-2 ring-primary-500 scale-105' : 'hover:bg-gray-50 dark:hover:bg-gray-800'}`}
                       >
                         <div className={`w-6 h-6 rounded-full border ${t.colors}`}></div>
                         <span className="text-sm font-medium text-gray-900 dark:text-gray-200">{t.label}</span>
                       </button>
                     ))}
                   </div>
                 </section>

                 {/* Camera Toggle */}
                 <section className="mb-8">
                   <div className="flex justify-between items-center bg-gray-50 dark:bg-gray-800 p-4 rounded-xl">
                      <div>
                        <h3 className="font-bold text-gray-900 dark:text-white">Time-lapse Camera</h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Record your session</p>
                      </div>
                      <button 
                        onClick={() => setShowCamera(!showCamera)}
                        className={`w-12 h-6 rounded-full p-1 transition-colors ${showCamera ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`}
                      >
                         <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${showCamera ? 'translate-x-6' : ''}`} />
                      </button>
                   </div>
                 </section>

                 {/* Recordings */}
                 <section>
                   <h3 className="text-sm font-bold uppercase text-gray-500 dark:text-gray-400 mb-4">Saved Sessions</h3>
                   {recordings.length === 0 ? (
                     <p className="text-sm text-gray-400 italic">No recordings yet.</p>
                   ) : (
                     <div className="space-y-3">
                       {recordings.map(vid => (
                         <div key={vid.id} className="bg-gray-50 dark:bg-gray-800 p-3 rounded-lg flex flex-col gap-2">
                            <div className="flex justify-between items-start">
                               <div className="text-xs text-gray-500 dark:text-gray-400">
                                 {new Date(vid.timestamp).toLocaleString()}
                               </div>
                               <button onClick={() => handleDeleteVideo(vid.id)} className="text-red-500 hover:text-red-700">✕</button>
                            </div>
                            <video src={vid.url} controls className="w-full rounded bg-black" />
                            <div className="flex gap-2 justify-end mt-1">
                               <div className="relative group">
                                 <button className="text-xs bg-white dark:bg-gray-700 px-2 py-1 rounded border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white">Download ▾</button>
                                 <div className="absolute right-0 bottom-full mb-1 hidden group-hover:block bg-white dark:bg-gray-700 shadow-xl rounded border border-gray-200 dark:border-gray-600 min-w-[100px] z-50">
                                    <button onClick={() => handleDownloadVideo(vid, 1)} className="block w-full text-left px-3 py-1 text-xs hover:bg-gray-100 dark:hover:bg-gray-600 text-gray-900 dark:text-white">1x Speed</button>
                                    <button onClick={() => handleDownloadVideo(vid, 2)} className="block w-full text-left px-3 py-1 text-xs hover:bg-gray-100 dark:hover:bg-gray-600 text-gray-900 dark:text-white font-bold">2x Speed (Default)</button>
                                    <button onClick={() => handleDownloadVideo(vid, 3)} className="block w-full text-left px-3 py-1 text-xs hover:bg-gray-100 dark:hover:bg-gray-600 text-gray-900 dark:text-white">3x Speed</button>
                                    <button onClick={() => handleDownloadVideo(vid, 5)} className="block w-full text-left px-3 py-1 text-xs hover:bg-gray-100 dark:hover:bg-gray-600 text-gray-900 dark:text-white">5x Speed</button>
                                 </div>
                               </div>
                            </div>
                         </div>
                       ))}
                     </div>
                   )}
                 </section>

               </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};