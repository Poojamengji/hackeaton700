import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Activity, 
  CheckCircle2, 
  AlertCircle, 
  Terminal, 
  Search, 
  Gavel,
  ChevronRight,
  RefreshCw,
  Play
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface EnvState {
  taskId: string;
  history: string[];
  done: boolean;
  reward: number;
  steps: number;
}

interface Observation {
  document_text: string;
  task_description: string;
  history: string[];
}

export default function App() {
  const [state, setState] = useState<EnvState | null>(null);
  const [observation, setObservation] = useState<Observation | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedTask, setSelectedTask] = useState('easy-claim-id');

  const fetchState = async () => {
    try {
      const res = await fetch('/api/state');
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`HTTP error! status: ${res.status}, body: ${text.slice(0, 100)}`);
      }
      const data = await res.json();
      setState(data);
    } catch (err) {
      console.error('Failed to fetch state', err);
    }
  };

  const handleReset = async (taskId: string) => {
    setLoading(true);
    try {
      const res = await fetch('/api/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task_id: taskId })
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`HTTP error! status: ${res.status}, body: ${text.slice(0, 100)}`);
      }
      const data = await res.json();
      setObservation(data.observation);
      await fetchState();
    } catch (err) {
      console.error('Reset failed', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchState();
    handleReset(selectedTask);
  }, []);

  const tasks = [
    { id: 'easy-claim-id', name: 'Easy: Claim ID', icon: Search },
    { id: 'medium-limitation-extraction', name: 'Medium: Limitations', icon: FileText },
    { id: 'hard-infringement-analysis', name: 'Hard: Infringement', icon: Gavel },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-slate-200 font-sans selection:bg-blue-500/30">
      {/* Header */}
      <header className="border-b border-white/5 bg-black/40 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-600/20">
              <Gavel className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-lg font-semibold tracking-tight">
              Patent Claim <span className="text-blue-500">Scope Analyzer</span>
            </h1>
            <div className="ml-4 px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[10px] uppercase tracking-widest text-slate-400 font-mono">
              OpenEnv v1.0
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
              <Activity className="w-4 h-4 text-emerald-500" />
              <span className="text-xs font-medium">Environment Active</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-12 gap-8">
        {/* Sidebar: Tasks & Controls */}
        <aside className="col-span-3 space-y-6">
          <section>
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4 px-1">
              Select Task
            </h2>
            <div className="space-y-1">
              {tasks.map((task) => (
                <button
                  key={task.id}
                  onClick={() => {
                    setSelectedTask(task.id);
                    handleReset(task.id);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                    selectedTask === task.id 
                      ? 'bg-blue-600/10 border border-blue-500/50 text-blue-400' 
                      : 'hover:bg-white/5 border border-transparent text-slate-400'
                  }`}
                >
                  <task.icon className={`w-4 h-4 ${selectedTask === task.id ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300'}`} />
                  <span className="text-sm font-medium">{task.name}</span>
                  {selectedTask === task.id && (
                    <motion.div layoutId="active" className="ml-auto">
                      <ChevronRight className="w-4 h-4" />
                    </motion.div>
                  )}
                </button>
              ))}
            </div>
          </section>

          <section className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-slate-300">Session Stats</h3>
              <Activity className="w-4 h-4 text-blue-500" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-[10px] text-slate-500 uppercase tracking-wider">Steps</p>
                <p className="text-xl font-mono font-bold text-white">{state?.steps || 0}</p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] text-slate-500 uppercase tracking-wider">Reward</p>
                <p className="text-xl font-mono font-bold text-emerald-400">{(state?.reward || 0).toFixed(2)}</p>
              </div>
            </div>
            <button 
              onClick={() => handleReset(selectedTask)}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 transition-colors text-xs font-medium"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Reset Environment
            </button>
          </section>
        </aside>

        {/* Main Content: Document & Observation */}
        <section className="col-span-6 space-y-6">
          <div className="rounded-2xl bg-[#0f0f12] border border-white/10 overflow-hidden flex flex-col min-h-[600px]">
            <div className="px-6 py-4 border-b border-white/5 bg-white/5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-400" />
                <h3 className="text-sm font-medium">Patent Document</h3>
              </div>
              {state?.done && (
                <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold uppercase tracking-wider">
                  <CheckCircle2 className="w-3 h-3" />
                  Task Complete
                </div>
              )}
            </div>
            
            <div className="p-8 flex-1 space-y-6">
              <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/10">
                <p className="text-xs text-blue-400/80 font-medium mb-1 uppercase tracking-wider">Objective</p>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {observation?.task_description}
                </p>
              </div>

              <div className="space-y-3">
                <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">Claim Text</p>
                <div className="p-6 rounded-xl bg-black/40 border border-white/5 font-mono text-sm leading-relaxed text-slate-400 whitespace-pre-wrap">
                  {observation?.document_text}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Sidebar: Agent Logs */}
        <aside className="col-span-3 space-y-6">
          <div className="rounded-2xl bg-[#0f0f12] border border-white/10 flex flex-col h-[600px]">
            <div className="px-6 py-4 border-b border-white/5 bg-white/5 flex items-center gap-2">
              <Terminal className="w-4 h-4 text-slate-400" />
              <h3 className="text-sm font-medium">Agent Logs</h3>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 font-mono text-[11px] space-y-3">
              <AnimatePresence initial={false}>
                {state?.history.map((log, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="p-3 rounded-lg bg-white/5 border border-white/5 text-slate-400 leading-relaxed"
                  >
                    <span className="text-blue-500 mr-2">[{i + 1}]</span>
                    {log}
                  </motion.div>
                ))}
              </AnimatePresence>
              
              {(!state?.history || state.history.length === 0) && (
                <div className="h-full flex flex-col items-center justify-center text-slate-600 gap-3">
                  <Play className="w-8 h-8 opacity-20" />
                  <p>Awaiting agent action...</p>
                </div>
              )}
            </div>
          </div>
        </aside>
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-6 py-8 border-t border-white/5 mt-12">
        <div className="flex items-center justify-between text-slate-500 text-xs">
          <p>© 2026 OpenEnv Patent Analyzer. Built for Real-World Agent Evaluation.</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-white transition-colors">Documentation</a>
            <a href="#" className="hover:text-white transition-colors">OpenEnv Spec</a>
            <a href="#" className="hover:text-white transition-colors">Privacy</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
