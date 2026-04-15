
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, RotateCcw, Monitor, Terminal, Activity, Zap, Sun, Moon, ChevronDown, ChevronUp } from 'lucide-react';

interface NodeDef {
  id: string;
  label: string;
  icon: React.ReactNode;
  tooltip: string;
  terminal?: boolean;
}

const NODES: NodeDef[] = [
  { id: 'commit', label: 'Commit', icon: <Zap className="w-5 h-5" />, tooltip: 'Trigger Source' },
  { id: 'lint', label: 'Lint', icon: <Activity className="w-5 h-5" />, tooltip: 'Static Analysis' },
  { id: 'test', label: 'Test', icon: <Activity className="w-5 h-5" />, tooltip: 'Unit & Integration' },
  { id: 'build', label: 'Build', icon: <Zap className="w-5 h-5" />, tooltip: 'Docker Build' },
  { id: 'deploy', label: 'Deploy', icon: <Activity className="w-5 h-5" />, tooltip: 'Blue/Green Deploy' },
  { id: 'monitor', label: 'Monitor', icon: <Monitor className="w-5 h-5" />, tooltip: 'Health Checks', terminal: true }
];

const TIMING: Record<string, number> = { 
  commit: 800, lint: 1200, test: 1500, build: 1600, deploy: 1200, monitor: 3000, flow: 800 
};

