
import React from 'react';
import { Sparkles, Layout, Workflow, Film, Cpu, GitBranch, Layers, Box, Activity } from 'lucide-react';

interface LandingPageProps {
  onSelect: (id: string) => void;
}

const ENGINES = [
  { id: 'definitive', title: 'Definitive Pro', description: 'The ultimate CI/CD state machine visualizer with advanced controls.', icon: Sparkles, color: 'from-sky-500 to-indigo-500' },
  { id: 'enhanced', title: 'Enhanced v1.2', description: 'A refined visualization experience with smooth transitions.', icon: Layout, color: 'from-purple-500 to-pink-500' },
  { id: 'phase-state', title: 'Phase State v1.1', description: 'Track phase transitions and state memory in real-time.', icon: Workflow, color: 'from-emerald-500 to-teal-500' },
  { id: 'cinema', title: 'Cinema Mode', description: 'Immersive visualization with particle effects and orbital dynamics.', icon: Film, color: 'from-amber-500 to-orange-500' },
  { id: 'nano', title: 'Linear Nano', description: 'Minimalist linear pipeline view for quick status checks.', icon: Cpu, color: 'from-blue-500 to-cyan-500' },
  { id: 'fusion', title: 'Fusion Studio', description: 'The classic fusion view combining multiple paradigms.', icon: GitBranch, color: 'from-rose-500 to-red-500' },
  { id: 'microservices', title: 'Service Mesh', description: 'Visualize service-to-service communication topology.', icon: Layers, color: 'from-slate-500 to-slate-700' },
  { id: 'data', title: 'Data Lake', description: 'Monitor data ingestion and processing pipelines.', icon: Box, color: 'from-violet-500 to-purple-500' },
  { id: 'security', title: 'SecOps Console', description: 'Real-time security threat monitoring and response.', icon: Activity, color: 'from-green-500 to-emerald-700' },
];

const LandingPage: React.FC<LandingPageProps> = ({ onSelect }) => {
  return (
    <div className="w-full h-full bg-[#020617] overflow-y-auto p-8 md:p-12 font-sans">
      <div className="max-w-7xl mx-auto">
        <header className="mb-16 text-center space-y-4 animate-in fade-in slide-in-from-top-4 duration-700">
          <div className="inline-flex items-center justify-center p-3 bg-slate-900 rounded-2xl mb-4 border border-slate-800 shadow-xl">
             <div className="w-3 h-3 rounded-full bg-red-500 mr-2 animate-pulse" />
             <div className="w-3 h-3 rounded-full bg-yellow-500 mr-2 animate-pulse delay-75" />
             <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse delay-150" />
          </div>
          <h1 className="text-5xl md:text-6xl font-black text-slate-100 tracking-tighter">
            Pipeline OS <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 via-purple-400 to-pink-400">Quantum</span>
          </h1>
          <p className="text-slate-400 text-lg md:text-xl max-w-2xl mx-auto font-medium leading-relaxed">
            Select a visualization engine to initialize your workspace environment.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-200 fill-mode-backwards">
          {ENGINES.map((engine, idx) => (
            <button
              key={engine.id}
              onClick={() => onSelect(engine.id)}
              className="group relative bg-[#0f172a] border border-slate-800 rounded-3xl p-8 text-left hover:border-slate-600 transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl overflow-hidden flex flex-col h-[280px]"
              style={{ animationDelay: `${idx * 50}ms` }}
            >
              <div className={`absolute top-0 right-0 w-48 h-48 bg-gradient-to-br ${engine.color} opacity-[0.08] blur-3xl rounded-full group-hover:opacity-20 transition-opacity duration-500 -mr-10 -mt-10`} />
              
              <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${engine.color} flex items-center justify-center mb-auto shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                <engine.icon className="w-7 h-7 text-white" />
              </div>
              
              <div className="relative z-10">
                <h3 className="text-2xl font-bold text-slate-100 mb-3 group-hover:text-white transition-colors tracking-tight">
                  {engine.title}
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed font-medium">
                  {engine.description}
                </p>
              </div>
              
              <div className="absolute bottom-8 right-8 w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 group-hover:translate-x-0 translate-x-4 border border-slate-700 shadow-lg">
                <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default LandingPage;
