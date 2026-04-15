
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, RotateCcw, Zap, Terminal, Activity, ChevronRight, CheckCircle2, AlertCircle, HelpCircle } from 'lucide-react';

interface Phase {
  id: string;
  name: string;
}

interface NodeDef {
  id: number;
  phase: string;
  role: 'entry' | 'process' | 'exit' | 'gate' | 'recovery';
  type: 'action' | 'decision' | 'terminal';
  name: string;
  icon: string;
  intent?: string;
}

const PHASES: Phase[] = [
  { id: 'design', name: 'Design' },
  { id: 'code', name: 'Code' },
  { id: 'build', name: 'Build' },
  { id: 'qa', name: 'QA' },
  { id: 'release', name: 'Release' }
];

const NODES: NodeDef[] = [
  // DESIGN
  { id: 1, phase: 'design', role: 'entry', type: 'action', name: 'Branching', icon: 'branch' },
  { id: 2, phase: 'design', role: 'process', type: 'action', name: 'Commit', icon: 'commit' },
  { id: 3, phase: 'design', role: 'process', type: 'action', name: 'Pull Request', icon: 'pr' },
  { id: 25, phase: 'design', role: 'gate', type: 'decision', name: 'Design Gate', icon: 'traffic' },

  // CODE
  { id: 4, phase: 'code', role: 'entry', type: 'action', name: 'Lint', icon: 'lint' },
  { id: 5, phase: 'code', role: 'process', type: 'action', name: 'Static Analysis', icon: 'static' },
  { id: 6, phase: 'code', role: 'exit', type: 'action', name: 'Unit Tests', icon: 'unit' },
  { id: 7, phase: 'code', role: 'recovery', type: 'decision', name: 'Test Failure', icon: 'fail' },
  { id: 18, phase: 'code', role: 'recovery', type: 'action', name: 'Feature Flag', icon: 'flag' },

  // BUILD
  { id: 9, phase: 'build', role: 'entry', type: 'action', name: 'Build System', icon: 'build' },
  { id: 10, phase: 'build', role: 'process', type: 'action', name: 'Compile', icon: 'compile' },
  { id: 12, phase: 'build', role: 'process', type: 'action', name: 'Cache', icon: 'cache' },
  { id: 11, phase: 'build', role: 'process', type: 'action', name: 'Package', icon: 'artifact' },
  { id: 13, phase: 'build', role: 'exit', type: 'action', name: 'Container', icon: 'container' },

  // QA
  { id: 15, phase: 'qa', role: 'entry', type: 'action', name: 'Test Env', icon: 'env' },
  { id: 8, phase: 'qa', role: 'process', type: 'action', name: 'Security Scan', icon: 'security' },
  { id: 16, phase: 'qa', role: 'process', type: 'action', name: 'Rollout Sim', icon: 'rollout' },
  { id: 20, phase: 'qa', role: 'exit', type: 'action', name: 'Logs', icon: 'logs' },

  // RELEASE
  { id: 14, phase: 'release', role: 'entry', type: 'action', name: 'Deploy', icon: 'deploy' },
  { id: 22, phase: 'release', role: 'recovery', type: 'decision', name: 'Broken Pipe', icon: 'broken' },
  { id: 17, phase: 'release', role: 'recovery', type: 'action', name: 'Rollback', icon: 'rollback' },
  { id: 21, phase: 'release', role: 'recovery', type: 'decision', name: 'Alert', icon: 'alert' },
  { id: 23, phase: 'release', role: 'exit', type: 'terminal', name: 'Success', icon: 'success' },
  { id: 24, phase: 'release', role: 'process', type: 'action', name: 'Data Pipeline', icon: 'data' },
  { id: 19, phase: 'release', role: 'process', type: 'action', name: 'Monitor', icon: 'monitor' }
];