const PipelineStudioLinearNano: React.FC = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [activeNodes, setActiveNodes] = useState<Set<string>>(new Set());
  const [nodeStates, setNodeStates] = useState<Record<string, 'success' | 'failure' | 'idle'>>({});
  const [chaosLevel, setChaosLevel] = useState(0);
  const [targetedFailures, setTargetedFailures] = useState<Set<string>>(new Set());
  const [logs, setLogs] = useState<{ msg: string; type: string; time: string }[]>([]);
  const [isLogCollapsed, setIsLogCollapsed] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [showChaosMenu, setShowChaosMenu] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number | null>(null);
  const timeRef = useRef(0);
  const layoutCacheRef = useRef<Map<string, { x: number; y: number }>>(new Map());
  const particlesRef = useRef<any[]>([]);
  const streamParticlesRef = useRef<any[]>([]);
  const starsRef = useRef<any[]>([]);
  const activeConnectorsRef = useRef<any[]>([]);
  const monitorWaveRef = useRef({ offset: 0 });

  const addLog = useCallback((msg: string, type: 'success' | 'failure' | 'info' | 'neutral' = 'neutral') => {
    const time = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setLogs(prev => [...prev, { msg, type, time }]);
  }, []);

  // Canvas Logic
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      starsRef.current = Array.from({ length: 50 }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 1.5,
        alpha: Math.random() * 0.5
      }));
    };

    window.addEventListener('resize', resize);
    resize();

    const cubicBezier = (t: number, p0: number, p1: number, p2: number, p3: number) => {
      return Math.pow(1 - t, 3) * p0 + 3 * Math.pow(1 - t, 2) * t * p1 + 3 * (1 - t) * t * t * p2 + Math.pow(t, 3) * p3;
    };

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      timeRef.current += 0.01;

      // Draw Stars
      ctx.fillStyle = theme === 'dark' ? '#94a3b8' : '#64748b';
      starsRef.current.forEach(s => {
        ctx.globalAlpha = s.alpha + Math.sin(timeRef.current + s.x) * 0.2;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Update Stream Particles
      if (Math.random() > 0.4) {
        activeConnectorsRef.current.forEach(conn => {
          const p1 = layoutCacheRef.current.get(conn.from);
          const p2 = layoutCacheRef.current.get(conn.to);
          if (p1 && p2) {
            streamParticlesRef.current.push({
              t: 0,
              speed: 0.015 + Math.random() * 0.005,
              p1, p2,
              color: conn.status === 'success' ? '#10b981' : '#3b82f6',
              size: Math.random() * 2 + 1
            });
          }
        });
      }

      for (let i = streamParticlesRef.current.length - 1; i >= 0; i--) {
        const p = streamParticlesRef.current[i];
        p.t += p.speed;
        if (p.t >= 1) { streamParticlesRef.current.splice(i, 1); continue; }
        const cp1x = p.p1.x + (p.p2.x - p.p1.x) / 2;
        const cp1y = p.p1.y;
        const cp2x = p.p1.x + (p.p2.x - p.p1.x) / 2;
        const cp2y = p.p2.y;
        const x = cubicBezier(p.t, p.p1.x, cp1x, cp2x, p.p2.x);
        const y = cubicBezier(p.t, p.p1.y, cp1y, cp2y, p.p2.y);
        ctx.beginPath();
        ctx.fillStyle = p.color;
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw Orbitals
      activeNodes.forEach(nodeId => {
        const pos = layoutCacheRef.current.get(nodeId);
        if (!pos) return;
        ctx.strokeStyle = '#3b82f6';
        ctx.fillStyle = '#3b82f6';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 3; i++) {
          const variance = Math.sin(timeRef.current * 3 + i) * 4;
          const r = 38 + variance;
          const speed = 2.5;
          const angle = timeRef.current * speed + (i * (Math.PI * 2) / 3);
          const ox = pos.x + Math.cos(angle) * r;
          const oy = pos.y + Math.sin(angle) * r;
          ctx.beginPath();
          ctx.arc(ox, oy, 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, r, angle - 0.6, angle);
          ctx.stroke();
        }
      });

      // Monitor wave
      const posMonitor = layoutCacheRef.current.get('monitor');
      if (posMonitor && (activeNodes.has('monitor') || nodeStates['monitor'] === 'success')) {
        monitorWaveRef.current.offset += 0.15;
        ctx.beginPath();
        ctx.lineWidth = 2;
        ctx.strokeStyle = activeNodes.has('monitor') ? '#3b82f6' : '#10b981';
        const width = 40;
        const startX = posMonitor.x - 20;
        for (let i = 0; i <= width; i += 2) {
          const x = startX + i;
          const y = posMonitor.y + Math.sin((i * 0.2) + monitorWaveRef.current.offset) * 6 * Math.sin(monitorWaveRef.current.offset * 0.5);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.02;
        p.vx *= 0.92;
        p.vy *= 0.92;
        if (p.life <= 0) { particlesRef.current.splice(i, 1); continue; }
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animate();
    return () => {
      window.removeEventListener('resize', resize);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [theme, activeNodes, nodeStates]);

  // Layout cache initialization
  useEffect(() => {
    const updateCache = () => {
      const newCache = new Map();
      NODES.forEach(node => {
        const el = document.getElementById(`nano-node-${node.id}`);
        if (el) {
          const rect = el.getBoundingClientRect();
          newCache.set(node.id, {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2
          });
        }
      });
      layoutCacheRef.current = newCache;
    };
    updateCache();
    const observer = new ResizeObserver(updateCache);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, []);

  const spawnExplosion = useCallback((nodeId: string, type: 'success' | 'failure') => {
    const pos = layoutCacheRef.current.get(nodeId);
    if (!pos) return;
    const count = type === 'success' ? 30 : 60;
    const color = type === 'success' ? '#10b981' : '#ef4444';
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 6 + 2;
      particlesRef.current.push({
        x: pos.x,
        y: pos.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 3 + 2,
        color: color,
        life: 1.0
      });
    }
  }, []);

  const executeStep = useCallback(async (index: number) => {
    const node = NODES[index];
    setActiveNodes(prev => new Set(prev).add(node.id));
    setNodeStates(prev => ({ ...prev, [node.id]: 'idle' }));
    addLog(`>> Executing ${node.label}`, 'neutral');

    await new Promise(resolve => setTimeout(resolve, TIMING[node.id]));

    const isTargeted = targetedFailures.has(node.id);
    const isChaos = (Math.random() * 100) < chaosLevel;
    const fails = node.id !== 'commit' && (isTargeted || isChaos);

    setActiveNodes(prev => {
      const next = new Set(prev);
      next.delete(node.id);
      return next;
    });

    if (fails) {
      setNodeStates(prev => ({ ...prev, [node.id]: 'failure' }));
      spawnExplosion(node.id, 'failure');
      addLog(`FATAL ERROR in ${node.label} module.`, 'failure');
      setIsRunning(false);
    } else {
      setNodeStates(prev => ({ ...prev, [node.id]: 'success' }));
      spawnExplosion(node.id, 'success');
      addLog(`${node.label} module passed.`, 'success');

      if (node.terminal) {
        addLog('DEPLOYMENT SUCCESSFUL.', 'success');
        setIsRunning(false);
      } else {
        const nextNode = NODES[index + 1];
        activeConnectorsRef.current.push({ from: node.id, to: nextNode.id, status: 'active' });
        await new Promise(resolve => setTimeout(resolve, TIMING.flow));
        const conn = activeConnectorsRef.current.find(c => c.from === node.id && c.to === nextNode.id);
        if (conn) conn.status = 'success';
        executeStep(index + 1);
      }
    }
  }, [chaosLevel, targetedFailures, addLog, spawnExplosion]);

  const startPipeline = () => {
    if (isRunning) return;
    reset();
    setIsRunning(true);
    addLog('Starting Pipeline Sequence...', 'info');
    executeStep(0);
  };

  const reset = () => {
    setIsRunning(false);
    setActiveNodes(new Set());
    setNodeStates({});
    setLogs([]);
    particlesRef.current = [];
    streamParticlesRef.current = [];
    activeConnectorsRef.current = [];
    addLog('Pipeline Reset. Ready for Input.', 'neutral');
  };

  const toggleChaosTarget = (id: string) => {
    setTargetedFailures(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className={`w-full h-full flex flex-col relative overflow-hidden transition-colors duration-500 ${theme === 'dark' ? 'bg-[#030712]' : 'bg-[#f0f4f8]'}`}>
      <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none z-[1]" />

      {/* Header */}
      <header className="relative z-10 p-6 flex justify-between items-center pointer-events-none">
        <div className="pointer-events-auto flex flex-col">
          <h1 className={`m-0 text-lg font-black uppercase flex items-center gap-2 tracking-tight ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
            Pipeline <span className="opacity-50">Studio</span>
            <span className="text-[10px] bg-blue-600 text-white px-2 py-0.5 rounded font-mono">v6.0</span>
          </h1>
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Linear Nano Engine</p>
        </div>

        <div className="pointer-events-auto flex gap-3 bg-slate-900/40 backdrop-blur-xl border border-slate-700/50 p-1.5 rounded-full shadow-2xl">
          <div className="flex items-center gap-2 px-3 border-r border-slate-700/50 mr-1">
            <span className="text-[10px] text-slate-500 font-bold uppercase">Chaos</span>
            <input 
              type="range" 
              min="0" max="100" 
              value={chaosLevel} 
              onChange={(e) => setChaosLevel(parseInt(e.target.value))}
              className="w-16 h-1 bg-slate-700 rounded-full accent-blue-500 cursor-pointer"
            />
            <span className="text-[10px] font-mono text-blue-400 w-6 text-right">{chaosLevel}%</span>
          </div>

          <div className="relative">
            <button 
              onClick={() => setShowChaosMenu(!showChaosMenu)}
              className="text-slate-400 hover:text-white px-3 py-1 text-xs font-bold uppercase tracking-tighter flex items-center gap-2"
            >
              <Zap className="w-3 h-3" />
              Targets
            </button>
            {showChaosMenu && (
              <div className="absolute top-full right-0 mt-3 w-48 bg-slate-900 border border-slate-700 rounded-xl p-3 shadow-2xl animate-in fade-in slide-in-from-top-2">
                <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Failure Nodes</div>
                {NODES.filter(n => !n.terminal).map(node => (
                  <label key={node.id} className="flex items-center gap-3 p-2 hover:bg-slate-800 rounded-lg cursor-pointer transition-colors group">
                    <input 
                      type="checkbox" 
                      checked={targetedFailures.has(node.id)}
                      onChange={() => toggleChaosTarget(node.id)}
                      className="w-3 h-3 rounded bg-slate-700 border-none accent-red-500"
                    />
                    <span className="text-xs text-slate-400 group-hover:text-slate-200">{node.label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <button onClick={reset} className="p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-full transition-all">
            <RotateCcw className="w-4 h-4" />
          </button>
          
          <button 
            onClick={startPipeline}
            disabled={isRunning}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-30 text-white px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest shadow-lg shadow-blue-500/20 transition-all"
          >
            <Play className="w-3 h-3 fill-current" />
            Run
          </button>

          <button 
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-full transition-all"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Stage */}
      <main className="flex-1 relative z-[5] flex items-center justify-center p-10">
        <div className="flex items-center gap-12 md:gap-24">
          {NODES.map((node) => {
            const isActive = activeNodes.has(node.id);
            const state = nodeStates[node.id];
            
            let borderColor = theme === 'dark' ? '#1f2937' : '#cbd5e1';
            let bgColor = theme === 'dark' ? 'rgba(17,24,39,0.7)' : 'rgba(255,255,255,0.8)';
            let iconColor = '#9ca3af';

            if (isActive) {
              borderColor = '#3b82f6';
              iconColor = '#fff';
            } else if (state === 'success') {
              borderColor = '#10b981';
              iconColor = '#10b981';
            } else if (state === 'failure') {
              borderColor = '#ef4444';
              iconColor = '#ef4444';
            }

            return (
              <div 
                key={node.id} 
                id={`nano-node-${node.id}`}
                className={`relative group flex flex-col items-center transition-all duration-300 ${isActive ? 'scale-110' : 'scale-100'}`}
              >
                <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[9px] px-2 py-1 rounded border border-slate-700 pointer-events-none whitespace-nowrap">
                  {node.tooltip}
                </div>
                
                <div 
                  className={`w-14 h-14 md:w-16 md:h-16 rounded-full border-2 flex items-center justify-center transition-all duration-300 backdrop-blur-md shadow-2xl ${
                    isActive ? 'shadow-blue-500/30' : ''
                  }`}
                  style={{ 
                    borderColor, 
                    backgroundColor: bgColor,
                    color: iconColor
                  }}
                >
                  {node.icon}
                </div>

                <div className={`mt-4 text-[10px] font-black uppercase tracking-[0.2em] transition-colors duration-300 ${
                  isActive ? 'text-blue-500' : 'text-slate-500'
                }`}>
                  {node.label}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* Terminal */}
      <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-2xl z-20 transition-all duration-500 shadow-2xl ${
        isLogCollapsed ? 'h-10' : 'h-48'
      }`}>
        <div className={`w-full h-full flex flex-col rounded-xl overflow-hidden border border-slate-800/50 backdrop-blur-2xl ${
          theme === 'dark' ? 'bg-slate-900/80' : 'bg-white/80'
        }`}>
          <div 
            className="flex items-center justify-between px-4 py-2 bg-black/20 border-b border-slate-800/30 cursor-pointer hover:bg-black/30"
            onClick={() => setIsLogCollapsed(!isLogCollapsed)}
          >
            <div className="flex items-center gap-2">
              <Terminal className="w-3 h-3 text-blue-500" />
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">System Telemetry</span>
            </div>
            {isLogCollapsed ? <ChevronUp className="w-3 h-3 text-slate-500" /> : <ChevronDown className="w-3 h-3 text-slate-500" />}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-1 font-mono text-[11px] scrollbar-hide">
            {logs.length === 0 && <div className="text-slate-600 italic">SYSTEM IDLE... STANDBY FOR EXECUTION SIGNAL.</div>}
            {logs.map((log, i) => (
              <div key={i} className={`flex gap-3 leading-relaxed animate-in fade-in slide-in-from-left-2 ${
                log.type === 'success' ? 'text-emerald-500' : 
                log.type === 'failure' ? 'text-rose-500' : 
                log.type === 'info' ? 'text-blue-400' : 'text-slate-400'
              }`}>
                <span className="opacity-30 shrink-0">[{log.time}]</span>
                <span className="font-bold">{log.msg}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PipelineStudioLinearNano;
