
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
  { id: 1, phase: 'design', role: 'entry', type: 'action', name: 'Branching', icon: 'branch' },
  { id: 2, phase: 'design', role: 'process', type: 'action', name: 'Commit', icon: 'commit' },
  { id: 3, phase: 'design', role: 'process', type: 'action', name: 'Pull Request', icon: 'pr' },
  { id: 25, phase: 'design', role: 'gate', type: 'decision', name: 'Design Gate', icon: 'traffic', intent: 'Quality Control' },
  { id: 4, phase: 'code', role: 'entry', type: 'action', name: 'Lint', icon: 'lint' },
  { id: 5, phase: 'code', role: 'process', type: 'action', name: 'Static Analysis', icon: 'static' },
  { id: 6, phase: 'code', role: 'exit', type: 'action', name: 'Unit Tests', icon: 'unit' },
  { id: 7, phase: 'code', role: 'recovery', type: 'decision', name: 'Test Failure', icon: 'fail', intent: 'Risk Acceptance' },
  { id: 18, phase: 'code', role: 'recovery', type: 'action', name: 'Feature Flag', icon: 'flag' },
  { id: 9, phase: 'build', role: 'entry', type: 'action', name: 'Build System', icon: 'build' },
  { id: 10, phase: 'build', role: 'process', type: 'action', name: 'Compile', icon: 'compile' },
  { id: 12, phase: 'build', role: 'process', type: 'action', name: 'Cache', icon: 'cache' },
  { id: 11, phase: 'build', role: 'process', type: 'action', name: 'Package', icon: 'artifact' },
  { id: 13, phase: 'build', role: 'exit', type: 'action', name: 'Container', icon: 'container' },
  { id: 15, phase: 'qa', role: 'entry', type: 'action', name: 'Test Env', icon: 'env' },
  { id: 8, phase: 'qa', role: 'process', type: 'action', name: 'Security Scan', icon: 'security' },
  { id: 16, phase: 'qa', role: 'process', type: 'action', name: 'Rollout Sim', icon: 'rollout' },
  { id: 20, phase: 'qa', role: 'exit', type: 'action', name: 'Logs', icon: 'logs' },
  { id: 14, phase: 'release', role: 'entry', type: 'action', name: 'Deploy', icon: 'deploy' },
  { id: 22, phase: 'release', role: 'recovery', type: 'decision', name: 'Broken Pipe', icon: 'broken', intent: 'Incident Response' },
  { id: 17, phase: 'release', role: 'recovery', type: 'action', name: 'Rollback', icon: 'rollback' },
  { id: 21, phase: 'release', role: 'recovery', type: 'decision', name: 'Alert', icon: 'alert', intent: 'Incident Response' },
  { id: 23, phase: 'release', role: 'exit', type: 'terminal', name: 'Success', icon: 'success' },
  { id: 24, phase: 'release', role: 'process', type: 'action', name: 'Data Pipeline', icon: 'data' },
  { id: 19, phase: 'release', role: 'process', type: 'action', name: 'Monitor', icon: 'monitor' }
];

const FLOWS = [
  { from: 1, to: 2 }, { from: 2, to: 3 }, { from: 3, to: 25 },
  { from: 25, to: 4, label: 'Approve', severity: 'clean', narrative: 'Design Approved' },
  { from: 25, to: 1, label: 'Reject', severity: 'warning', narrative: 'Design Rejected (Loop)' },
  { from: 4, to: 5 }, { from: 5, to: 6 },
  { from: 6, to: 9, prob: 0.8, severity: 'clean', narrative: 'Tests Passed' },
  { from: 6, to: 7, prob: 0.2, type: 'fail', narrative: 'Tests Failed' },
  { from: 7, to: 4, label: 'Retry Lint', severity: 'clean', narrative: 'Retrying Code' },
  { from: 7, to: 18, label: 'Flag Waiver', severity: 'warning', narrative: 'Waived via Flag' },
  { from: 18, to: 9, severity: 'warning' },
  { from: 9, to: 10 }, { from: 10, to: 12 }, { from: 12, to: 11 }, { from: 11, to: 13 },
  { from: 13, to: 15, severity: 'clean', narrative: 'Build Successful' },
  { from: 15, to: 8 }, { from: 8, to: 16 }, { from: 16, to: 20 },
  { from: 20, to: 14, severity: 'clean', narrative: 'QA Verified' },
  { from: 14, to: 23, prob: 0.8, severity: 'clean', narrative: 'Deploy Success' },
  { from: 14, to: 22, prob: 0.2, type: 'fail', narrative: 'Deploy Failed' },
  { from: 22, to: 17, label: 'Rollback', severity: 'critical', narrative: 'Rolled Back' },
  { from: 22, to: 21, label: 'Escalate', severity: 'critical', narrative: 'Escalated' },
  { from: 17, to: 21, narrative: 'System Unstable' },
  { from: 21, to: 14, label: 'Hotfix', severity: 'warning', narrative: 'Hotfix Deployed' },
  { from: 21, to: 1, label: 'Abort', severity: 'critical', narrative: 'Release Aborted' },
  { from: 23, to: 24 }, { from: 24, to: 19 }
];