const FLOWS = [
  // Design
  { from: 1, to: 2 }, { from: 2, to: 3 }, { from: 3, to: 25 },
  { from: 25, to: 4, label: 'Approve', severity: 'clean' },
  { from: 25, to: 1, label: 'Reject', severity: 'warning' },

  // Code
  { from: 4, to: 5 }, { from: 5, to: 6 },
  { from: 6, to: 9, prob: 0.8, severity: 'clean' },
  { from: 6, to: 7, prob: 0.2, type: 'fail' },
  
  // Code Recovery
  { from: 7, to: 4, label: 'Retry Lint', severity: 'clean' },
  { from: 7, to: 18, label: 'Flag Waiver', severity: 'warning' },
  { from: 18, to: 9, severity: 'warning' },

  // Build
  { from: 9, to: 10 }, { from: 10, to: 12 }, { from: 12, to: 11 }, { from: 11, to: 13 },
  { from: 13, to: 15, severity: 'clean' },

  // QA
  { from: 15, to: 8 }, { from: 8, to: 16 }, { from: 16, to: 20 },
  { from: 20, to: 14, severity: 'clean' },

  // Release
  { from: 14, to: 23, prob: 0.8, severity: 'clean' }, 
  { from: 14, to: 22, prob: 0.2, type: 'fail' },
  
  // Release Recovery
  { from: 22, to: 17, label: 'Rollback', severity: 'critical' },
  { from: 22, to: 21, label: 'Escalate', severity: 'critical' },
  { from: 17, to: 21 },
  { from: 21, to: 14, label: 'Hotfix', severity: 'warning' },
  { from: 21, to: 1, label: 'Abort', severity: 'critical' },

  { from: 23, to: 24 }, { from: 24, to: 19 }
];

