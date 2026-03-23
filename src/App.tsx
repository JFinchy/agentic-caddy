import React, { useState, useEffect, useCallback } from 'react';
import { Mic, MicOff, Activity, MapPin, Cloud, Ruler, Image as ImageIcon, BookOpen, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useLiveAPI } from './useLiveAPI';
import { golfTools, mockClubDistances, mockSimulatorRoutines } from './tools';
import { generateHoleImage } from './imageGenerator';

const SYSTEM_INSTRUCTION = `You are an elite golf coach and caddy agent. 
Your personality is professional, encouraging, and highly knowledgeable about golf methodology, course management, and swing mechanics.
You have access to tools to help the user:
- getLocation: Get their current GPS coordinates.
- getWeather: Get the weather for a location.
- getNearbyGolfCourses: Find courses near them.
- getClubDistances: Access their personalized club distances.
- generateHoleImage: Show them a visual representation of a hole they describe.
- getSimulatorRoutines: Provide training routines for their home simulator.

Always be concise, conversational, and practical. When they ask for advice, use a systematic approach. If they ask about a shot, consider their club distances and the weather.`;

export default function App() {
  const [hasKey, setHasKey] = useState(true);
  const [isCheckingKey, setIsCheckingKey] = useState(true);

  useEffect(() => {
    const checkKey = async () => {
      try {
        if (window.aistudio && window.aistudio.hasSelectedApiKey) {
          const has = await window.aistudio.hasSelectedApiKey();
          setHasKey(has);
        }
      } catch (e) {
        console.error("Error checking API key:", e);
      } finally {
        setIsCheckingKey(false);
      }
    };
    checkKey();
  }, []);

  const handleSelectKey = async () => {
    try {
      if (window.aistudio && window.aistudio.openSelectKey) {
        await window.aistudio.openSelectKey();
        // Assume success after triggering openSelectKey to mitigate race conditions
        setHasKey(true);
      }
    } catch (e) {
      console.error("Error selecting API key:", e);
    }
  };

  if (isCheckingKey) {
    return <div className="min-h-screen bg-[#050505] flex items-center justify-center text-white"><Loader2 className="w-8 h-8 animate-spin text-emerald-400" /></div>;
  }

  if (!hasKey) {
    return (
      <div className="min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center p-4 font-sans">
        <div className="glass-panel rounded-3xl p-8 max-w-md w-full text-center flex flex-col items-center gap-6">
          <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 mb-2">
            <ImageIcon size={32} />
          </div>
          <h1 className="text-2xl font-light tracking-tight">API Key Required</h1>
          <p className="text-sm text-zinc-400">
            To use the advanced image generation features for course visualization, you need to provide your own Gemini API key from a paid Google Cloud project.
          </p>
          <p className="text-xs text-zinc-500">
            For billing details, visit <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="text-emerald-400 hover:underline">ai.google.dev/gemini-api/docs/billing</a>.
          </p>
          <button
            onClick={handleSelectKey}
            className="mt-4 w-full py-3 px-4 bg-emerald-500 hover:bg-emerald-400 text-black font-medium rounded-xl transition-colors"
          >
            Select API Key
          </button>
        </div>
      </div>
    );
  }

  return <MainApp />;
}

