
import React, { useState } from 'react';
import { GitBranch, Box, Activity, Layers, Terminal, ChevronRight, ChevronLeft, Sparkles, Cpu, Layout, Workflow, Film, LayoutGrid } from 'lucide-react';

interface SidebarProps {
  activeStudio: string;
  onSelect: (id: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeStudio, onSelect }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const items = [
    { id: 'home', label: 'Dashboard', icon: LayoutGrid },
    { id: 'definitive', label: 'Definitive Pro', icon: Sparkles },
    { id: 'enhanced', label: 'Enhanced v1.2', icon: Layout },
    { id: 'phase-state', label: 'Phase State v1.1', icon: Workflow },
    { id: 'cinema', label: 'Cinema Mode', icon: Film },
    { id: 'nano', label: 'Linear Nano', icon: Cpu },
    { id: 'fusion', label: 'Fusion Studio', icon: GitBranch },
    { id: 'microservices', label: 'Service Mesh', icon: Layers },
    { id: 'data', label: 'Data Lake', icon: Box },
    { id: 'security', label: 'SecOps Console', icon: Activity },
  ];

  return (
    <div className="relative flex h-full z-[100]">
      {/* Sidebar Content */}
      <div 
        className={`bg-[var(--card)] border-r border-[var(--border)] flex flex-col transition-all duration-300 ease-in-out ${
          isCollapsed ? 'w-0 overflow-hidden border-none' : 'w-64'
        }`}
      >
        <div className="p-8 border-b border-[var(--border)] flex items-center gap-4 shrink-0 whitespace-nowrap bg-[var(--sidebar)]/20">
          <div className="w-10 h-10 bg-[var(--primary)] rounded-xl flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(var(--primary),0.3)]">
            <Terminal className="text-[var(--primary-foreground)] w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-[var(--foreground)] tracking-tight">Pipeline OS</h1>
            <p className="text-[10px] text-[var(--muted-foreground)] font-mono font-bold uppercase tracking-widest opacity-60">Quantum Edition</p>
          </div>
        </div>

        <nav className="flex-1 p-6 space-y-2 overflow-y-auto no-scrollbar whitespace-nowrap">
          <div className="text-[10px] font-black text-[var(--muted-foreground)] uppercase px-4 mb-4 tracking-[0.25em] opacity-40">
            Workspaces
          </div>
          {items.map((item) => (
            <button
              key={item.id}
              onClick={() => onSelect(item.id)}
              className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all text-sm font-semibold ${
                activeStudio === item.id
                  ? 'bg-[var(--primary)]/15 text-[var(--primary)] border border-[var(--primary)]/30 shadow-[0_4px_20px_rgba(var(--primary),0.1)] translate-x-1'
                  : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--secondary)] border border-transparent'
              }`}
            >
              <item.icon className={`w-4 h-4 shrink-0 transition-transform ${activeStudio === item.id ? 'scale-110' : ''}`} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-6 border-t border-[var(--border)] shrink-0 whitespace-nowrap bg-[var(--sidebar)]/10">
          <div className="bg-[var(--background)] rounded-2xl p-4 border border-[var(--border)]/50 shadow-inner">
            <div className="flex justify-between items-center mb-2">
              <span className="text-[10px] font-black text-[var(--muted-foreground)] uppercase tracking-widest opacity-50">Pulse Rate</span>
              <span className="text-[10px] font-mono font-bold text-[var(--primary)]">4.2 GHz</span>
            </div>
            <div className="w-full bg-[var(--secondary)] h-1.5 rounded-full overflow-hidden shadow-sm">
              <div className="bg-[var(--primary)] h-full w-[42%] shadow-[0_0_12px_var(--primary)] transition-all duration-1000" />
            </div>
          </div>
        </div>
      </div>

      {/* Toggle Button */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className={`absolute top-1/2 -translate-y-1/2 transition-all duration-500 ease-in-out z-[110] flex items-center justify-center w-6 h-16 bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--primary)] hover:border-[var(--primary)] rounded-r-2xl shadow-2xl ${
          isCollapsed ? 'left-0' : 'left-64'
        }`}
      >
        {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>
    </div>
  );
};

export default Sidebar;
