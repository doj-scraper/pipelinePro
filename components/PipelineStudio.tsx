
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, RotateCcw, Zap, Map as MapIcon, Terminal, Maximize2, Layers } from 'lucide-react';
import { PHASES, NODES, FLOWS, ICONS, GRID_W, GRID_H } from '../constants';
import { NodeState, NarrativeItem, PhaseId } from '../types';

const PipelineStudio: React.FC = () => {
  // State
  const [activeNodes, setActiveNodes] = useState<Set<number>>(new Set());
  const [nodeStates, setNodeStates] = useState<Record<number, NodeState>>({});
  const [phaseMemory, setPhaseMemory] = useState<Record<PhaseId, string>>({} as Record<PhaseId, string>);
  const [narrativeLog, setNarrativeLog] = useState<NarrativeItem[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [chaosMode, setChaosMode] = useState(false);
  const [showMinimap, setShowMinimap] = useState(true);
  const [showLogs, setShowLogs] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [systemLocked, setSystemLocked] = useState(false);

  const viewportRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const dragRef = useRef({ 
    isDragging: false, 
    startX: 0, 
    startY: 0, 
    scrollX: 0, 
    scrollY: 0 
  });

  // Timer Effect
  useEffect(() => {
    if (isRunning && !systemLocked) {
      timerRef.current = window.setInterval(() => {
        setElapsed(prev => prev + 0.1);
      }, 100);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, systemLocked]);

  // Auto-scroll to active nodes
  useEffect(() => {
    if (activeNodes.size > 0 && viewportRef.current) {
      const firstActive = Array.from(activeNodes)[0];
      const node = NODES.find(n => n.id === firstActive);
      if (node) {
        const x = node.col * GRID_W;
        const y = node.row * GRID_H;
        viewportRef.current.scrollTo({
          left: x - viewportRef.current.offsetWidth / 2 + 50,
          top: y - viewportRef.current.offsetHeight / 2 + 50,
          behavior: 'smooth'
        });
      }
    }
  }, [activeNodes]);

  const addNarrative = useCallback((text: string, type: NarrativeItem['type']) => {
    setNarrativeLog(prev => [...prev, { text, type, time: elapsed.toFixed(1) }]);
  }, [elapsed]);

  const activateNode = useCallback(async (id: number) => {
    if (systemLocked) return;

    const node = NODES.find(n => n.id === id);
    if (!node) return;

    // Set active
    setActiveNodes(new Set([id]));
    setNodeStates(prev => ({ ...prev, [id]: 'active' }));

    // Simulation delay
    await new Promise(resolve => setTimeout(resolve, 800));

    // Decision handling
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
        
        setNodeStates(prev => ({ ...prev, [id]: choice.severity === 'critical' ? 'failure' : 'success' }));
        setActiveNodes(new Set());
        
        await new Promise(resolve => setTimeout(resolve, 400));
        activateNode(choice.to);
      }
      return;
    }

    // Normal flow
    const outgoing = FLOWS.filter(f => f.from === id);

    if (outgoing.length === 0) {
      // Terminal
      setNodeStates(prev => ({ ...prev, [id]: 'success' }));
      setActiveNodes(new Set());
      setIsRunning(false);
      setSystemLocked(true);
      if (node.name === 'Success') {
        addNarrative('Pipeline Complete', 'clean');
      }
      return;
    }

    // Choose path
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

    if (nextFlow) {
      if (nextFlow.narrative) {
        addNarrative(nextFlow.narrative, nextFlow.severity || 'clean');
      }
      await new Promise(resolve => setTimeout(resolve, 600));
      activateNode(nextFlow.to);
    }
  }, [chaosMode, systemLocked, addNarrative]);

  const startPipeline = () => {
    reset();
    setIsRunning(true);
    activateNode(1);
  };

  const reset = () => {
    setActiveNodes(new Set());
    setNodeStates({});
    setPhaseMemory({} as Record<PhaseId, string>);
    setNarrativeLog([]);
    setIsRunning(false);
    setElapsed(0);
    setSystemLocked(false);
  };

  // Drag handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('.node') || target.closest('button')) return;
    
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

  const getPhaseBounds = (phaseId: PhaseId) => {
    const phaseNodes = NODES.filter(n => n.phase === phaseId);
    if (phaseNodes.length === 0) return null;
    const minCol = Math.min(...phaseNodes.map(n => n.col));
    const maxCol = Math.max(...phaseNodes.map(n => n.col));
    return {
      x: minCol * GRID_W - 20,
      width: (maxCol - minCol + 1) * GRID_W + 40
    };
  };

  return (
    <div className="w-full h-full bg-slate-950 flex flex-col overflow-hidden select-none">
      {/* Header */}
      <header className="h-16 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between px-6 z-50">
        <div className="flex items-center gap-3">
          <div className="flex flex-col">
            <h1 className="text-sm font-bold text-slate-100 tracking-tight">FUSION PIPELINE STUDIO</h1>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-sky-500 animate-pulse" />
              <span className="text-[10px] text-slate-500 font-mono font-bold uppercase tracking-widest">Environment: Production-Sim-V13</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-4 border-r border-slate-800 pr-6 mr-2">
            <div className="flex flex-col items-end">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-tighter">Status</span>
              <span className={`text-xs font-mono font-bold ${systemLocked ? 'text-emerald-400' : isRunning ? 'text-sky-400' : 'text-slate-500'}`}>
                {systemLocked ? 'TERMINATED' : isRunning ? 'PROCESSING' : 'IDLE'}
              </span>
            </div>
            <div className="flex flex-col items-end min-w-[60px]">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-tighter">Elapsed</span>
              <span className="text-xs font-mono font-bold text-sky-400">{elapsed.toFixed(1)}s</span>
            </div>
          </div>
          
          <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer group">
            <div className="relative">
              <input 
                type="checkbox" 
                checked={chaosMode}
                onChange={(e) => setChaosMode(e.target.checked)}
                className="sr-only"
              />
              <div className={`w-8 h-4 rounded-full transition-colors ${chaosMode ? 'bg-red-500' : 'bg-slate-700'}`} />
              <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all ${chaosMode ? 'left-4.5 translate-x-1' : 'left-0.5'}`} />
            </div>
            <span className={`transition-colors font-bold ${chaosMode ? 'text-red-400' : 'text-slate-500'}`}>CHAOS ENGINE</span>
          </label>
          
          <div className="flex items-center gap-2">
            <button 
              onClick={reset}
              className="p-2 bg-slate-800/50 border border-slate-700 text-slate-400 rounded-lg hover:border-slate-500 hover:text-slate-100 transition-all"
              title="Full Reset"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            
            <button 
              onClick={startPipeline}
              disabled={isRunning || systemLocked}
              className="px-5 py-2 bg-sky-600 text-white rounded-lg text-xs font-bold hover:bg-sky-500 disabled:opacity-30 disabled:cursor-not-allowed transition-all flex items-center gap-2 shadow-lg shadow-sky-600/20"
            >
              <Play className="w-4 h-4 fill-current" />
              RUN PIPELINE
            </button>
          </div>
        </div>
      </header>

      {/* Main Canvas Area */}
      <main className="flex-1 relative overflow-hidden bg-slate-950">
        <div 
          ref={viewportRef}
          className="w-full h-full overflow-auto cursor-grab active:cursor-grabbing"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          <div 
            className="relative"
            style={{ 
              width: '3200px', 
              height: '1000px',
              backgroundImage: 'radial-gradient(circle, #334155 0.5px, transparent 0.5px)',
              backgroundSize: '24px 24px'
            }}
          >
            {/* Phase Bands */}
            {PHASES.map(phase => {
              const bounds = getPhaseBounds(phase.id);
              if (!bounds) return null;
              
              const isActive = NODES.some(n => 
                n.phase === phase.id && activeNodes.has(n.id)
              );
              
              return (
                <div
                  key={phase.id}
                  className="absolute top-0 bottom-0 transition-all duration-700"
                  style={{
                    left: bounds.x,
                    width: bounds.width,
                    background: isActive 
                      ? `linear-gradient(to bottom, ${phase.color}08, transparent)`
                      : 'transparent',
                    borderLeft: `1px solid ${phase.color}15`,
                  }}
                >
                  <div 
                    className="absolute top-6 left-6 text-[10px] font-black uppercase tracking-[0.2em] opacity-40 flex items-center gap-2"
                    style={{ color: phase.color }}
                  >
                    <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: phase.color }} />
                    {phase.name}
                  </div>
                  
                  {isActive && (
                    <div 
                      className="absolute top-0 left-0 right-0 h-0.5 animate-pulse"
                      style={{ 
                        background: phase.color,
                        boxShadow: `0 0 20px ${phase.color}`
                      }}
                    />
                  )}
                </div>
              );
            })}

            {/* Connectors (SVG) */}
            <svg className="absolute inset-0 pointer-events-none" style={{ zIndex: 5 }}>
              <defs>
                <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                  <polygon points="0 0, 10 3.5, 0 7" fill="#475569" />
                </marker>
              </defs>
              {FLOWS.map((flow, i) => {
                const fromNode = NODES.find(n => n.id === flow.from);
                const toNode = NODES.find(n => n.id === flow.to);
                if (!fromNode || !toNode) return null;

                const x1 = fromNode.col * GRID_W + 50;
                const y1 = fromNode.row * GRID_H + 50;
                const x2 = toNode.col * GRID_W + 50;
                const y2 = toNode.row * GRID_H + 50;
                
                const dx = Math.abs(x2 - x1) * 0.4;
                const path = `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`;
                
                const isActive = nodeStates[flow.from] === 'active' || 
                               (nodeStates[flow.from] && !activeNodes.has(flow.from) && 
                                activeNodes.has(flow.to));
                
                let strokeColor = '#334155';
                if (nodeStates[flow.from] === 'failure' || flow.severity === 'critical') {
                  strokeColor = '#ef4444';
                } else if (nodeStates[flow.from] === 'success') {
                  strokeColor = '#10b981';
                } else if (flow.severity === 'warning') {
                  strokeColor = '#f59e0b';
                }
                
                return (
                  <path
                    key={i}
                    d={path}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={isActive ? 3 : 1.5}
                    opacity={isActive ? 1 : 0.25}
                    strokeDasharray={isActive ? "8,8" : "0"}
                    className={isActive ? "animate-flow" : ""}
                    style={{ transition: 'stroke 0.5s ease, stroke-width 0.3s ease' }}
                  />
                );
              })}
            </svg>

            {/* Nodes */}
            {NODES.map(node => {
              const x = node.col * GRID_W;
              const y = node.row * GRID_H;
              const state = nodeStates[node.id];
              const isActive = activeNodes.has(node.id);
              
              let borderColor = '#1e293b';
              let bgColor = '#0f172a';
              let glowColor = 'transparent';
              let iconColor = '#475569';
              
              if (isActive) {
                borderColor = '#3b82f6';
                glowColor = 'rgba(59, 130, 246, 0.4)';
                iconColor = '#3b82f6';
              } else if (state === 'success') {
                borderColor = '#10b981';
                bgColor = 'rgba(16, 185, 129, 0.03)';
                iconColor = '#10b981';
              } else if (state === 'failure') {
                borderColor = '#ef4444';
                bgColor = 'rgba(239, 68, 68, 0.03)';
                iconColor = '#ef4444';
              }
              
              return (
                <div
                  key={node.id}
                  className="absolute node flex flex-col items-center justify-center cursor-pointer transition-all duration-500 rounded-2xl z-20"
                  style={{
                    left: x,
                    top: y,
                    width: '100px',
                    height: '100px',
                    backgroundColor: bgColor,
                    border: `1.5px solid ${borderColor}`,
                    boxShadow: isActive ? `0 0 30px ${glowColor}, inset 0 0 10px ${glowColor}` : 'none',
                    transform: isActive ? 'scale(1.1) translateY(-5px)' : 'scale(1)',
                  }}
                  onClick={() => !systemLocked && activateNode(node.id)}
                >
                  <div className="relative">
                    <svg 
                      width="40" 
                      height="40" 
                      viewBox="0 0 24 24" 
                      className="mb-2 transition-colors duration-500"
                      style={{
                        stroke: iconColor,
                        fill: 'none',
                        strokeWidth: 1.25,
                        strokeLinecap: 'round',
                        strokeLinejoin: 'round',
                      }}
                    >
                      <path d={ICONS[node.icon] || ICONS.commit} />
                    </svg>
                    {isActive && (
                      <div className="absolute inset-0 scale-150 animate-pulse-slow opacity-20 bg-sky-500 blur-xl rounded-full" />
                    )}
                  </div>
                  
                  <div className={`text-[10px] font-bold uppercase text-center px-2 tracking-tight transition-colors duration-500 ${isActive ? 'text-sky-400' : 'text-slate-500'}`}>
                    {node.name}
                  </div>
                  
                  {node.role === 'gate' && (
                    <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-slate-950" />
                  )}
                  {node.type === 'decision' && (
                    <div className="absolute -bottom-2 px-2 py-0.5 bg-slate-800 rounded text-[8px] font-mono text-slate-400 border border-slate-700">DECISION</div>
                  )}
                </div>
              );
            })}

            {/* Artifact Memory (Visual Representation of final state) */}
            {systemLocked && (
              <div 
                className="absolute transition-all duration-1000 animate-in fade-in zoom-in"
                style={{
                  left: '2800px',
                  top: '500px',
                  width: '180px',
                  height: '180px',
                }}
              >
                <div className="absolute inset-0 bg-sky-500/10 blur-3xl rounded-full" />
                <svg viewBox="0 0 100 100" className="relative drop-shadow-[0_0_15px_rgba(16,185,129,0.4)]">
                  {PHASES.map((p, i) => {
                    const angles = [
                      'M50 50 L50 5 L93 35 Z',
                      'M50 50 L93 35 L78 88 Z',
                      'M50 50 L78 88 L22 88 Z',
                      'M50 50 L22 88 L7 35 Z',
                      'M50 50 L7 35 L50 5 Z'
                    ];
                    const phaseState = phaseMemory[p.id] || 'clean';
                    let fill = '#1e293b';
                    if (phaseState === 'clean') fill = '#10b981';
                    else if (phaseState === 'warning') fill = '#f59e0b';
                    else if (phaseState === 'critical') fill = '#ef4444';
                    
                    return (
                      <path
                        key={p.id}
                        d={angles[i]}
                        fill={fill}
                        fillOpacity="0.8"
                        stroke={fill}
                        strokeWidth="1"
                      />
                    );
                  })}
                  <circle cx="50" cy="50" r="6" fill="#000" />
                </svg>
                <div className="mt-4 text-center">
                  <div className="text-[10px] font-black text-emerald-400 tracking-widest">DEPLOYMENT TOKEN</div>
                  <div className="text-[8px] text-slate-600 font-mono">HASH: 77A-9X-9922</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Floating Minimap */}
        {showMinimap && (
          <div className="absolute bottom-16 right-8 w-64 h-40 bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-xl p-3 z-50 shadow-2xl overflow-hidden group">
            <div className="flex justify-between items-center mb-2">
              <span className="text-[9px] text-slate-500 font-black uppercase tracking-widest">Global View</span>
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            </div>
            <div className="relative w-full h-full bg-slate-950/50 rounded-lg border border-slate-800/50 overflow-hidden">
              {NODES.map(node => {
                const state = nodeStates[node.id];
                const isActive = activeNodes.has(node.id);
                
                let color = '#334155';
                if (isActive) color = '#3b82f6';
                else if (state === 'success') color = '#10b981';
                else if (state === 'failure') color = '#ef4444';
                
                return (
                  <div
                    key={node.id}
                    className="absolute rounded-full transition-all duration-500"
                    style={{
                      left: `${(node.col / 20) * 90 + 5}%`,
                      top: `${(node.row / 4) * 80 + 10}%`,
                      width: isActive ? '8px' : '4px',
                      height: isActive ? '8px' : '4px',
                      backgroundColor: color,
                      boxShadow: isActive ? `0 0 10px ${color}` : 'none',
                    }}
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* Log Console Overlay */}
        {showLogs && (
          <div className="absolute bottom-16 left-8 w-96 max-h-64 bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-xl overflow-hidden z-50 shadow-2xl flex flex-col transition-all">
            <div 
              className="px-4 py-2 bg-slate-800/50 border-b border-slate-700 flex items-center justify-between cursor-pointer group"
              onClick={() => setShowLogs(false)}
            >
              <div className="flex items-center gap-2">
                <Terminal className="w-3 h-3 text-sky-400" />
                <span className="text-[10px] text-slate-300 font-bold uppercase tracking-wider">Kernel Output</span>
              </div>
              <span className="text-slate-500 group-hover:text-slate-300 transition-colors">_</span>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2 font-mono text-[11px] custom-scrollbar">
              {narrativeLog.length === 0 && (
                <div className="text-slate-700 italic">Waiting for pipeline signal...</div>
              )}
              {narrativeLog.map((log, i) => {
                let color = 'text-slate-400';
                if (log.type === 'clean') color = 'text-emerald-400';
                else if (log.type === 'warning') color = 'text-amber-400';
                else if (log.type === 'critical') color = 'text-rose-400';
                
                return (
                  <div key={i} className="flex gap-3 leading-relaxed border-l-2 border-slate-800 pl-3">
                    <span className="text-slate-600 shrink-0 select-none">[{log.time}s]</span>
                    <span className={`${color} break-words`}>{log.text}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Narrative Ticker Bar */}
        <div className="absolute bottom-0 left-0 right-0 h-10 bg-slate-900/80 backdrop-blur border-t border-slate-800 flex items-center px-6 z-40">
          <div className="flex items-center gap-3 shrink-0 mr-4 border-r border-slate-800 pr-4">
            <div className={`w-2 h-2 rounded-full ${isRunning ? 'bg-sky-500 animate-pulse' : 'bg-slate-700'}`} />
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Stream</span>
          </div>
          <div className="flex-1 overflow-hidden">
            <div className="flex items-center gap-4 overflow-x-auto whitespace-nowrap scrollbar-hide py-1">
              {narrativeLog.length === 0 ? (
                <span className="text-[10px] text-slate-600 font-mono italic">INITIALIZING WORKSPACE... READY FOR TRIGGER.</span>
              ) : (
                narrativeLog.slice(-5).map((log, i) => (
                  <div key={i} className="flex items-center gap-3 animate-in slide-in-from-right-2 fade-in">
                    <span className={`text-[11px] font-mono font-bold ${
                      log.type === 'clean' ? 'text-emerald-400' : 
                      log.type === 'warning' ? 'text-amber-400' : 'text-rose-400'
                    }`}>
                      {log.text.toUpperCase()}
                    </span>
                    {i < 4 && i < narrativeLog.slice(-5).length - 1 && (
                      <span className="text-slate-800">|</span>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Toggles */}
        <div className="absolute top-6 right-6 flex flex-col gap-3 z-50">
          <button
            onClick={() => setShowMinimap(!showMinimap)}
            className={`p-2.5 rounded-xl border transition-all ${
              showMinimap ? 'bg-sky-500/10 border-sky-500/30 text-sky-400 shadow-lg shadow-sky-500/10' : 'bg-slate-900/90 border-slate-800 text-slate-500'
            }`}
            title="Toggle Minimap"
          >
            <MapIcon className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowLogs(!showLogs)}
            className={`p-2.5 rounded-xl border transition-all ${
              showLogs ? 'bg-sky-500/10 border-sky-500/30 text-sky-400 shadow-lg shadow-sky-500/10' : 'bg-slate-900/90 border-slate-800 text-slate-500'
            }`}
            title="Toggle Console"
          >
            <Terminal className="w-4 h-4" />
          </button>
        </div>
      </main>
    </div>
  );
};

export default PipelineStudio;