function MainApp() {
  const { isConnected, isConnecting, error, connect, disconnect, activeToolCall, sendToolResponse } = useLiveAPI();
  const [logs, setLogs] = useState<{ type: string, message: string }[]>([]);
  const [holeImageUrl, setHoleImageUrl] = useState<string | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);

  const addLog = useCallback((type: string, message: string) => {
    setLogs(prev => [...prev, { type, message }]);
  }, []);

  useEffect(() => {
    if (!activeToolCall) return;

    const handleToolCall = async () => {
      const { name, args, id } = activeToolCall;
      addLog('tool', `Calling ${name}...`);

      try {
        let result: any;

        switch (name) {
          case 'getLocation':
            result = await new Promise((resolve, reject) => {
              if (!navigator.geolocation) {
                resolve({ error: "Geolocation is not supported by this browser." });
              } else {
                navigator.geolocation.getCurrentPosition(
                  (position) => resolve({ lat: position.coords.latitude, lng: position.coords.longitude }),
                  (err) => resolve({ error: err.message })
                );
              }
            });
            break;

          case 'getWeather':
            try {
              const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${args.lat}&longitude=${args.lng}&current_weather=true`);
              const data = await res.json();
              result = data.current_weather;
            } catch (e) {
              result = { error: "Failed to fetch weather." };
            }
            break;

          case 'getNearbyGolfCourses':
            result = [
              { name: "Woodcreek Golf Club", city: "Roseville", type: "Public" },
              { name: "Diamond Oaks Golf Course", city: "Roseville", type: "Public" },
              { name: "Morgan Creek Golf Club", city: "Roseville", type: "Semi-Private" },
              { name: "Timber Creek Golf Course", city: "Roseville", type: "Public" },
              { name: "Whitney Oaks Golf Club", city: "Rocklin", type: "Public" },
              { name: "Turkey Creek Golf Club", city: "Lincoln", type: "Public" },
              { name: "Lincoln Hills Golf Club", city: "Lincoln", type: "Public" },
              { name: "Granite Bay Golf Club", city: "Granite Bay", type: "Private" },
              { name: "Sierra View Country Club", city: "Roseville", type: "Private" }
            ];
            break;

          case 'getClubDistances':
            result = mockClubDistances;
            break;

          case 'getSimulatorRoutines':
            const focus = args.focusArea?.toLowerCase() || 'driving';
            result = mockSimulatorRoutines[focus as keyof typeof mockSimulatorRoutines] || mockSimulatorRoutines['driving'];
            break;

          case 'generateHoleImage':
            setIsGeneratingImage(true);
            const imageUrl = await generateHoleImage(args.description);
            if (imageUrl) {
              setHoleImageUrl(imageUrl);
              result = { success: true, message: "Image generated and displayed to the user." };
            } else {
              result = { success: false, message: "Failed to generate image." };
            }
            setIsGeneratingImage(false);
            break;

          default:
            result = { error: "Unknown tool" };
        }

        addLog('success', `Completed ${name}`);
        sendToolResponse([{
          id,
          name,
          response: result
        }]);

      } catch (err: any) {
        addLog('error', `Error in ${name}: ${err.message}`);
        sendToolResponse([{
          id,
          name,
          response: { error: err.message }
        }]);
      }
    };

    handleToolCall();
  }, [activeToolCall, sendToolResponse, addLog]);

  const toggleConnection = () => {
    if (isConnected) {
      disconnect();
      addLog('info', 'Disconnected from Caddy');
    } else {
      connect(SYSTEM_INSTRUCTION, golfTools);
      addLog('info', 'Connecting to Caddy...');
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col md:flex-row p-4 md:p-8 gap-8 font-sans">
      
      {/* Left Column: Controls & Status */}
      <div className="w-full md:w-1/3 flex flex-col gap-6">
        <div className="glass-panel rounded-3xl p-8 flex flex-col items-center justify-center min-h-[400px] relative overflow-hidden">
          <div className="absolute top-4 left-4 flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-600'}`} />
            <span className="text-xs font-mono uppercase tracking-widest text-zinc-400">
              {isConnected ? 'Live' : 'Standby'}
            </span>
          </div>

          <motion.button
            onClick={toggleConnection}
            disabled={isConnecting}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className={`w-32 h-32 rounded-full flex items-center justify-center transition-all duration-500 ${
              isConnected 
                ? 'bg-emerald-500/20 text-emerald-400 orb-glow-active border border-emerald-500/30' 
                : 'bg-zinc-900 text-zinc-400 orb-glow border border-zinc-800 hover:border-zinc-700'
            }`}
          >
            {isConnecting ? (
              <Loader2 className="w-10 h-10 animate-spin" />
            ) : isConnected ? (
              <Activity className="w-12 h-12" />
            ) : (
              <Mic className="w-12 h-12" />
            )}
          </motion.button>

          <div className="mt-8 text-center">
            <h1 className="text-2xl font-light tracking-tight mb-2">Pro Caddy AI</h1>
            <p className="text-sm text-zinc-500 font-mono">
              {isConnected ? 'Listening...' : 'Tap to connect'}
            </p>
          </div>
          
          {error && (
            <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-xs font-mono text-center">
              {error}
            </div>
          )}
        </div>

        {/* Capabilities Bento */}
        <div className="grid grid-cols-2 gap-4">
          <CapabilityCard icon={<MapPin size={18} />} title="GPS & Courses" />
          <CapabilityCard icon={<Cloud size={18} />} title="Live Weather" />
          <CapabilityCard icon={<Ruler size={18} />} title="Club Distances" />
          <CapabilityCard icon={<BookOpen size={18} />} title="Sim Routines" />
        </div>
      </div>

      {/* Right Column: Visuals & Logs */}
      <div className="w-full md:w-2/3 flex flex-col gap-6">
        
        {/* Image Display Area */}
        <div className="glass-panel rounded-3xl p-6 flex-1 flex flex-col relative overflow-hidden min-h-[300px]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-mono uppercase tracking-widest text-zinc-400 flex items-center gap-2">
              <ImageIcon size={16} /> Course Vision
            </h2>
          </div>
          
          <div className="flex-1 bg-black/40 rounded-2xl border border-white/5 flex items-center justify-center overflow-hidden relative">
            <AnimatePresence mode="wait">
              {isGeneratingImage ? (
                <motion.div 
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center gap-4 text-emerald-400"
                >
                  <Loader2 className="w-8 h-8 animate-spin" />
                  <span className="font-mono text-xs uppercase tracking-widest">Rendering Hole...</span>
                </motion.div>
              ) : holeImageUrl ? (
                <motion.img 
                  key="image"
                  initial={{ opacity: 0, scale: 1.05 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  src={holeImageUrl} 
                  alt="Generated Golf Hole" 
                  className="w-full h-full object-cover"
                />
              ) : (
                <motion.div 
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-zinc-600 font-mono text-xs uppercase tracking-widest flex flex-col items-center gap-2"
                >
                  <ImageIcon size={24} className="opacity-50" />
                  <span>No visual data</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Activity Log */}
        <div className="glass-panel rounded-3xl p-6 h-64 flex flex-col">
          <h2 className="text-sm font-mono uppercase tracking-widest text-zinc-400 mb-4">Activity Log</h2>
          <div 
            className="flex-1 overflow-y-auto font-mono text-xs space-y-2 pr-2 custom-scrollbar"
            ref={(el) => {
              if (el) el.scrollTop = el.scrollHeight;
            }}
          >
            {logs.length === 0 ? (
              <div className="text-zinc-600 italic">System initialized. Waiting for connection...</div>
            ) : (
              logs.map((log, i) => (
                <div key={i} className={`flex gap-3 ${
                  log.type === 'error' ? 'text-red-400' : 
                  log.type === 'tool' ? 'text-emerald-400' : 
                  'text-zinc-400'
                }`}>
                  <span className="opacity-50">[{new Date().toLocaleTimeString([], {hour12: false, hour: '2-digit', minute:'2-digit', second:'2-digit'})}]</span>
                  <span>{log.message}</span>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

function CapabilityCard({ icon, title }: { icon: React.ReactNode, title: string }) {
  return (
    <div className="glass-panel rounded-2xl p-4 flex flex-col gap-3 items-start hover:bg-white/5 transition-colors">
      <div className="text-emerald-400 bg-emerald-400/10 p-2 rounded-lg">
        {icon}
      </div>
      <span className="text-xs font-medium text-zinc-300">{title}</span>
    </div>
  );
}