const ICONS: Record<string, React.ReactNode> = {
  branch: <Zap className="w-5 h-5" />,
  commit: <Activity className="w-5 h-5" />,
  pr: <ChevronRight className="w-5 h-5" />,
  traffic: <Activity className="w-5 h-5" />,
  lint: <Activity className="w-5 h-5" />,
  static: <Activity className="w-5 h-5" />,
  unit: <CheckCircle2 className="w-5 h-5" />,
  fail: <AlertCircle className="w-5 h-5" />,
  flag: <Zap className="w-5 h-5" />,
  build: <Zap className="w-5 h-5" />,
  compile: <Activity className="w-5 h-5" />,
  cache: <Activity className="w-5 h-5" />,
  artifact: <Zap className="w-5 h-5" />,
  container: <Zap className="w-5 h-5" />,
  env: <Activity className="w-5 h-5" />,
  security: <AlertCircle className="w-5 h-5" />,
  rollout: <Activity className="w-5 h-5" />,
  logs: <Terminal className="w-5 h-5" />,
  deploy: <Play className="w-5 h-5" />,
  monitor: <Activity className="w-5 h-5" />,
  broken: <AlertCircle className="w-5 h-5" />,
  rollback: <RotateCcw className="w-5 h-5" />,
  alert: <AlertCircle className="w-5 h-5" />,
  success: <CheckCircle2 className="w-5 h-5" />,
  data: <Activity className="w-5 h-5" />
};

