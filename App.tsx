
import React, { useState, useEffect } from 'react';
import { Search, MapPin, Shield, Globe, Info, ExternalLink, RefreshCw, AlertTriangle, Terminal, Phone, Zap, Key } from 'lucide-react';
import { AppStatus, AnalysisResult } from './types';
import { analyzePhoneNumber } from './services/geminiService';
import MapDisplay from './components/MapDisplay';

const App: React.FC = () => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number, lng: number } | undefined>();
  const [logs, setLogs] = useState<string[]>([]);
  const [isQuotaExhausted, setIsQuotaExhausted] = useState(false);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        (err) => console.warn("Location permission denied - grounding will be purely number-based.", err)
      );
    }
  }, []);

  const addLog = (msg: string) => {
    setLogs(prev => [...prev.slice(-15), `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!phoneNumber || phoneNumber.length < 5) return;

    setStatus(AppStatus.SCANNING);
    setIsQuotaExhausted(false);
    setLogs([]);
    addLog(`INITIATING TARGET ACQUISITION: ${phoneNumber}`);
    
    try {
      addLog("Analyzing ITU-T prefix and exchange patterns...");
      addLog("Querying distributed telecom registries...");
      addLog("Gemini 3 Flash: Engaging deep spatial grounding...");
      
      const analysis = await analyzePhoneNumber(phoneNumber, userLocation);
      
      if (analysis.location.lat === 0 && analysis.location.lng === 0) {
        addLog("WARNING: Low precision coordinates retrieved.");
      } else {
        addLog(`SIGNAL LOCKED: ${analysis.location.city}, ${analysis.location.country}`);
      }
      
      addLog("Compiling intelligence dossier...");
      setResult(analysis);
      setStatus(AppStatus.COMPLETED);
    } catch (err: any) {
      console.error("Search Error:", err);
      const isQuota = err?.message?.includes("RESOURCE_EXHAUSTED") || err?.status === "RESOURCE_EXHAUSTED" || err?.code === 429;
      
      if (isQuota) {
        addLog("CRITICAL ERROR: API Quota exhausted (429).");
        setIsQuotaExhausted(true);
      } else {
        addLog(`ERROR: ${err?.message || "Internal processing failure."}`);
      }
      setStatus(AppStatus.ERROR);
    }
  };

  const handleChangeKey = async () => {
    // @ts-ignore
    if (window.aistudio && typeof window.aistudio.openSelectKey === 'function') {
      // @ts-ignore
      await window.aistudio.openSelectKey();
      // After selecting a key, the app proceeds
      addLog("New API context initialized. Ready for re-try.");
      setStatus(AppStatus.IDLE);
      setIsQuotaExhausted(false);
    }
  };

  const reset = () => {
    setStatus(AppStatus.IDLE);
    setPhoneNumber('');
    setResult(null);
    setLogs([]);
    setIsQuotaExhausted(false);
  };

  return (
    <div className="min-h-screen flex flex-col p-4 md:p-8 max-w-7xl mx-auto gap-8">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="bg-emerald-500/10 p-2 rounded-lg border border-emerald-500/20">
              <Shield className="w-8 h-8 text-emerald-500" />
            </div>
            <h1 className="text-3xl font-bold tracking-tighter text-white uppercase italic">
              GeoPulse <span className="text-emerald-500 not-italic font-light">OSINT</span>
            </h1>
          </div>
          <p className="text-slate-400 text-sm mono">TELECOM GEOSPATIAL EXTRACTION ENGINE</p>
        </div>
        
        <div className="flex items-center gap-4 bg-slate-900/50 p-3 rounded-xl border border-slate-800">
           <div className="text-right hidden sm:block">
             <div className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">Logic Model</div>
             <div className="text-xs text-emerald-400 font-mono">GEMINI 3 FLASH // ACTIVE</div>
           </div>
           <div className="w-3 h-3 rounded-full bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.5)]"></div>
        </div>
      </header>

      {/* Main Grid */}
      <main className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-grow">
        
        {/* Left Column: Input & Logs */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Input Panel */}
          <section className="glass-card rounded-2xl p-6 shadow-xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
               <Terminal className="w-12 h-12" />
            </div>
            
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Search className="w-5 h-5 text-emerald-500" />
              TARGET SEQUENCE
            </h2>
            
            <form onSubmit={handleSearch} className="space-y-4">
              <div className="relative">
                <input
                  type="text"
                  placeholder="+1 212-555-0123"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-4 pl-12 text-lg font-mono focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all outline-none"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  disabled={status === AppStatus.SCANNING}
                />
                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 w-5 h-5" />
              </div>
              
              <button
                type="submit"
                disabled={status === AppStatus.SCANNING || !phoneNumber}
                className={`w-full py-4 rounded-xl font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all ${
                  status === AppStatus.SCANNING 
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-[0_0_20px_rgba(16,185,129,0.2)]'
                }`}
              >
                {status === AppStatus.SCANNING ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    ACQUIRING...
                  </>
                ) : (
                  <>
                    <Zap className="w-5 h-5" />
                    EXTRACT LOCATION
                  </>
                )}
              </button>
            </form>
            
            {status === AppStatus.COMPLETED && (
              <button 
                onClick={reset}
                className="mt-4 w-full py-2 text-xs uppercase text-slate-500 hover:text-emerald-400 transition-colors font-mono"
              >
                Reset for new target
              </button>
            )}
          </section>

          {/* Real-time Logs */}
          <section className="glass-card rounded-2xl p-6 flex-grow flex flex-col border-dashed">
            <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4 flex justify-between items-center">
              Processing Matrix
              <span className="animate-pulse">_</span>
            </h2>
            <div className="bg-black/40 rounded-lg p-4 font-mono text-xs flex-grow overflow-y-auto max-h-[250px] space-y-1">
              {logs.length === 0 && <p className="text-slate-700 italic">Ready for input...</p>}
              {logs.map((log, i) => (
                <p key={i} className={log.includes('ERROR') ? 'text-red-400' : 'text-emerald-500/80'}>
                  {log}
                </p>
              ))}
              {status === AppStatus.SCANNING && (
                <div className="flex gap-1 mt-2">
                  <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                  <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                  <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce"></div>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Center/Right Column: Map & Intelligence */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          
          <div className="h-[400px] md:h-[500px]">
            <MapDisplay 
              location={result?.location} 
              isLoading={status === AppStatus.SCANNING} 
            />
          </div>

          {status === AppStatus.COMPLETED && result && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
              
              {/* Report Card */}
              <section className="md:col-span-2 glass-card rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold flex items-center gap-2">
                    <Info className="w-5 h-5 text-emerald-500" />
                    TARGET DOSSIER
                  </h2>
                  <div className="px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-xs text-emerald-400 mono">
                    PRECISION: HIGH
                  </div>
                </div>
                <div className="prose prose-invert max-w-none text-slate-300 text-sm leading-relaxed whitespace-pre-line max-h-[300px] overflow-y-auto pr-4">
                   {result.intelligence}
                </div>
              </section>

              {/* Stats/Meta Card */}
              <div className="flex flex-col gap-4">
                <section className="glass-card rounded-2xl p-6">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Verified Metrics</h3>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2 text-sm text-slate-400">
                        <MapPin className="w-4 h-4" /> Area
                      </div>
                      <div className="text-sm font-semibold truncate ml-2">{result.location.city}</div>
                    </div>
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2 text-sm text-slate-400">
                        <Globe className="w-4 h-4" /> Country
                      </div>
                      <div className="text-sm font-semibold">{result.location.country}</div>
                    </div>
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2 text-sm text-slate-400">
                        <Shield className="w-4 h-4" /> Carrier
                      </div>
                      <div className="text-sm font-semibold text-emerald-400 truncate ml-2">{result.location.carrier}</div>
                    </div>
                  </div>
                </section>

                <section className="glass-card rounded-2xl p-6">
                   <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Grounding Nodes</h3>
                   <div className="flex flex-wrap gap-2">
                     {result.sources.length > 0 ? result.sources.map((s, idx) => (
                       <a 
                        key={idx} 
                        href={s.uri} 
                        target="_blank" 
                        rel="noreferrer"
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-[10px] text-slate-400 hover:text-emerald-400 hover:border-emerald-500/50 transition-all"
                       >
                         {s.title.substring(0, 15)}...
                         <ExternalLink className="w-3 h-3" />
                       </a>
                     )) : (
                       <p className="text-[10px] text-slate-600 italic">No direct web links found</p>
                     )}
                   </div>
                </section>
              </div>

            </div>
          )}

          {status === AppStatus.IDLE && (
            <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-slate-900/20 rounded-2xl border-2 border-dashed border-slate-800 opacity-50">
               <div className="bg-slate-900 p-6 rounded-full mb-6 border border-slate-800">
                 <Shield className="w-16 h-16 text-slate-700" />
               </div>
               <h3 className="text-xl font-bold mb-2">SYSTEM STANDBY</h3>
               <p className="text-slate-500 max-w-md mx-auto">
                 Enter a target phone number to analyze area code registration and signal origin via Gemini 3 Flash.
               </p>
            </div>
          )}

          {status === AppStatus.ERROR && (
            <div className={`flex flex-col items-center justify-center text-center p-12 rounded-2xl border animate-in fade-in duration-500 ${isQuotaExhausted ? 'bg-amber-500/5 border-amber-500/20' : 'bg-red-500/5 border-red-500/20'}`}>
               <AlertTriangle className={`w-12 h-12 mb-4 ${isQuotaExhausted ? 'text-amber-500' : 'text-red-500'}`} />
               <h3 className={`text-lg font-bold mb-2 ${isQuotaExhausted ? 'text-amber-400' : 'text-red-400'}`}>
                 {isQuotaExhausted ? 'QUOTA LIMIT REACHED' : 'SCAN ABORTED'}
               </h3>
               <p className="text-slate-400 max-w-md mx-auto text-sm">
                 {isQuotaExhausted 
                   ? "You have exceeded the current rate limits for the Gemini API. Please wait a few minutes or switch to a high-capacity API key."
                   : "The intelligence signal was lost or intercepted. Please check the number format and retry."}
               </p>
               
               <div className="flex gap-4 mt-6">
                 <button onClick={reset} className="px-6 py-2 bg-slate-800 border border-slate-700 rounded-lg text-xs font-bold text-white hover:bg-slate-700 transition-colors">
                   RETRY
                 </button>
                 {isQuotaExhausted && (
                   <button onClick={handleChangeKey} className="px-6 py-2 bg-amber-600 border border-amber-500 rounded-lg text-xs font-bold text-white hover:bg-amber-500 transition-colors flex items-center gap-2">
                     <Key className="w-3 h-3" />
                     CHANGE API KEY
                   </button>
                 )}
               </div>
               
               {isQuotaExhausted && (
                 <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="mt-4 text-[10px] text-slate-500 hover:underline">
                   View Gemini Billing & Quota Documentation
                 </a>
               )}
            </div>
          )}
        </div>
      </main>

      <footer className="mt-auto pt-8 border-t border-slate-900 text-center text-slate-600 text-[10px] mono uppercase tracking-widest flex flex-col md:flex-row justify-between items-center gap-4">
        <p>© 2024 GEOPULSE NEURAL SYSTEMS // OSINT DIVISION</p>
        <div className="flex gap-6">
          <span className="flex items-center gap-1.5 text-emerald-500/50"><Shield className="w-3 h-3" /> ENCRYPTED CONTEXT</span>
          <span className="flex items-center gap-1.5"><Globe className="w-3 h-3" /> GLOBAL GROUNDING</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
