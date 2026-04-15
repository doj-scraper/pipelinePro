
import React, { useState, useEffect, useRef } from 'react';
import { Play, RotateCcw, Map, Terminal, Film, Gauge } from 'lucide-react';

const PipelineStudioCinemaMode: React.FC = () => {
  // State
  const [activeNodes, setActiveNodes] = useState<Set<number>>(new Set());
  const [nodeStates, setNodeStates] = useState<Record<number, string>>({});
  const [phaseMemory, setPhaseMemory] = useState<Record<string, string>>({});
  const [narrativeLog, setNarrativeLog] = useState<any[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [chaosMode, setChaosMode] = useState(false);
  const [cinemaMode, setCinemaMode] = useState(true); // Toggle between Tactical/Cinema
  const [showMinimap, setShowMinimap] = useState(true);
  const [showLogs, setShowLogs] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [systemLocked, setSystemLocked] = useState(false);

  // Refs
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<any>(null);
  const layoutCacheRef = useRef(new Map());
  const particlesRef = useRef<any[]>([]);
  const streamParticlesRef = useRef<any[]>([]);
  const starsRef = useRef<any[]>([]);
  const constellationRef = useRef<any[]>([]);
  const activeConnectorsRef = useRef<any[]>([]);
  const animationFrameRef = useRef<any>(null);
  const timeRef = useRef(0);
  const monitorWaveRef = useRef({ offset: 0 });
  const dragRef = useRef({ isDragging: false, startX: 0, startY: 0, scrollX: 0, scrollY: 0 });

  // Definitions
  const PHASES = [
    { id: 'design', name: 'Design', color: '#ec4899' },
    { id: 'code', name: 'Code', color: '#3b82f6' },
    { id: 'build', name: 'Build', color: '#10b981' },
    { id: 'qa', name: 'QA', color: '#f59e0b' },
    { id: 'release', name: 'Release', color: '#8b5cf6' }
  ];

  const NODES = [
    { id: 1, phase: 'design', col: 0, row: 1, name: 'Branching', icon: 'branch', role: 'entry' },
    { id: 2, phase: 'design', col: 1, row: 1, name: 'Commit', icon: 'commit', role: 'process' },
    { id: 3, phase: 'design', col: 2, row: 1, name: 'Pull Request', icon: 'pr', role: 'process' },
    { id: 25, phase: 'design', col: 3, row: 1, name: 'Design Gate', icon: 'gate', role: 'gate', type: 'decision' },
    { id: 4, phase: 'code', col: 4, row: 1, name: 'Lint', icon: 'lint', role: 'entry' },
    { id: 5, phase: 'code', col: 5, row: 1, name: 'Static Analysis', icon: 'static', role: 'process' },
    { id: 6, phase: 'code', col: 6, row: 1, name: 'Unit Tests', icon: 'unit', role: 'exit' },
    { id: 7, phase: 'code', col: 6, row: 2, name: 'Test Failure', icon: 'fail', role: 'recovery', type: 'decision' },
    { id: 18, phase: 'code', col: 7, row: 2, name: 'Feature Flag', icon: 'flag', role: 'recovery' },
    { id: 8, phase: 'build', col: 8, row: 0, name: 'Security Scan', icon: 'security', role: 'process' },
    { id: 9, phase: 'build', col: 8, row: 1, name: 'Build System', icon: 'build', role: 'entry' },
    { id: 10, phase: 'build', col: 9, row: 1, name: 'Compile', icon: 'compile', role: 'process' },
    { id: 12, phase: 'build', col: 10, row: 1, name: 'Cache', icon: 'cache', role: 'process' },
    { id: 11, phase: 'build', col: 11, row: 1, name: 'Package', icon: 'artifact', role: 'process' },
    { id: 13, phase: 'build', col: 12, row: 1, name: 'Container', icon: 'container', role: 'exit' },
    { id: 15, phase: 'qa', col: 13, row: 1, name: 'Test Env', icon: 'env', role: 'entry' },
    { id: 16, phase: 'qa', col: 14, row: 1, name: 'Rollout Sim', icon: 'rollout', role: 'process' },
    { id: 20, phase: 'qa', col: 15, row: 1, name: 'Logs', icon: 'logs', role: 'exit' },
    { id: 14, phase: 'release', col: 16, row: 1, name: 'Deploy', icon: 'deploy', role: 'entry' },
    { id: 22, phase: 'release', col: 17, row: 2, name: 'Broken Pipe', icon: 'broken', role: 'recovery', type: 'decision' },
    { id: 17, phase: 'release', col: 18, row: 2, name: 'Rollback', icon: 'rollback', role: 'recovery' },
    { id: 21, phase: 'release', col: 19, row: 2, name: 'Alert', icon: 'alert', role: 'recovery', type: 'decision' },
    { id: 19, phase: 'release', col: 17, row: 1, name: 'Monitor', icon: 'monitor', role: 'process' },
    { id: 24, phase: 'release', col: 18, row: 3, name: 'Data Pipeline', icon: 'data', role: 'process' },
    { id: 23, phase: 'release', col: 19, row: 1, name: 'Success', icon: 'success', role: 'exit', type: 'terminal' }
  ];

  const FLOWS = [
    { from: 1, to: 2 }, { from: 2, to: 3 }, { from: 3, to: 25 },
    { from: 25, to: 4, severity: 'clean', narrative: 'Design Approved' },
    { from: 25, to: 1, severity: 'warning', narrative: 'Design Rejected' },
    { from: 4, to: 5 }, { from: 5, to: 6 },
    { from: 6, to: 9, prob: 0.8, severity: 'clean', narrative: 'Tests Passed' },
    { from: 6, to: 7, prob: 0.2, type: 'fail', narrative: 'Tests Failed' },
    { from: 7, to: 4, severity: 'clean', narrative: 'Retrying Code' },
    { from: 7, to: 18, severity: 'warning', narrative: 'Waived via Flag' },
    { from: 18, to: 9, severity: 'warning' },
    { from: 8, to: 10 }, { from: 9, to: 8 }, { from: 9, to: 10 },
    { from: 10, to: 12 }, { from: 12, to: 11 }, { from: 11, to: 13 },
    { from: 13, to: 15, severity: 'clean', narrative: 'Build Successful' },
    { from: 15, to: 16 }, { from: 16, to: 20 },
    { from: 20, to: 14, severity: 'clean', narrative: 'QA Verified' },
    { from: 14, to: 19, prob: 0.8, severity: 'clean', narrative: 'Deploy Success' },
    { from: 14, to: 22, prob: 0.2, type: 'fail', narrative: 'Deploy Failed' },
    { from: 22, to: 17, severity: 'critical', narrative: 'Rolled Back' },
    { from: 22, to: 21, severity: 'critical', narrative: 'Escalated' },
    { from: 17, to: 21, narrative: 'System Unstable' },
    { from: 21, to: 14, severity: 'warning', narrative: 'Hotfix Deployed' },
    { from: 21, to: 1, severity: 'critical', narrative: 'Release Aborted' },
    { from: 19, to: 23, prob: 0.9 },
    { from: 19, to: 22, prob: 0.1, type: 'fail' },
    { from: 23, to: 24 }, { from: 24, to: 19 }
  ];

  const GRID_W = 140;
  const GRID_H = 160;

  const ICONS: Record<string, string> = {
    branch: "M7,6 L7,18 M7,6 C7,12 17,12 17,18 M7,6 A2,2 0 1,0 7,6 M17,18 A2,2 0 1,0 17,18",
    commit: "M5,4 h14 a2,2 0 0,1 2,2 v14 a2,2 0 0,1 -2,2 h-14 a2,2 0 0,1 -2,-2 v-14 a2,2 0 0,1 2,-2 M9,8 h6 M9,12 h6 M9,16 h4",
    pr: "M6,6 v12 M18,6 v12 M6,12 C9,12 12,9 12,6 h6",
    gate: "M8,3 h8 a2,2 0 0,1 2,2 v16 a2,2 0 0,1 -2,2 h-8 a2,2 0 0,1 -2,-2 v-16 a2,2 0 0,1 2,-2 M12,7 A1.5,1.5 0 1,0 12,7 M12,12 A1.5,1.5 0 1,0 12,12 M12,17 A1.5,1.5 0 1,0 12,17",
    lint: "M4,16 h16 a1,1 0 0,1 1,1 v2 a1,1 0 0,1 -1,1 h-16 a1,1 0 0,1 -1,-1 v-2 a1,1 0 0,1 1,-1 M14,4 L9,9 L11,11 L16,6",
    static: "M4,4 h16 a2,2 0 0,1 2,2 v16 a2,2 0 0,1 -2,2 h-16 a2,2 0 0,1 -2,-2 v-16 a2,2 0 0,1 2,-2 M9,9 v6 M15,9 v6",
    unit: "M9,3 h6 v5 C15,8 17,21 12,21 C7,21 9,8 9,8 Z",
    fail: "M12,12 A8,8 0 1,0 12,12 M10.5,12 L13.5,16 M13.5,12 L10.5,16",
    flag: "M3,7 h18 a5,5 0 0,1 0,10 h-18 M8,12 A3,3 0 1,0 8,12",
    security: "M12,3 L4,7 v5 C4,17 7.5,20.5 12,21 C16.5,20.5 20,17 20,12 v-5 Z M12,12 A3,3 0 1,0 12,12",
    build: "M12,22 v-10 M4,18 L12,22 L20,18 M4,18 v-8 L12,14 L20,10 v8 M12,12 L20,8 L12,4 L4,8 Z",
    compile: "M4,4 h7 a1,1 0 0,1 1,1 v7 a1,1 0 0,1 -1,1 h-7 a1,1 0 0,1 -1,-1 v-7 a1,1 0 0,1 1,-1 M13,13 h7 a1,1 0 0,1 1,1 v7 a1,1 0 0,1 -1,1 h-7 a1,1 0 0,1 -1,-1 v-7 a1,1 0 0,1 1,-1",
    cache: "M13,3 L4,14 h8 L11,21 L20,10 h-8 Z",
    artifact: "M12,3 L20,7.5 v9 L12,21 L4,16.5 v-9 Z",
    container: "M3,15 h18 a2,2 0 0,1 2,2 v4 a2,2 0 0,1 -2,2 h-18 a2,2 0 0,1 -2,-2 v-4 a2,2 0 0,1 2,-2 M5,9 h14 a1,1 0 0,1 1,1 v3 a1,1 0 0,1 -1,1 h-14 a1,1 0 0,1 -1,-1 v-3 a1,1 0 0,1 1,-1",
    env: "M4,3 h16 a2,2 0 0,1 2,2 v16 a2,2 0 0,1 -2,2 h-16 a2,2 0 0,1 -2,-2 v-16 a2,2 0 0,1 2,-2 M4,9 h16 M4,15 h16",
    rollout: "M3,10 h18 a2,2 0 0,1 2,2 v0 a2,2 0 0,1 -2,2 h-18 a2,2 0 0,1 -2,-2 v0 a2,2 0 0,1 2,-2 M3,12 h11",
    logs: "M4,4 h16 a2,2 0 0,1 2,2 v16 a2,2 0 0,1 -2,2 h-16 a2,2 0 0,1 -2,-2 v-16 a2,2 0 0,1 2,-2 M7,8 h7 M7,12 h10 M7,16 h4",
    deploy: "M22,2 L11,13 M22,2 L15,22 L11,13 L2,9 Z",
    monitor: "M3,3 h18 a2,2 0 0,1 2,2 v12 a2,2 0 0,1 -2,2 h-18 a2,2 0 0,1 -2,-2 v-12 a2,2 0 0,1 2,-2 M3,13 L8,9 L12,12 L17,7 L21,11",
    rollback: "M3,12 A9,9 0 1,0 6,5.5 M3,6 h4 M3,6 v4 M12,8 v4 l3,3",
    broken: "M4,4 h6 a1,1 0 0,1 1,1 v6 a1,1 0 0,1 -1,1 h-6 a1,1 0 0,1 -1,-1 v-6 a1,1 0 0,1 1,-1 M14,14 h6 a1,1 0 0,1 1,1 v6 a1,1 0 0,1 -1,1 h-6 a1,1 0 0,1 -1,-1 v-6 a1,1 0 0,1 1,-1 M12,12 L16,8",
    alert: "M12,3 L21,19 h-18 Z M12,9 v4 M12,16 h0.01",
    success: "M12,12 A9,9 0 1,0 12,12 M8,12 L11,15 L16,9",
    data: "M3,12 h18 M3,12 A2,2 0 1,0 3,12 M12,12 A2,2 0 1,0 12,12 M21,12 A2,2 0 1,0 21,12"
  };

  // Canvas animation (only in Cinema Mode)
  useEffect(() => {
    if (!cinemaMode) {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      initStars();
    };

    const initStars = () => {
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
      timeRef.current += 0.01;

      // Stars
      ctx.fillStyle = '#94a3b8';
      starsRef.current.forEach(s => {
        ctx.globalAlpha = s.alpha + Math.sin(timeRef.current + s.x) * 0.2;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Constellation
      const constellation = constellationRef.current.slice(-30);
      constellation.forEach((c, i) => {
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.size, 0, Math.PI * 2);
        ctx.fillStyle = c.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = c.color;
        ctx.fill();

        if (i > 0) {
          ctx.beginPath();
          ctx.moveTo(c.x, c.y);
          ctx.lineTo(constellation[i - 1].x, constellation[i - 1].y);
          ctx.strokeStyle = c.color;
          ctx.lineWidth = 0.5;
          ctx.globalAlpha = 0.2;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      });
      ctx.shadowBlur = 0;

      updateStreamParticles(ctx);
      updateOrbitals(ctx);
      updateMonitorWave(ctx);
      updateParticles(ctx);

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [cinemaMode]);

  // Layout cache
  useEffect(() => {
    const updateCache = () => {
      const newCache = new Map();
      NODES.forEach(node => {
        const el = document.getElementById(`node-${node.id}`);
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
    const viewport = viewportRef.current;
    if (viewport) resizeObserver.observe(viewport);

    return () => resizeObserver.disconnect();
  }, []);

  // Timer
  useEffect(() => {
    if (isRunning && !systemLocked) {
      timerRef.current = setInterval(() => {
        setElapsed(prev => prev + 0.1);
      }, 100);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isRunning, systemLocked]);

  const cubicBezier = (t: number, p0: number, p1: number, p2: number, p3: number) => {
    return Math.pow(1 - t, 3) * p0 + 3 * Math.pow(1 - t, 2) * t * p1 + 3 * (1 - t) * t * t * p2 + Math.pow(t, 3) * p3;
  };

  const updateStreamParticles = (ctx: CanvasRenderingContext2D) => {
    const streams = streamParticlesRef.current;

    // Spawn new particles based on active connectors
    activeConnectorsRef.current.forEach(conn => {
      // Significantly increased spawn rate for visible flow
      const spawnRate = conn.status === 'active' ? 0.8 : 0.2; 
      
      if (Math.random() < spawnRate) {
        const p1 = layoutCacheRef.current.get(conn.from);
        const p2 = layoutCacheRef.current.get(conn.to);
        if (p1 && p2) {
          streams.push({
            t: 0,
            speed: 0.01 + Math.random() * 0.01,
            p1, p2,
            color: conn.status === 'success' ? '#10b981' : '#3b82f6',
            size: Math.random() * 2 + 1.5, // Slightly larger particles
          });
        }
      }
    });

    for (let i = streams.length - 1; i >= 0; i--) {
      const p = streams[i];
      p.t += p.speed;

      if (p.t >= 1) {
        streams.splice(i, 1);
        continue;
      }

      const cp1x = p.p1.x + (p.p2.x - p.p1.x) / 2;
      const cp1y = p.p1.y;
      const cp2x = p.p1.x + (p.p2.x - p.p1.x) / 2;
      const cp2y = p.p2.y;

      const x = cubicBezier(p.t, p.p1.x, cp1x, cp2x, p.p2.x);
      const y = cubicBezier(p.t, p.p1.y, cp1y, cp2y, p.p2.y);

      ctx.beginPath();
      ctx.shadowBlur = 5; // Add glow effect
      ctx.shadowColor = p.color;
      ctx.fillStyle = p.color;
      ctx.arc(x, y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0; // Reset
    }
  };

  const updateOrbitals = (ctx: CanvasRenderingContext2D) => {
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
  };

  const updateMonitorWave = (ctx: CanvasRenderingContext2D) => {
    const isActive = activeNodes.has(19) || nodeStates[19] === 'success';
    if (!isActive) return;

    const pos = layoutCacheRef.current.get(19);
    if (!pos) return;

    monitorWaveRef.current.offset += 0.15;

    ctx.beginPath();
    ctx.lineWidth = 2;
    ctx.strokeStyle = activeNodes.has(19) ? '#3b82f6' : '#10b981';

    const width = 40;
    const startX = pos.x - 20;

    for (let i = 0; i <= width; i += 2) {
      const x = startX + i;
      const y = pos.y + Math.sin((i * 0.2) + monitorWaveRef.current.offset) * 6 * Math.sin(monitorWaveRef.current.offset * 0.5);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  };

  const updateParticles = (ctx: CanvasRenderingContext2D) => {
    const particles = particlesRef.current;

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.02;

      p.vx *= 0.92;
      p.vy *= 0.92;

      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }

      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  };

  const spawnExplosion = (nodeId: number, type: string) => {
    if (!cinemaMode) return;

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
  };

  const addConstellationPoint = (type: string) => {
    if (!cinemaMode || !canvasRef.current) return;
    const x = Math.random() * canvasRef.current.width;
    const y = Math.random() * canvasRef.current.height;
    const color = type === 'success' ? '#10b981' : type === 'failure' ? '#ef4444' : '#3b82f6';
    constellationRef.current.push({ x, y, color, size: Math.random() * 3 + 2 });
  };

  const activateNode = async (id: number) => {
    if (systemLocked) return;

    const node = NODES.find(n => n.id === id);
    if (!node) return;

    setActiveNodes(new Set([id]));
    setNodeStates(prev => ({ ...prev, [id]: 'active' }));

    await new Promise(resolve => setTimeout(resolve, 800));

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
        setNodeStates(prev => ({ ...prev, [id]: status }));
        setActiveNodes(new Set());

        spawnExplosion(id, status === 'failure' ? 'failure' : 'success');
        addConstellationPoint(status === 'failure' ? 'failure' : 'success');

        await new Promise(resolve => setTimeout(resolve, 400));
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

    const failPath = outgoing.find(f => (f as any).type === 'fail');
    const passPath = outgoing.find(f => !(f as any).type || (f as any).type !== 'fail');

    let nextFlow = null;
    let status = 'success';

    if (chaosMode && failPath && Math.random() < ((failPath as any).prob || 0.2)) {
      status = 'failure';
      nextFlow = failPath;
      setPhaseMemory(prev => ({ ...prev, [node.phase]: 'critical' }));
    } else if (passPath) {
      nextFlow = passPath;
      if ((passPath as any).severity === 'warning') {
        setPhaseMemory(prev => ({ ...prev, [node.phase]: 'warning' }));
      }
    }

    setNodeStates(prev => ({ ...prev, [id]: status }));
    setActiveNodes(new Set());

    spawnExplosion(id, status);
    addConstellationPoint(status);

    if (nextFlow) {
      activeConnectorsRef.current.push({
        from: id,
        to: (nextFlow as any).to,
        status: 'active'
      });

      if ((nextFlow as any).narrative) {
        addNarrative((nextFlow as any).narrative, (nextFlow as any).severity || 'clean');
      }

      await new Promise(resolve => setTimeout(resolve, 600));

      const conn = activeConnectorsRef.current.find(c => c.from === id && c.to === (nextFlow as any).to);
      if (conn) conn.status = 'success';

      activateNode((nextFlow as any).to);
    }
  };

  const addNarrative = (text: string, type: string) => {
    setNarrativeLog(prev => [...prev, { text, type, time: elapsed.toFixed(1) }]);
  };

  const startPipeline = () => {
    reset();
    setIsRunning(true);
    activateNode(1);
  };

  const reset = () => {
    setActiveNodes(new Set());
    setNodeStates({});
    setPhaseMemory({});
    setNarrativeLog([]);
    setIsRunning(false);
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
    if (viewportRef.current) {
      viewportRef.current.scrollLeft = dragRef.current.scrollX - dx;
      viewportRef.current.scrollTop = dragRef.current.scrollY - dy;
    }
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

  return (
    <div className="w-full h-screen bg-slate-950 flex flex-col overflow-hidden">
      {/* Canvas Layer - Only visible in Cinema Mode */}
      {cinemaMode && (
        <canvas
          ref={canvasRef}
          className="absolute inset-0 pointer-events-none"
          style={{ zIndex: 1 }}
        />
      )}

      {/* Header */}
      <header className="h-16 bg-slate-900/95 border-b border-slate-700 flex items-center justify-between px-6 z-50 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-bold text-slate-100">Pipeline Studio</h1>
          <span className="bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xs font-bold px-2 py-0.5 rounded">
            CINEMA MODE
          </span>
        </div>

        <div className="flex items-center gap-4">
          {/* Mode Toggle - Prominent */}
          <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-lg p-1">
            <button
              onClick={() => setCinemaMode(false)}
              className={`px-3 py-1.5 rounded text-xs font-semibold transition-all flex items-center gap-2 ${
                !cinemaMode
                  ? 'bg-slate-700 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-300'
              }`}
            >
              <Gauge className="w-3 h-3" />
              Tactical
            </button>
            <button
              onClick={() => setCinemaMode(true)}
              className={`px-3 py-1.5 rounded text-xs font-semibold transition-all flex items-center gap-2 ${
                cinemaMode
                  ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-slate-300'
              }`}
            >
              <Film className="w-3 h-3" />
              Cinema
            </button>
          </div>

          <div className="text-xs font-mono text-slate-400">
            <span className="text-slate-500">STATUS:</span>
            <span className="text-sky-400 ml-2 font-bold">
              {systemLocked ? 'COMPLETE' : isRunning ? 'RUNNING' : 'IDLE'}
            </span>
          </div>
          <div className="text-xs font-mono text-sky-400">{elapsed.toFixed(1)}s</div>

          <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              checked={chaosMode}
              onChange={(e) => setChaosMode(e.target.checked)}
              className="w-3 h-3"
            />
            Chaos
          </label>

          <button
            onClick={reset}
            className="px-3 py-1.5 bg-transparent border border-slate-600 text-slate-300 rounded text-xs hover:border-sky-500 hover:text-sky-400 transition-all"
          >
            <RotateCcw className="w-3 h-3" />
          </button>

          <button
            onClick={startPipeline}
            disabled={isRunning}
            className="px-4 py-1.5 bg-sky-600 text-white rounded text-xs font-semibold hover:bg-sky-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
          >
            <Play className="w-3 h-3" />
            Run Pipeline
          </button>
        </div>
      </header>

      {/* Main Canvas */}
      <main className="flex-1 relative overflow-hidden" style={{ zIndex: 5 }}>
        <div
          ref={viewportRef}
          className="w-full h-full overflow-auto cursor-grab"
          style={{ scrollbarWidth: 'thin' }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          <div
            className="relative"
            style={{
              width: '3000px',
              height: '800px',
              backgroundImage: 'radial-gradient(circle, #1e293b 1px, transparent 1px)',
              backgroundSize: '20px 20px'
            }}
          >
            {/* Phase Bands */}
            {PHASES.map(phase => {
              const bounds = getPhaseBounds(phase.id);
              if (!bounds) return null;

              const isActive = NODES.some(n => n.phase === phase.id && activeNodes.has(n.id));

              return (
                <div
                  key={phase.id}
                  className="absolute top-0 bottom-0 transition-all duration-500"
                  style={{
                    left: bounds.x,
                    width: bounds.width,
                    background: isActive ? `linear-gradient(to bottom, ${phase.color}15, transparent)` : 'transparent',
                    borderLeft: `1px solid ${phase.color}30`,
                    borderRight: `1px solid ${phase.color}30`
                  }}
                >
                  <div
                    className="absolute top-4 left-4 text-xs font-bold uppercase tracking-wider opacity-30"
                    style={{ color: phase.color }}
                  >
                    {phase.name}
                  </div>

                  {isActive && (
                    <div
                      className="absolute top-0 left-0 right-0 h-0.5"
                      style={{
                        background: phase.color,
                        boxShadow: `0 0 10px ${phase.color}`
                      }}
                    />
                  )}
                </div>
              );
            })}

            {/* SVG Connectors - Only in Tactical Mode */}
            {!cinemaMode && (
              <svg className="absolute inset-0 pointer-events-none" style={{ zIndex: 1 }}>
                {FLOWS.map((flow, i) => {
                  const fromNode = NODES.find(n => n.id === flow.from);
                  const toNode = (NODES.find(n => n.id === (flow as any).to));
                  if (!fromNode || !toNode) return null;

                  const x1 = fromNode.col * GRID_W + 50;
                  const y1 = fromNode.row * GRID_H + 50;
                  const x2 = toNode.col * GRID_W + 50;
                  const y2 = toNode.row * GRID_H + 50;

                  const dx = Math.abs(x2 - x1) * 0.5;
                  const path = `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`;

                  const isActive = nodeStates[flow.from] === 'active' ||
                    (nodeStates[flow.from] && !activeNodes.has(flow.from) &&
                      activeNodes.has((flow as any).to));

                  let strokeColor = '#475569';
                  if (nodeStates[flow.from] === 'failure' || (flow as any).severity === 'critical') {
                    strokeColor = '#ef4444';
                  } else if (nodeStates[flow.from] === 'success') {
                    strokeColor = '#10b981';
                  } else if ((flow as any).severity === 'warning') {
                    strokeColor = '#f59e0b';
                  }

                  return (
                    <path
                      key={i}
                      d={path}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={isActive ? 3 : 2}
                      opacity={isActive ? 1 : 0.4}
                      strokeDasharray={isActive ? "6" : "0"}
                    />
                  );
                })}
              </svg>
            )}

            {/* Nodes */}
            {NODES.map(node => {
              const x = node.col * GRID_W;
              const y = node.row * GRID_H;
              const state = nodeStates[node.id];
              const isActive = activeNodes.has(node.id);

              let borderColor = '#334155';
              let bgColor = '#1e293b';
              let glowColor = 'transparent';

              if (isActive) {
                borderColor = '#3b82f6';
                glowColor = 'rgba(59, 130, 246, 0.4)';
              } else if (state === 'success') {
                borderColor = '#10b981';
                bgColor = 'rgba(16, 185, 129, 0.05)';
              } else if (state === 'failure') {
                borderColor = '#ef4444';
                bgColor = 'rgba(239, 68, 68, 0.05)';
              }

              return (
                <div
                  key={node.id}
                  id={`node-${node.id}`}
                  className="node absolute flex flex-col items-center justify-center cursor-pointer transition-all duration-300 rounded-xl z-10"
                  style={{
                    left: x,
                    top: y,
                    width: '100px',
                    height: '100px',
                    backgroundColor: bgColor,
                    border: `2px solid ${borderColor}`,
                    boxShadow: `0 4px 6px rgba(0,0,0,0.3), 0 0 20px ${glowColor}`,
                    transform: isActive ? 'scale(1.05)' : 'scale(1)',
                  }}
                  onClick={() => !systemLocked && activateNode(node.id)}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.transform = 'translateY(-4px)';
                      e.currentTarget.style.borderColor = '#94a3b8';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.borderColor = borderColor;
                    }
                  }}
                >
                  <svg
                    width="48"
                    height="48"
                    viewBox="0 0 24 24"
                    className="mb-2"
                    style={{
                      stroke: isActive
                        ? '#3b82f6'
                        : state === 'success'
                        ? '#10b981'
                        : state === 'failure'
                        ? '#ef4444'
                        : '#475569',
                      fill: 'none',
                      strokeWidth: 1.5,
                      strokeLinecap: 'round',
                      strokeLinejoin: 'round',
                      filter: isActive ? 'drop-shadow(0 0 5px #3b82f6)' : 'none',
                    }}
                  >
                    <path d={ICONS[node.icon]} />
                  </svg>

                  <div
                    className="text-[10px] font-semibold uppercase text-center max-w-[90%]"
                    style={{ color: isActive ? '#3b82f6' : '#94a3b8' }}
                  >
                    {node.name}
                  </div>

                  {node.role === 'gate' && (
                    <div
                      className="absolute -top-1 -right-1 w-2 h-2 rounded-full"
                      style={{ backgroundColor: '#f43f5e' }}
                    />
                  )}
                </div>
              );
            })}

            {/* Artifact Memory */}
            <div
              className="absolute transition-all duration-500"
              style={{
                left: '2700px',
                top: '500px',
                width: '140px',
                height: '140px',
                opacity: systemLocked ? 1 : 0.3,
                transform: systemLocked ? 'scale(1.1)' : 'scale(1)',
                zIndex: systemLocked ? 100 : 10
              }}
            >
              <svg viewBox="0 0 100 100">
                {['design', 'code', 'build', 'qa', 'release'].map((phase, i) => {
                  const angles = [
                    'M50 50 L50 5 L93 35 Z',
                    'M50 50 L93 35 L78 88 Z',
                    'M50 50 L78 88 L22 88 Z',
                    'M50 50 L22 88 L7 35 Z',
                    'M50 50 L7 35 L50 5 Z'
                  ];

                  const phaseState = phaseMemory[phase] || 'clean';
                  let fill = '#1e293b';
                  let stroke = '#334155';
                  let filter = 'none';

                  if (phaseState === 'clean') {
                    fill = '#10b981';
                    stroke = '#10b981';
                    filter = 'drop-shadow(0 0 8px #10b981)';
                  } else if (phaseState === 'warning') {
                    fill = '#f59e0b';
                    stroke = '#f59e0b';
                    filter = 'drop-shadow(0 0 8px #f59e0b)';
                  } else if (phaseState === 'critical') {
                    fill = '#ef4444';
                    stroke = '#ef4444';
                    filter = 'drop-shadow(0 0 8px #ef4444)';
                  }

                  return (
                    <path
                      key={phase}
                      d={angles[i]}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth="1"
                      style={{ filter }}
                    />
                  );
                })}
                <circle cx="50" cy="50" r="8" fill="#000" stroke="#334155" strokeWidth="1" />
              </svg>
            </div>
          </div>
        </div>

        {/* Minimap */}
        {showMinimap && (
          <div className="absolute bottom-5 right-5 w-60 h-36 bg-slate-900/95 border border-slate-700 rounded-lg p-2.5 z-50 shadow-2xl backdrop-blur-sm">
            <div className="text-[10px] text-slate-500 font-bold uppercase mb-2">
              Pipeline Map
            </div>
            <div className="relative w-full h-full">
              {NODES.map(node => {
                const state = nodeStates[node.id];
                const isActive = activeNodes.has(node.id);

                let color = '#475569';
                if (isActive) color = '#3b82f6';
                else if (state === 'success') color = '#10b981';
                else if (state === 'failure') color = '#ef4444';

                return (
                  <div
                    key={node.id}
                    className="absolute rounded-full transition-all"
                    style={{
                      left: `${(node.col / 20) * 100}%`,
                      top: `${(node.row / 4) * 100}%`,
                      width: isActive ? '8px' : '6px',
                      height: isActive ? '8px' : '6px',
                      backgroundColor: color,
                      boxShadow: isActive ? `0 0 8px ${color}` : 'none',
                      transform: isActive ? 'scale(1.5)' : 'scale(1)'
                    }}
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* Log Console */}
        {showLogs && (
          <div className="absolute bottom-5 left-5 w-80 max-h-52 bg-slate-900/90 border border-slate-700 rounded-lg overflow-hidden z-50 shadow-2xl flex flex-col backdrop-blur-sm">
            <div
              className="px-3 py-2 bg-slate-800 border-b border-slate-700 text-slate-400 text-xs font-bold uppercase flex justify-between cursor-pointer"
              onClick={() => setShowLogs(false)}
            >
              <span>System Logs</span>
              <span>_</span>
            </div>
            <div className="flex-1 overflow-y-auto p-2.5 space-y-1 font-mono text-[11px]">
              {narrativeLog.map((log, i) => {
                let color = '#94a3b8';
                if (log.type === 'clean') color = '#10b981';
                else if (log.type === 'warning') color = '#f59e0b';
                else if (log.type === 'critical') color = '#ef4444';

                return (
                  <div key={i} className="opacity-80" style={{ color }}>
                    <span className="text-slate-600">[{log.time}s]</span> {log.text}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Narrative Strip */}
        <div className="absolute bottom-0 left-0 right-0 h-10 bg-black border-t border-slate-700 flex items-center px-5 z-40 font-mono text-xs">
          {narrativeLog.length === 0 ? (
            <span className="text-slate-500">WAITING FOR EXECUTION...</span>
          ) : (
            <div className="flex items-center gap-2 overflow-x-auto">
              {narrativeLog.map((log, i) => {
                let color = '#94a3b8';
                if (log.type === 'clean') color = '#10b981';
                else if (log.type === 'warning') color = '#f59e0b';
                else if (log.type === 'critical') color = '#ef4444';

                return (
                  <React.Fragment key={i}>
                    <span style={{ color }}>{log.text}</span>
                    {i < narrativeLog.length - 1 && (
                      <span className="text-slate-700">→</span>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          )}
        </div>

        {/* Toggle Controls */}
        <div className="absolute top-5 right-5 flex gap-2 z-50">
          <button
            onClick={() => setShowMinimap(!showMinimap)}
            className="p-2 bg-slate-800/90 border border-slate-700 text-slate-400 hover:text-slate-200 hover:border-slate-500 rounded transition-all"
            title="Toggle Minimap"
          >
            <Map className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowLogs(!showLogs)}
            className="p-2 bg-slate-800/90 border border-slate-700 text-slate-400 hover:text-slate-200 hover:border-slate-500 rounded transition-all"
            title="Toggle Logs"
          >
            <Terminal className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Indicator Badge */}
        <div className="absolute top-5 left-5 z-50">
          <div className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider ${
            cinemaMode
              ? 'bg-gradient-to-r from-purple-600/20 to-pink-600/20 border-2 border-purple-500/50 text-purple-300'
              : 'bg-slate-800/90 border-2 border-slate-600 text-slate-400'
          }`}>
            {cinemaMode ? '🎬 Cinema Mode' : '📊 Tactical Mode'}
          </div>
        </div>
      </main>
    </div>
  );
};

export default PipelineStudioCinemaMode;