const PipelineStudioEnhanced: React.FC = () => {
  const [activePhase, setActivePhase] = useState<string | null>(null);
  const [activeNodes, setActiveNodes] = useState<Set<number>>(new Set());
  const [nodeStates, setNodeStates] = useState<Record<number, string>>({});
  const [phaseMemory, setPhaseMemory] = useState<Record<string, string>>({});
  const [timers, setTimers] = useState<Record<string, number>>({});
  const [narrativeLog, setNarrativeLog] = useState<{ text: string; type: string }[]>([]);
  const [chaosMode, setChaosMode] = useState(false);
  const [systemLocked, setSystemLocked] = useState(false);
  const [decision, setDecision] = useState<{ node: NodeDef; opts: any[] } | null>(null);
  const [isSuccess, setIsSuccess] = useState<boolean | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);

  const addNarrative = useCallback((text: string, type: string) => {
    setNarrativeLog(prev => [...prev, { text, type }]);
  }, []);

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

    await new Promise(resolve => setTimeout(resolve, 800));

    const outgoing = FLOWS.filter(f => f.from === id);
    if (outgoing.length === 0) {
      setNodeStates(prev => ({ ...prev, [id]: 'success' }));
      setActiveNodes(prev => { const n = new Set(prev); n.delete(id); return n; });
      setSystemLocked(true);
      setIsSuccess(node.name === 'Success');
      addNarrative('Pipeline Terminated', 'clean');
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
      addNarrative((nextFlow as any).narrative || 'Module Failure', 'critical');
    } else {
      nextFlow = passPath;
      if ((nextFlow as any).severity === 'warning') {
        setPhaseMemory(prev => ({ ...prev, [node.phase]: 'warning' }));
      }
      if (node.role === 'exit' || (nextFlow as any).narrative) {
        addNarrative((nextFlow as any).narrative || 'Step Pass', (nextFlow as any).severity || 'clean');
      }
    }

    setNodeStates(prev => ({ ...prev, [id]: status }));
    setActiveNodes(prev => { const n = new Set(prev); n.delete(id); return n; });

    if (nextFlow) {
      setTimeout(() => activateNode((nextFlow as any).to), 600);
    }
  }, [systemLocked, chaosMode, addNarrative]);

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
    setNarrativeLog([]);
    setSystemLocked(false);
    setDecision(null);
    setIsSuccess(null);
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

    addNarrative(opt.narrative || opt.label, opt.severity || 'clean');
    setTimeout(() => activateNode(opt.to), 600);
  };

  return (
    <div className="w-full h-full flex flex-col bg-[var(--background)] text-[var(--foreground)] font-sans relative select-none">
      <header className="h-14 bg-[var(--card)]/95 border-b border-[var(--border)] flex justify-between items-center px-6 z-50 shadow-md">
        <h1 className="text-sm font-bold flex items-center gap-3">
          Pipeline Studio <span className="bg-[var(--primary)] text-[var(--primary-foreground)] text-[10px] px-2 py-0.5 rounded font-black">V12.0</span>
        </h1>
        <div className="flex items-center gap-6">
          <label className="text-xs text-[var(--muted-foreground)] flex items-center gap-2 cursor-pointer hover:text-[var(--foreground)] transition-colors">
            <input type="checkbox" checked={chaosMode} onChange={e => setChaosMode(e.target.checked)} className="rounded bg-[var(--secondary)] border-[var(--border)] accent-[var(--primary)]" />
            Chaos Simulation
          </label>
          <button onClick={reset} className="text-[var(--muted-foreground)] border border-[var(--border)] px-3 py-1 rounded text-[11px] font-bold hover:text-[var(--foreground)] hover:border-[var(--primary)] transition-all">Reset</button>
          <button onClick={() => { reset(); activateNode(1); }} className="bg-[var(--primary)] border border-[var(--primary)] px-4 py-1 rounded text-[11px] font-bold text-[var(--primary-foreground)] hover:brightness-110 transition-all shadow-[0_0_15px_rgba(var(--primary),0.3)]">Run Pipeline</button>
        </div>
      </header>

      <main ref={stageRef} className="flex-1 relative bg-black/40 overflow-hidden flex transition-all duration-500">
        <div className={`absolute inset-0 grid grid-cols-5 gap-[2px] w-full h-full transition-all duration-500 ${systemLocked ? 'opacity-40 grayscale pointer-events-none' : ''}`}>
          {PHASES.map(p => (
            <div key={p.id} className={`flex flex-col border-r border-white/5 transition-all duration-500 relative ${activePhase === p.id ? 'bg-[var(--primary)]/10 shadow-[inset_0_0_40px_rgba(var(--primary),0.05)]' : 'bg-[var(--card)]/40'}`}>
              {activePhase === p.id && <div className="absolute top-0 left-0 right-0 h-[3px] bg-[var(--primary)] shadow-[0_0_20px_var(--primary)] z-10" />}
              <div className="flex justify-between items-center px-4 py-3 bg-black/40 border-b border-white/5 shrink-0 backdrop-blur-sm">
                <span className="text-[10px] font-black uppercase text-[var(--muted-foreground)] tracking-widest">{p.name}</span>
                <span className={`font-mono text-[10px] text-[var(--primary)] transition-opacity duration-300 ${activePhase === p.id ? 'opacity-100' : 'opacity-0'}`}>{(timers[p.id] || 0).toFixed(1)}s</span>
              </div>
              <div className="flex-1 flex flex-col items-center gap-10 py-10 px-4 overflow-y-auto no-scrollbar relative">
                {NODES.filter(n => n.phase === p.id).map(node => {
                  const state = nodeStates[node.id];
                  const isActive = activeNodes.has(node.id);
                  const isGate = node.role === 'gate';
                  const isRecovery = node.role === 'recovery';

                  let borderColor = 'var(--border)';
                  let bgColor = 'transparent';
                  let strokeColor = 'var(--muted-foreground)';
                  let animationClass = '';

                  if (isActive) { 
                    borderColor = 'var(--primary)'; 
                    strokeColor = 'var(--primary)'; 
                    animationClass = 'animate-node-active';
                  } else if (state === 'success') { 
                    borderColor = 'oklch(0.75 0.15 150)'; 
                    bgColor = 'oklch(0.75 0.15 150 / 0.1)'; 
                    strokeColor = 'oklch(0.75 0.15 150)';
                    animationClass = 'animate-node-success';
                  } else if (state === 'failure') { 
                    borderColor = 'var(--destructive)'; 
                    bgColor = 'oklch(0.65 0.24 7.174 / 0.1)'; 
                    strokeColor = 'var(--destructive)';
                    animationClass = 'animate-node-failure';
                  } else if (state === 'warning') { 
                    borderColor = 'oklch(0.7 0.15 70)'; 
                    bgColor = 'oklch(0.7 0.15 70 / 0.1)'; 
                    strokeColor = 'oklch(0.7 0.15 70)';
                  }

                  if (!state && !isActive) {
                    if (isGate) borderColor = 'var(--destructive)';
                    else if (node.role === 'entry') borderColor = 'oklch(0.7 0.2 320)';
                    else if (node.role === 'exit') borderColor = 'oklch(0.75 0.15 150)';
                    else if (isRecovery) borderColor = 'var(--accent)';
                  }

                  return (
                    <div
                      key={node.id}
                      onClick={() => activateNode(node.id)}
                      className={`w-14 h-14 bg-[var(--card)] border-2 rounded-xl flex items-center justify-center relative cursor-pointer transition-all duration-300 z-20 ${isGate ? 'rotate-45' : ''} ${isRecovery ? 'border-dashed rounded-full' : ''} ${animationClass}`}
                      style={{ borderColor, backgroundColor: bgColor }}
                    >
                      <div className={isGate ? '-rotate-45' : ''} style={{ color: strokeColor }}>
                        {ICONS[node.icon]}
                      </div>
                      <span className={`absolute bottom-[-24px] text-[8px] font-bold uppercase tracking-tighter text-[var(--muted-foreground)] whitespace-nowrap transition-opacity ${isActive ? 'text-[var(--primary)] opacity-100' : 'opacity-80'} ${isGate ? '-rotate-45 translate-x-1' : ''}`}>
                        {node.name}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <div className={`absolute bottom-8 right-8 w-40 h-40 transition-all duration-1000 pointer-events-none z-50 ${systemLocked ? 'scale-125 grayscale-0 opacity-100 translate-x-0' : 'opacity-20 translate-x-4'}`}>
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_0_30px_rgba(var(--primary),0.2)]">
            {PHASES.map((p, i) => {
              const paths = ['M50 50 L50 5 L93 35 Z', 'M50 50 L93 35 L78 88 Z', 'M50 50 L78 88 L22 88 Z', 'M50 50 L22 88 L7 35 Z', 'M50 50 L7 35 L50 5 Z'];
              const state = phaseMemory[p.id] || 'idle';
              let fill = 'var(--secondary)';
              if (state === 'clean') fill = 'oklch(0.75 0.15 150)';
              else if (state === 'warning') fill = 'oklch(0.7 0.15 70)';
              else if (state === 'critical') fill = 'var(--destructive)';
              return <path key={p.id} d={paths[i]} fill={fill} stroke="var(--border)" strokeWidth="0.5" className="transition-all duration-1000" />;
            })}
            <circle cx="50" cy="50" r="7" fill="var(--background)" stroke="var(--border)" strokeWidth="1" />
          </svg>
        </div>
      </main>

      <footer className={`h-12 bg-[var(--background)] border-t border-[var(--border)] flex items-center px-6 font-mono text-[11px] tracking-tight transition-all duration-500 overflow-hidden ${systemLocked ? (isSuccess ? 'border-[oklch(0.75_0.15_150)] shadow-[inset_0_0_20px_oklch(0.75_0.15_150_/_0.1)]' : 'border-[var(--destructive)] shadow-[inset_0_0_20px_oklch(0.65_0.24_7.174_/_0.1)]') : ''}`}>
        <div className="flex items-center gap-3 overflow-x-auto whitespace-nowrap no-scrollbar flex-1 h-full">
          {narrativeLog.length === 0 ? (
            <span className="text-[var(--muted-foreground)] italic tracking-widest uppercase opacity-60">Initializing Simulation Engine... Standby</span>
          ) : (
            narrativeLog.map((log, i) => (
              <React.Fragment key={i}>
                <span className={`font-black uppercase tracking-tight transition-all duration-300 ${log.type === 'clean' ? 'text-[oklch(0.75_0.15_150)]' : log.type === 'warning' ? 'text-[oklch(0.7_0.15_70)]' : log.type === 'critical' ? 'text-[var(--destructive)]' : 'text-[var(--muted-foreground)]'}`}>
                  {log.text}
                </span>
                {i < narrativeLog.length - 1 && <span className="text-[var(--border)] font-bold mx-2">{'>>>'}</span>}
              </React.Fragment>
            ))
          )}
        </div>
      </footer>

      <div className={`fixed bottom-40 left-1/2 -translate-x-1/2 w-80 bg-[var(--card)]/95 backdrop-blur-xl border border-[var(--primary)]/50 rounded-2xl p-6 z-[100] transition-all duration-500 shadow-[0_0_60px_rgba(0,0,0,0.8)] ${decision ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-4 scale-95 pointer-events-none'}`}>
        <div className="text-[10px] font-black text-[var(--primary)] uppercase tracking-[0.2em] border-b border-[var(--border)] pb-2 mb-4">Intervention Required</div>
        <div className="text-sm font-bold text-[var(--foreground)] mb-6 leading-snug">{decision?.node.intent || 'Manual Control Required'}</div>
        <div className="flex flex-col gap-3">
          {decision?.opts.map((opt, i) => (
            <button key={i} onClick={() => handleDecision(opt)} className="w-full flex items-center gap-3 p-3.5 bg-[var(--secondary)]/40 border border-[var(--border)] rounded-xl text-xs font-bold text-[var(--foreground)] hover:bg-[var(--primary)]/10 hover:border-[var(--primary)] transition-all group">
              <div className="text-[var(--primary)] group-hover:scale-110 transition-transform">{ICONS[opt.icon] || <HelpCircle className="w-4 h-4" />}</div>
              {opt.label || 'Execute Instruction'}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PipelineStudioEnhanced;
