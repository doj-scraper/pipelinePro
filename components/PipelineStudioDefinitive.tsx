
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, Square, RotateCcw, Zap, Map as MapIcon, Terminal, Sparkles, Sun, Moon } from 'lucide-react';
import { PHASES, NODES, FLOWS, GRID_W, GRID_H, ICONS } from '../constants';
import { NodeState, NarrativeItem } from '../types';

const PipelineStudioDefinitive: React.FC = () => {
  // State
  const [activeNodes, setActiveNodes] = useState<Set<number>>(new Set());
  const [nodeStates, setNodeStates] = useState<Record<number, NodeState>>({});
  const [phaseMemory, setPhaseMemory] = useState<Record<string, string>>({});
  const [narrativeLog, setNarrativeLog] = useState<NarrativeItem[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [chaosMode, setChaosMode] = useState(false);
  const [showMinimap, setShowMinimap] = useState(true);
  const [showLogs, setShowLogs] = useState(true);
  const [showConstellation, setShowConstellation] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [systemLocked, setSystemLocked] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Refs for animation and control
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const isPausedRef = useRef(false);
  const layoutCacheRef = useRef<Map<number, any>>(new Map());
  const particlesRef = useRef<any[]>([]);
  const streamParticlesRef = useRef<any[]>([]);
  const constellationRef = useRef<any[]>([]);
  const starsRef = useRef<any[]>([]);
  const activeConnectorsRef = useRef<any[]>([]);
  const animationFrameRef = useRef<number | null>(null);
  const timeRef = useRef(0);
  const monitorWaveRef = useRef({ offset: 0 });

  const dragRef = useRef({ isDragging: false, startX: 0, startY: 0, scrollX: 0, scrollY: 0 });

  // Update ref when state changes for async logic
  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  // Helper to wait while paused
  const checkPause = useCallback(async () => {
    while (isPausedRef.current) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }, []);

  // Cubic Bezier helper
  const cubicBezier = (t: number, p0: number, p1: number, p2: number, p3: number) => {
    return Math.pow(1 - t, 3) * p0 + 3 * Math.pow(1 - t, 2) * t * p1 + 3 * (1 - t) * t * t * p2 + Math.pow(t, 3) * p3;
  };

  const spawnExplosion = useCallback((nodeId: number, type: 'success' | 'failure') => {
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

  const addConstellationPoint = useCallback((type: 'success' | 'failure' | 'active') => {
    if (!canvasRef.current) return;
    const x = Math.random() * canvasRef.current.width;
    const y = Math.random() * canvasRef.current.height;
    const color = type === 'success' ? '#10b981' : type === 'failure' ? '#ef4444' : '#3b82f6';
    constellationRef.current.push({ x, y, color, size: Math.random() * 3 + 2 });
  }, []);

  const addNarrative = useCallback((text: string, type: NarrativeItem['type']) => {
    setNarrativeLog(prev => [...prev, { text, type, time: elapsed.toFixed(1) }]);
  }, [elapsed]);

  const activateNode = useCallback(async (id: number) => {
    if (systemLocked) return;
    
    // Check if we were paused before starting this node
    await checkPause();

    const node = NODES.find(n => n.id === id);
    if (!node) return;

    setActiveNodes(new Set([id]));
    setNodeStates(prev => ({ ...prev, [id]: 'active' }));

    // Wait for animation, respecting pause
    await new Promise(resolve => setTimeout(resolve, 800));
    await checkPause();

    if (node.type === 'decision') {
      const outgoing = FLOWS.filter(f => f.from === id);
      const choice = outgoing[Math.floor(Math.random() * outgoing.length)];

      if (choice) {
        if (choice.narrative) {
          addNarrative(choice.narrative, choice.severity || 'clean');
        }
        if (choice.severity === 'critical') {
          setPhaseMemory(prev => ({ ...prev, [node.phase]: 'critical' }));
        } else if (choice.severity === 'warning') {
          setPhaseMemory(prev => ({ ...prev, [node.phase]: 'warning' }));
        }

        const status = choice.severity === 'critical' ? 'failure' : 'success';
        setNodeStates(prev => ({ ...prev, [id]: status as NodeState }));
        setActiveNodes(new Set());
        
        spawnExplosion(id, status === 'failure' ? 'failure' : 'success');
        addConstellationPoint(status === 'failure' ? 'failure' : 'success');

        await new Promise(resolve => setTimeout(resolve, 400));
        await checkPause();
        activateNode(choice.to);
      }
      return;
    }

    const outgoing = FLOWS.filter(f => f.from === id);

    if (outgoing.length === 0) {
      setNodeStates(prev => ({ ...prev, [id]: 'success' }));
      setActiveNodes(new Set());
      setIsRunning(false);
      setSystemLocked(true);
      spawnExplosion(id, 'success');
      addConstellationPoint('success');
      if (node.name === 'Success') {
        addNarrative('Pipeline Complete', 'clean');
      }
      return;
    }

    const failPath = outgoing.find(f => f.type === 'fail');
    const passPath = outgoing.find(f => !f.type || f.type !== 'fail');

    let nextFlow = null;
    let status: NodeState = 'success';

    if (chaosMode && failPath && Math.random() < (failPath.prob || 0.2)) {
      status = 'failure';
      nextFlow = failPath;
      setPhaseMemory(prev => ({ ...prev, [node.phase]: 'critical' }));
    } else if (passPath) {
      nextFlow = passPath;
      if (passPath.severity === 'warning') {
        setPhaseMemory(prev => ({ ...prev, [node.phase]: 'warning' }));
      }
    }

    setNodeStates(prev => ({ ...prev, [id]: status }));
    setActiveNodes(new Set());

    spawnExplosion(id, status === 'failure' ? 'failure' : 'success');
    addConstellationPoint(status === 'failure' ? 'failure' : 'success');

    if (nextFlow) {
      activeConnectorsRef.current.push({
        from: id,
        to: nextFlow.to,
        status: 'active'
      });

      if (nextFlow.narrative) {
        addNarrative(nextFlow.narrative, nextFlow.severity || 'clean');
      }

      await new Promise(resolve => setTimeout(resolve, 600));
      await checkPause();
      
      const conn = activeConnectorsRef.current.find(c => c.from === id && c.to === (nextFlow as any).to);
      if (conn) conn.status = 'success';

      activateNode(nextFlow.to);
    }
  }, [systemLocked, chaosMode, spawnExplosion, addConstellationPoint, addNarrative, checkPause]);

  // Canvas Animation Effect
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      starsRef.current = [];
      for (let i = 0; i < 80; i++) {
        starsRef.current.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          size: Math.random() * 1.5,
          alpha: Math.random() * 0.5
        });
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // If not paused, update global time
      if (!isPausedRef.current) {
        timeRef.current += 0.01;
      }

      // Draw stars
      if (showConstellation) {
        ctx.fillStyle = theme === 'dark' ? '#94a3b8' : '#64748b';
        starsRef.current.forEach(s => {
          ctx.globalAlpha = s.alpha + Math.sin(timeRef.current + s.x) * 0.2;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = 1;

        // Draw constellation
        const constellationPoints = constellationRef.current.slice(-30);
        constellationPoints.forEach((c, i) => {
          ctx.beginPath();
          ctx.arc(c.x, c.y, c.size, 0, Math.PI * 2);
          ctx.fillStyle = c.color;
          ctx.shadowBlur = 10;
          ctx.shadowColor = c.color;
          ctx.fill();
          
          if (i > 0) {
            ctx.beginPath();
            ctx.moveTo(c.x, c.y);
            ctx.lineTo(constellationPoints[i - 1].x, constellationPoints[i - 1].y);
            ctx.strokeStyle = c.color;
            ctx.lineWidth = 0.5;
            ctx.globalAlpha = 0.2;
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
        });
        ctx.shadowBlur = 0;
      }

      // Stream particles spawning
      if (!isPausedRef.current && Math.random() > 0.5) {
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

      // Update stream particles
      const streams = streamParticlesRef.current;
      for (let i = streams.length - 1; i >= 0; i--) {
        const p = streams[i];
        if (!isPausedRef.current) p.t += p.speed;
        if (p.t >= 1) { streams.splice(i, 1); continue; }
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

      // Orbital rings
      activeNodes.forEach(nodeId => {
        const pos = layoutCacheRef.current.get(nodeId);
        if (!pos) return;
        ctx.strokeStyle = '#3b82f6';
        ctx.fillStyle = '#3b82f6';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 3; i++) {
          const variance = Math.sin(timeRef.current * 3 + i) * 4;
          const r = 48 + variance;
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

      // Monitor heartbeat
      const posMonitor = layoutCacheRef.current.get(19);
      if (posMonitor && (activeNodes.has(19) || nodeStates[19] === 'success')) {
        if (!isPausedRef.current) monitorWaveRef.current.offset += 0.15;
        ctx.beginPath();
        ctx.lineWidth = 2;
        ctx.strokeStyle = activeNodes.has(19) ? '#3b82f6' : '#10b981';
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

      // Explosion particles
      const particles = particlesRef.current;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        if (!isPausedRef.current) {
          p.x += p.vx;
          p.y += p.vy;
          p.life -= 0.02;
          p.vx *= 0.92;
          p.vy *= 0.92;
        }
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [showConstellation, theme, activeNodes, nodeStates]);

  // Layout Cache Effect
  useEffect(() => {
    const updateCache = () => {
      const newCache = new Map();
      NODES.forEach(node => {
        const el = document.getElementById(`node-pro-${node.id}`);
        if (el) {
          const rect = el.getBoundingClientRect();
          newCache.set(node.id, {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
            w: rect.width,
            h: rect.height
          });
        }
      });
      layoutCacheRef.current = newCache;
    };

    updateCache();
    const resizeObserver = new ResizeObserver(updateCache);
    if (viewportRef.current) resizeObserver.observe(viewportRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  // Timer Effect
  useEffect(() => {
    if (isRunning && !isPaused && !systemLocked) {
      timerRef.current = window.setInterval(() => {
        setElapsed(prev => prev + 0.1);
      }, 100);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isRunning, isPaused, systemLocked]);

  const reset = () => {
    setActiveNodes(new Set());
    setNodeStates({});
    setPhaseMemory({});
    setNarrativeLog([]);
    setIsRunning(false);
    setIsPaused(false);
    setElapsed(0);
    setSystemLocked(false);
    particlesRef.current = [];
    streamParticlesRef.current = [];
    constellationRef.current = [];
    activeConnectorsRef.current = [];
    monitorWaveRef.current = { offset: 0 };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.node') || (e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      isDragging: true,
      startX: e.clientX,
      startY: e.clientY,
      scrollX: viewportRef.current?.scrollLeft || 0,
      scrollY: viewportRef.current?.scrollTop || 0
    };
    if (viewportRef.current) viewportRef.current.style.cursor = 'grabbing';
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragRef.current.isDragging || !viewportRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    viewportRef.current.scrollLeft = dragRef.current.scrollX - dx;
    viewportRef.current.scrollTop = dragRef.current.scrollY - dy;
  };

  const handleMouseUp = () => {
    dragRef.current.isDragging = false;
    if (viewportRef.current) viewportRef.current.style.cursor = 'grab';
  };

  const getPhaseBounds = (phaseId: string) => {
    const phaseNodes = NODES.filter(n => n.phase === phaseId);
    if (phaseNodes.length === 0) return null;
    const minCol = Math.min(...phaseNodes.map(n => n.col));
    const maxCol = Math.max(...phaseNodes.map(n => n.col));
    return {
      x: minCol * GRID_W - 20,
      width: (maxCol - minCol + 1) * GRID_W + 40
    };
  };

  const handlePlay = () => {
    if (isPaused) {
      setIsPaused(false);
    } else if (!isRunning && !systemLocked) {
      setIsRunning(true);
      activateNode(1);
    }
  };

  const handlePause = () => {
    if (isRunning && !systemLocked) {
      setIsPaused(true);
    }
  };

  return (
    <div className={`w-full h-screen flex flex-col overflow-hidden transition-colors duration-500 ${theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none" style={{ zIndex: 1 }} />

      <header className={`h-16 ${theme === 'dark' ? 'bg-slate-900/95 border-slate-700' : 'bg-white/95 border-slate-300'} border-b flex items-center justify-between px-6 z-50 backdrop-blur-sm`}>
        <div className="flex items-center gap-3">
          <h1 className={`text-lg font-bold tracking-tight ${theme === 'dark' ? 'text-slate-100' : 'text-slate-900'}`}>
            Pipeline Studio Pro
          </h1>
          <span className="bg-gradient-to-r from-sky-500 to-purple-500 text-white text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-widest shadow-lg shadow-sky-500/20">
            Definitive Edition
          </span>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex gap-4 border-r border-slate-700 pr-4">
            <div className={`text-[10px] font-mono font-bold ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>
              STATUS: <span className={systemLocked ? 'text-emerald-500' : isPaused ? 'text-amber-500' : isRunning ? 'text-sky-500' : 'text-slate-600'}>
                {systemLocked ? 'COMPLETE' : isPaused ? 'PAUSED' : isRunning ? 'EXECUTING' : 'IDLE'}
              </span>
            </div>
            <div className={`text-[10px] font-mono font-bold ${theme === 'dark' ? 'text-sky-400' : 'text-sky-600'}`}>
              CLOCK: {elapsed.toFixed(1)}s
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Transport Controls */}
            <div className="flex items-center bg-slate-800/50 p-1 rounded-lg border border-slate-700/50 backdrop-blur-sm">
              <button 
                onClick={reset}
                className={`p-2 transition-all rounded-md ${isRunning || systemLocked ? 'text-slate-100 hover:bg-slate-700' : 'text-slate-600 cursor-not-allowed'}`}
                title="Stop & Reset"
              >
                <Square className="w-4 h-4 fill-current" />
              </button>
              
              <button 
                onClick={handlePlay}
                disabled={isRunning && !isPaused || systemLocked}
                className={`p-2 transition-all rounded-md ${(!isRunning || isPaused) && !systemLocked ? 'text-emerald-500 hover:bg-emerald-500/10' : 'text-slate-600 cursor-not-allowed'}`}
                title="Play / Resume"
              >
                <Play className="w-4 h-4 fill-current" />
              </button>

              <button 
                onClick={handlePause}
                disabled={!isRunning || isPaused || systemLocked}
                className={`p-2 transition-all rounded-md ${isRunning && !isPaused && !systemLocked ? 'text-amber-500 hover:bg-amber-500/10' : 'text-slate-600 cursor-not-allowed'}`}
                title="Pause"
              >
                <Pause className="w-4 h-4 fill-current" />
              </button>
            </div>

            <div className="w-px h-6 bg-slate-700/50 mx-1" />

            <label className={`flex items-center gap-2 text-[10px] font-bold uppercase tracking-tighter cursor-pointer ${chaosMode ? 'text-red-500' : 'text-slate-500'}`}>
              <input type="checkbox" checked={chaosMode} onChange={(e) => setChaosMode(e.target.checked)} className="w-3 h-3 rounded border-slate-700 bg-slate-900" />
              Chaos
            </label>

            <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className={`p-2 bg-transparent border rounded-lg transition-all ${theme === 'dark' ? 'border-slate-700 text-slate-400 hover:text-amber-400' : 'border-slate-300 text-slate-600 hover:text-sky-600'}`}>
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 relative overflow-hidden" style={{ zIndex: 5 }}>
        <div ref={viewportRef} className="w-full h-full overflow-auto cursor-grab active:cursor-grabbing" onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}>
          <div className="relative" style={{ width: '3000px', height: '1000px', backgroundImage: theme === 'dark' ? 'radial-gradient(circle, #1e293b 1px, transparent 1px)' : 'radial-gradient(circle, #cbd5e1 1px, transparent 1px)', backgroundSize: '24px 24px' }}>
            {PHASES.map(phase => {
              const bounds = getPhaseBounds(phase.id);
              if (!bounds) return null;
              const isActive = NODES.some(n => n.phase === phase.id && activeNodes.has(n.id));
              return (
                <div key={phase.id} className="absolute top-0 bottom-0 transition-all duration-700" style={{ left: bounds.x, width: bounds.width, background: isActive ? `linear-gradient(to bottom, ${phase.color}15, transparent)` : 'transparent', borderLeft: `1px solid ${phase.color}25` }}>
                  <div className="absolute top-4 left-4 text-[10px] font-black uppercase tracking-[0.2em] opacity-30" style={{ color: phase.color }}>{phase.name}</div>
                  {isActive && <div className="absolute top-0 left-0 right-0 h-1" style={{ background: phase.color, boxShadow: `0 0 15px ${phase.color}` }} />}
                </div>
              );
            })}

            {NODES.map(node => {
              const x = node.col * GRID_W;
              const y = node.row * GRID_H;
              const state = nodeStates[node.id];
              const isActive = activeNodes.has(node.id);
              let borderColor = theme === 'dark' ? '#334155' : '#cbd5e1';
              let bgColor = theme === 'dark' ? '#0f172a' : '#ffffff';
              if (isActive) borderColor = '#3b82f6';
              else if (state === 'success') borderColor = '#10b981';
              else if (state === 'failure') borderColor = '#ef4444';
              return (
                <div key={node.id} id={`node-pro-${node.id}`} className="node absolute flex flex-col items-center justify-center cursor-pointer transition-all duration-300 rounded-2xl z-20 group" style={{ left: x, top: y, width: '100px', height: '100px', backgroundColor: bgColor, border: `2.25px solid ${borderColor}`, boxShadow: isActive ? `0 0 30px rgba(59, 130, 246, 0.3)` : '0 4px 6px rgba(0,0,0,0.1)', transform: isActive ? 'scale(1.1) translateY(-5px)' : 'scale(1)' }} onClick={() => !systemLocked && activateNode(node.id)}>
                  <svg width="40" height="40" viewBox="0 0 24 24" className="mb-2 transition-transform duration-300 group-hover:scale-110" style={{ stroke: isActive ? '#3b82f6' : state === 'success' ? '#10b981' : state === 'failure' ? '#ef4444' : theme === 'dark' ? '#475569' : '#94a3b8', fill: 'none', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }}>
                    <path d={ICONS[node.icon] || ICONS.commit} />
                  </svg>
                  <div className={`text-[9px] font-black uppercase text-center px-2 tracking-tight transition-colors duration-300 ${isActive ? 'text-sky-400' : theme === 'dark' ? 'text-slate-500' : 'text-slate-600'}`}>{node.name}</div>
                  {node.role === 'gate' && <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-slate-950 shadow-[0_0_8px_rgba(239,68,68,0.5)]" />}
                </div>
              );
            })}

            <div className="absolute transition-all duration-1000" style={{ left: '2700px', top: '500px', width: '160px', height: '160px', opacity: systemLocked ? 1 : 0.1, transform: systemLocked ? 'scale(1.2)' : 'scale(1)', zIndex: 100 }}>
              <div className="absolute inset-0 bg-sky-500/10 blur-3xl rounded-full" />
              <svg viewBox="0 0 100 100" className="relative drop-shadow-[0_0_15px_rgba(16,185,129,0.4)]">
                {['design', 'code', 'build', 'qa', 'release'].map((phase, i) => {
                  const angles = ['M50 50 L50 5 L93 35 Z', 'M50 50 L93 35 L78 88 Z', 'M50 50 L78 88 L22 88 Z', 'M50 50 L22 88 L7 35 Z', 'M50 50 L7 35 L50 5 Z'];
                  const phaseState = phaseMemory[phase] || 'clean';
                  let fill = theme === 'dark' ? '#1e293b' : '#f1f5f9';
                  if (phaseState === 'clean') fill = '#10b981';
                  else if (phaseState === 'warning') fill = '#f59e0b';
                  else if (phaseState === 'critical') fill = '#ef4444';
                  return <path key={phase} d={angles[i]} fill={fill} fillOpacity="0.8" stroke={theme === 'dark' ? '#334155' : '#cbd5e1'} strokeWidth="1" />;
                })}
                <circle cx="50" cy="50" r="7" fill={theme === 'dark' ? '#000' : '#fff'} />
              </svg>
            </div>
          </div>
        </div>

        {showMinimap && (
          <div className={`absolute bottom-16 right-8 w-64 h-40 ${theme === 'dark' ? 'bg-slate-900/90 border-slate-800 shadow-2xl' : 'bg-white/95 border-slate-300 shadow-lg'} backdrop-blur-md border rounded-xl p-3 z-50 overflow-hidden`}>
            <div className={`text-[9px] font-black uppercase tracking-[0.2em] mb-2 ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>Spatial Overview</div>
            <div className="relative w-full h-full bg-black/10 rounded-lg overflow-hidden border border-white/5">
              {NODES.map(node => {
                const isActive = activeNodes.has(node.id);
                const state = nodeStates[node.id];
                let color = theme === 'dark' ? '#334155' : '#cbd5e1';
                if (isActive) color = '#3b82f6';
                else if (state === 'success') color = '#10b981';
                else if (state === 'failure') color = '#ef4444';
                return <div key={node.id} className="absolute rounded-full transition-all duration-300" style={{ left: `${(node.col / 20) * 100}%`, top: `${(node.row / 4) * 100}%`, width: isActive ? '8px' : '4px', height: isActive ? '8px' : '4px', backgroundColor: color, boxShadow: isActive ? `0 0 10px ${color}` : 'none' }} />;
              })}
            </div>
          </div>
        )}

        {showLogs && (
          <div className={`absolute bottom-16 left-8 w-80 max-h-64 ${theme === 'dark' ? 'bg-slate-900/90 border-slate-800' : 'bg-white/95 border-slate-300'} backdrop-blur-md border rounded-xl overflow-hidden z-50 shadow-2xl flex flex-col`}>
            <div className={`px-4 py-2 border-b flex items-center justify-between cursor-pointer ${theme === 'dark' ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-600'}`} onClick={() => setShowLogs(false)}>
              <div className="flex items-center gap-2"><Terminal className="w-3 h-3 text-sky-400" /><span className="text-[10px] font-black uppercase">System Engine</span></div>
              <span className="opacity-50">_</span>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-1.5 font-mono text-[10px]">
              {narrativeLog.length === 0 && <div className="text-slate-600 italic">SYSTEM IDLE: STANDBY...</div>}
              {narrativeLog.map((log, i) => (
                <div key={i} className="opacity-90"><span className="text-slate-600">[{log.time}s]</span> <span className={log.type === 'clean' ? 'text-emerald-500' : log.type === 'warning' ? 'text-amber-500' : 'text-rose-500'}>{log.text.toUpperCase()}</span></div>
              ))}
            </div>
          </div>
        )}

        <div className={`absolute bottom-0 left-0 right-0 h-10 border-t flex items-center px-6 z-40 ${theme === 'dark' ? 'bg-black/80 border-slate-800' : 'bg-slate-100/80 border-slate-300'} backdrop-blur-sm`}>
          <div className="flex-1 overflow-hidden">
            <div className="flex items-center gap-4 overflow-x-auto whitespace-nowrap scrollbar-hide py-1">
              {narrativeLog.length === 0 ? <span className="text-[10px] text-slate-500 font-mono italic tracking-widest">AWAITING TRIGGER SIGNAL...</span> : narrativeLog.map((log, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className={`text-[10px] font-mono font-black ${log.type === 'clean' ? 'text-emerald-500' : log.type === 'warning' ? 'text-amber-500' : 'text-rose-500'}`}>{log.text.toUpperCase()}</span>
                  {i < narrativeLog.length - 1 && <span className="text-slate-800">::</span>}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="absolute top-6 right-6 flex flex-col gap-3 z-50">
          <button onClick={() => setShowConstellation(!showConstellation)} className={`p-2.5 rounded-xl border transition-all ${showConstellation ? 'bg-sky-500/10 border-sky-500/30 text-sky-400 shadow-[0_0_15px_rgba(14,165,233,0.1)]' : 'bg-slate-900/90 border-slate-800 text-slate-500 hover:text-slate-300'}`} title="Neural Constellation"><Sparkles className="w-4 h-4" /></button>
          <button onClick={() => setShowMinimap(!showMinimap)} className={`p-2.5 rounded-xl border transition-all ${showMinimap ? 'bg-sky-500/10 border-sky-500/30 text-sky-400 shadow-[0_0_15px_rgba(14,165,233,0.1)]' : 'bg-slate-900/90 border-slate-800 text-slate-500 hover:text-slate-300'}`} title="Spatial Map"><MapIcon className="w-4 h-4" /></button>
          <button onClick={() => setShowLogs(!showLogs)} className={`p-2.5 rounded-xl border transition-all ${showLogs ? 'bg-sky-500/10 border-sky-500/30 text-sky-400 shadow-[0_0_15px_rgba(14,165,233,0.1)]' : 'bg-slate-900/90 border-slate-800 text-slate-500 hover:text-slate-300'}`} title="Kernel Logs"><Terminal className="w-4 h-4" /></button>
        </div>
      </main>
    </div>
  );
};

export default PipelineStudioDefinitive;