const SVGS: Record<string, React.ReactNode> = {
  commit: <path d="M5,4 h14 a2,2 0 0,1 2,2 v14 a2,2 0 0,1 -2,2 h-14 a2,2 0 0,1 -2,-2 v-14 a2,2 0 0,1 2,-2 M9,8 h6 M9,12 h6 M9,16 h4" />,
  branch: <path d="M7,6 L7,18 M7,6 C7,12 17,12 17,18 M7,6 A2,2 0 1,0 7,6 M17,18 A2,2 0 1,0 17,18" />,
  pr: <path d="M6,18 L6,6 M18,18 L18,6 M6,12 C9,12 12,9 12,6 L18,6" />,
  traffic: <path d="M8,3 h8 a2,2 0 0,1 2,2 v16 a2,2 0 0,1 -2,2 h-8 a2,2 0 0,1 -2,-2 v-16 a2,2 0 0,1 2,-2 M12,7 A1.5,1.5 0 1,0 12,7 M12,12 A1.5,1.5 0 1,0 12,12 M12,17 A1.5,1.5 0 1,0 12,17" />,
  lint: <path d="M4,16 h16 a1,1 0 0,1 1,1 v2 a1,1 0 0,1 -1,1 h-16 a1,1 0 0,1 -1,-1 v-2 a1,1 0 0,1 1,-1 M14,4 L9,9 L11,11 L16,6" />,
  static: <path d="M4,4 h16 a2,2 0 0,1 2,2 v16 a2,2 0 0,1 -2,2 h-16 a2,2 0 0,1 -2,-2 v-16 a2,2 0 0,1 2,-2 M9,9 v6 M15,9 v6" />,
  unit: <path d="M9,3 h6 v5 C15,8 17,21 12,21 C7,21 9,8 9,8 Z" />,
  fail: <path d="M10.5,12 L13.5,16 M13.5,12 L10.5,16" />,
  flag: <path d="M3,7 h18 a5,5 0 0,1 0,10 h-18 M8,12 A3,3 0 1,0 8,12" />,
  build: <path d="M12,22 L12,12 M4,18 L12,22 L20,18 M4,18 v-8 L12,14 L20,10 v8 M12,12 L20,8 L12,4 L4,8 L12,12" />,
  compile: <path d="M4,4 h7 a1,1 0 0,1 1,1 v7 a1,1 0 0,1 -1,1 h-7 a1,1 0 0,1 -1,-1 v-7 a1,1 0 0,1 1,-1 M13,13 h7 a1,1 0 0,1 1,1 v7 a1,1 0 0,1 -1,1 h-7 a1,1 0 0,1 -1,-1 v-7 a1,1 0 0,1 1,-1" />,
  cache: <path d="M13,3 L4,14 h8 L11,21 L20,10 h-8 Z" />,
  artifact: <path d="M12,3 L20,7.5 V16.5 L12,21 L4,16.5 V7.5 L12,3 Z" />,
  container: <path d="M3,15 h18 a2,2 0 0,1 2,2 v4 a2,2 0 0,1 -2,2 h-18 a2,2 0 0,1 -2,-2 v-4 a2,2 0 0,1 2,-2 M5,9 h14 a1,1 0 0,1 1,1 v3 a1,1 0 0,1 -1,1 h-14 a1,1 0 0,1 -1,-1 v-3 a1,1 0 0,1 1,-1" />,
  env: <path d="M4,3 h16 a2,2 0 0,1 2,2 v16 a2,2 0 0,1 -2,2 h-16 a2,2 0 0,1 -2,-2 v-16 a2,2 0 0,1 2,-2 M4,9 h16 M4,15 h16" />,
  security: <path d="M12,3 L4,7 v5 C4,17 7.5,20.5 12,21 C16.5,20.5 20,17 20,12 v-5 Z M12,12 A3,3 0 1,0 12,12" />,
  rollout: <path d="M3,10 h18 a2,2 0 0,1 2,2 v0 a2,2 0 0,1 -2,2 h-18 a2,2 0 0,1 -2,-2 v0 a2,2 0 0,1 2,-2 M3,12 h11" />,
  logs: <path d="M4,4 h16 a2,2 0 0,1 2,2 v16 a2,2 0 0,1 -2,2 h-16 a2,2 0 0,1 -2,-2 v-16 a2,2 0 0,1 2,-2 M7,8 h7 M7,12 h10 M7,16 h4" />,
  deploy: <path d="M22,2 L11,13 M22,2 L15,22 L11,13 L2,9 L22,2 Z" />,
  monitor: <path d="M3,3 h18 a2,2 0 0,1 2,2 v12 a2,2 0 0,1 -2,2 h-18 a2,2 0 0,1 -2,-2 v-12 a2,2 0 0,1 2,-2 M3,13 L8,9 L12,12 L17,7 L21,11" />,
  broken: <path d="M4,4 h6 a1,1 0 0,1 1,1 v6 a1,1 0 0,1 -1,1 h-6 a1,1 0 0,1 -1,-1 v-6 a1,1 0 0,1 1,-1 M14,14 h6 a1,1 0 0,1 1,1 v6 a1,1 0 0,1 -1,1 h-6 a1,1 0 0,1 -1,-1 v-6 a1,1 0 0,1 1,-1 M12,12 L16,8" />,
  rollback: <path d="M3,12 A9,9 0 1,0 6,5.5 M3,6 h4 M3,6 v4 M12,8 v4 l3,3" />,
  alert: <path d="M12,3 L21,19 h-18 Z M12,9 v4 M12,16 h0.01" />,
  success: <path d="M12,12 A9,9 0 1,0 12,12 M8,12 L11,15 L16,9" />,
  data: <path d="M3,12 h18 M3,12 A2,2 0 1,0 3,12 M12,12 A2,2 0 1,0 12,12 M21,12 A2,2 0 1,0 21,12" />
};

const PipelineStudioPhaseState: React.FC = () => {
  const [activePhase, setActivePhase] = useState<string | null>(null);
  const [activeNodes, setActiveNodes] = useState<Set<number>>(new Set());
  const [nodeStates, setNodeStates] = useState<Record<number, string>>({});
  const [phaseMemory, setPhaseMemory] = useState<Record<string, string>>({});
  const [timers, setTimers] = useState<Record<string, number>>({});
  const [chaosMode, setChaosMode] = useState(false);
  const [systemLocked, setSystemLocked] = useState(false);
  const [decision, setDecision] = useState<{ node: NodeDef; opts: any[] } | null>(null);

  const activateNode = useCallback(async (id: number) => {
    if (systemLocked) return;

    const node = NODES.find(n => n.id === id);
    if (!node) return;

    setActiveNodes(prev => new Set(prev).add(id));
    setNodeStates(prev => ({ ...prev, [id]: 'active' }));

    setActivePhase(current => {
      if (current !== node.phase) {
        setPhaseMemory(prev => ({ ...prev, [node.phase]: prev[node.phase] || 'clean' }));
        return node.phase;
      }
      return current;
    });

    if (node.type === 'decision') {
      const opts = FLOWS.filter(f => f.from === id);
      setDecision({ node, opts });
      return;
    }

    await new Promise(resolve => setTimeout(resolve, 600));

    const outgoing = FLOWS.filter(f => f.from === id);
    if (outgoing.length === 0) {
      setNodeStates(prev => ({ ...prev, [id]: 'success' }));
      setActiveNodes(prev => { const n = new Set(prev); n.delete(id); return n; });
      setSystemLocked(true);
      return;
    }

    let nextFlow = null;
    let status = 'success';
    const failPath = outgoing.find(f => (f as any).type === 'fail');
    const passPath = outgoing.find(f => !(f as any).type || (f as any).type !== 'fail');

    if (chaosMode && failPath && Math.random() < (failPath as any).prob) {
      status = 'failure';
      nextFlow = failPath;
      setPhaseMemory(prev => ({ ...prev, [node.phase]: 'critical' }));
    } else {
      nextFlow = passPath;
      if ((nextFlow as any).severity === 'warning') {
        setPhaseMemory(prev => ({ ...prev, [node.phase]: 'warning' }));
      }
    }

    setNodeStates(prev => ({ ...prev, [id]: status }));
    setActiveNodes(prev => { const n = new Set(prev); n.delete(id); return n; });

    if (nextFlow) {
      setTimeout(() => activateNode((nextFlow as any).to), 600);
    }
  }, [systemLocked, chaosMode]);

  useEffect(() => {
    let interval: any;
    if (activePhase && !systemLocked) {
      interval = setInterval(() => {
        setTimers(prev => ({ ...prev, [activePhase!]: (prev[activePhase!] || 0) + 0.1 }));
      }, 100);
    }
    return () => clearInterval(interval);
  }, [activePhase, systemLocked]);

  const reset = () => {
    setActivePhase(null);
    setActiveNodes(new Set());
    setNodeStates({});
    setPhaseMemory({});
    setTimers({});
    setSystemLocked(false);
    setDecision(null);
  };

  const handleDecision = (opt: any) => {
    if (!decision) return;
    const { node } = decision;
    setDecision(null);
    setActiveNodes(prev => { const n = new Set(prev); n.delete(node.id); return n; });

    const status = opt.severity === 'critical' ? 'failure' : (opt.severity === 'warning' ? 'warning' : 'success');
    setNodeStates(prev => ({ ...prev, [node.id]: status }));
    if (opt.severity === 'critical') setPhaseMemory(prev => ({ ...prev, [node.phase]: 'critical' }));
    else if (opt.severity === 'warning') setPhaseMemory(prev => ({ ...prev, [node.phase]: 'warning' }));

    setTimeout(() => activateNode(opt.to), 600);
  };

  const getSummaryText = () => {
    const items = PHASES.map(p => {
      const state = phaseMemory[p.id];
      if (!state) return null;
      const colorClass = state === 'clean' ? 'text-[#10b981]' : state === 'warning' ? 'text-[#f59e0b]' : 'text-[#ef4444]';
      return (
        <span key={p.id} className={`flex items-center gap-2 ${colorClass}`}>
          {p.name.toUpperCase()}: {state.toUpperCase()}
        </span>
      );
    }).filter(Boolean);

    if (items.length === 0) return <span className="text-slate-600">WAITING FOR EXECUTION...</span>;
    return (
      <div className="flex items-center gap-4 overflow-x-auto no-scrollbar">
        {items.reduce((prev, curr, idx) => idx === 0 ? [curr] : [...prev as any, <span key={`sep-${idx}`} className="text-slate-800">|</span>, curr], [])}
      </div>
    );
  };

  return (
    <div className="w-full h-full flex flex-col bg-[#020617] text-[#f8fafc] font-sans relative overflow-hidden select-none">
      {/* Header */}
      <header className="h-[50px] bg-[#0f172a]/95 border-b border-[#334155] flex justify-between items-center px-5 z-50">
        <h1 className="text-sm font-bold flex items-center gap-2">
          Pipeline Studio <span className="bg-[#38bdf8] text-black text-[10px] px-1.5 py-0.5 rounded font-black">V11.0</span>
        </h1>
        <div className="flex items-center gap-4">
          <label className="text-[0.75rem] text-[#94a3b8] flex items-center gap-1.5 cursor-pointer hover:text-white transition-colors">
            <input 
              type="checkbox" 
              checked={chaosMode} 
              onChange={e => setChaosMode(e.target.checked)} 
              className="rounded bg-[#1e293b] border-[#334155]" 
            />
            Chaos Mode
          </label>
          <button 
            onClick={reset} 
            className="text-[0.7rem] font-bold text-[#94a3b8] border border-[#334155] px-3 py-1.5 rounded hover:border-[#38bdf8] hover:text-white transition-all"
          >
            Reset
          </button>
          <button 
            onClick={() => { reset(); activateNode(1); }} 
            className="bg-[#3b82f6] text-white text-[0.7rem] font-bold px-4 py-1.5 rounded hover:bg-[#2563eb] shadow-lg shadow-blue-500/20 transition-all"
          >
            Run Pipeline
          </button>
        </div>
      </header>

      {/* Grid Canvas */}
      <main className="flex-1 relative bg-black overflow-hidden flex transition-all duration-500">
        <div className="absolute inset-0 grid grid-cols-5 gap-[2px] w-full h-full">
          {PHASES.map(p => (
            <div 
              key={p.id} 
              className={`flex flex-col border-r border-white/5 transition-all duration-500 relative ${activePhase === p.id ? 'bg-[#3b82f6]/10' : 'bg-[#0f172a]'}`}
            >
              {activePhase === p.id && (
                <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#3b82f6] shadow-[0_0_15px_#3b82f6] z-10" />
              )}
              
              <div className="flex justify-between items-center px-3.5 py-2.5 bg-black/30 border-b border-white/5 shrink-0">
                <span className="text-[0.7rem] font-black uppercase text-[#94a3b8] tracking-widest">{p.name}</span>
                <span className={`font-mono text-[0.65rem] text-[#3b82f6] transition-opacity duration-300 ${activePhase === p.id ? 'opacity-100' : 'opacity-0'}`}>
                  {(timers[p.id] || 0).toFixed(1)}s
                </span>
              </div>

              <div className="flex-1 flex flex-col items-center gap-8 py-8 px-4 overflow-y-auto no-scrollbar relative">
                {NODES.filter(n => n.phase === p.id).map(node => {
                  const state = nodeStates[node.id];
                  const isActive = activeNodes.has(node.id);
                  const isGate = node.role === 'gate';
                  const isRecovery = node.role === 'recovery';

                  let borderColor = '#334155';
                  let bgColor = 'transparent';
                  let strokeColor = '#475569';

                  if (isActive) {
                    borderColor = '#3b82f6';
                    strokeColor = '#3b82f6';
                  } else if (state === 'success') {
                    borderColor = '#10b981';
                    bgColor = 'rgba(16,185,129,0.1)';
                    strokeColor = '#10b981';
                  } else if (state === 'failure') {
                    borderColor = '#ef4444';
                    bgColor = 'rgba(239,68,68,0.1)';
                    strokeColor = '#ef4444';
                  } else if (state === 'warning') {
                    borderColor = '#f59e0b';
                    bgColor = 'rgba(245,158,11,0.1)';
                    strokeColor = '#f59e0b';
                  }

                  if (!state && !isActive) {
                    if (isGate) borderColor = '#f43f5e';
                    else if (node.role === 'entry') borderColor = '#ec4899';
                    else if (node.role === 'exit') borderColor = '#22c55e';
                    else if (isRecovery) borderColor = '#a855f7';
                  }

                  return (
                    <div
                      key={node.id}
                      onClick={() => activateNode(node.id)}
                      className={`w-[60px] h-[60px] bg-[#0f172a] border-2 rounded-xl flex items-center justify-center relative cursor-pointer transition-all duration-300 z-20 ${isGate ? 'rotate-45 w-[50px] h-[50px]' : ''} ${isRecovery ? 'border-dashed rounded-full' : ''} ${isActive ? 'shadow-[0_0_15px_rgba(59,130,246,0.4)] scale-110' : ''}`}
                      style={{ borderColor, backgroundColor: bgColor }}
                    >
                      <svg 
                        viewBox="0 0 24 24" 
                        className={`w-6 h-6 transition-colors duration-300 ${isGate ? '-rotate-45' : ''}`}
                        style={{ stroke: strokeColor, fill: 'none', strokeWidth: 1.5 }}
                      >
                        {SVGS[node.icon]}
                      </svg>
                      <span className={`absolute bottom-[-22px] text-[0.6rem] font-bold uppercase tracking-tighter text-[#94a3b8] whitespace-nowrap transition-all ${isActive ? 'text-[#3b82f6] opacity-100 scale-105' : 'opacity-80'} ${isGate ? '-rotate-45 translate-x-1.5 translate-y-1.5' : ''}`}>
                        {node.name}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Artifact Visualization Overlay */}
        <div className={`absolute bottom-8 right-8 w-[120px] h-[120px] transition-all duration-1000 pointer-events-none z-0 ${systemLocked ? 'opacity-100 scale-110' : 'opacity-30'}`}>
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-2xl">
            {PHASES.map((p, i) => {
              const paths = ['M50 50 L50 5 L93 35 Z', 'M50 50 L93 35 L78 88 Z', 'M50 50 L78 88 L22 88 Z', 'M50 50 L22 88 L7 35 Z', 'M50 50 L7 35 L50 5 Z'];
              const state = phaseMemory[p.id] || 'idle';
              let fill = '#0f172a';
              if (state === 'clean') fill = '#10b981';
              else if (state === 'warning') fill = '#f59e0b';
              else if (state === 'critical') fill = '#ef4444';
              return (
                <path 
                  key={p.id} 
                  d={paths[i]} 
                  fill={fill} 
                  stroke="#334155" 
                  strokeWidth="0.5" 
                  className="transition-all duration-700" 
                  style={{ filter: state !== 'idle' ? `drop-shadow(0 0 4px ${fill})` : 'none' }}
                />
              );
            })}
            <circle cx="50" cy="50" r="8" fill="black" stroke="#334155" strokeWidth="1" />
          </svg>
        </div>
      </main>

      {/* Summary Strip */}
      <footer className="h-9 bg-black border-t border-[#334155] flex items-center px-5 font-mono text-[0.7rem] z-50">
        {getSummaryText()}
      </footer>

      {/* Decision UI Overlay */}
      <div className={`fixed bottom-40 left-1/2 -translate-x-1/2 w-[280px] bg-[#0f172a]/95 backdrop-blur-xl border border-purple-500/50 rounded-xl p-4 z-[100] transition-all duration-300 shadow-[0_0_50px_rgba(0,0,0,0.8)] ${decision ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-4 scale-95 pointer-events-none'}`}>
        <div className="text-[0.65rem] font-black text-purple-400 uppercase tracking-widest mb-1">Intervention Required</div>
        <div className="text-sm font-bold text-white mb-3">Choice Scenario: {decision?.node.name}</div>
        <div className="flex flex-col gap-2">
          {decision?.opts.map((opt, i) => (
            <button 
              key={i} 
              onClick={() => handleDecision(opt)} 
              className="w-full flex items-center gap-3 p-2.5 bg-white/5 border border-slate-700 rounded-lg text-[0.75rem] font-bold text-slate-200 hover:bg-purple-500/10 hover:border-purple-500 transition-all group"
            >
              <Activity className="w-3.5 h-3.5 text-purple-400 group-hover:scale-110 transition-transform" />
              {opt.label || 'Execute Instruction'}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PipelineStudioPhaseState;
