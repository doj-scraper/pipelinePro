
import React, { useState } from 'react';
import PipelineStudioDefinitive from './components/PipelineStudioDefinitive';
import PipelineStudio from './components/PipelineStudio';
import PipelineStudioLinearNano from './components/PipelineStudioLinearNano';
import PipelineStudioEnhanced from './components/PipelineStudioEnhanced';
import PipelineStudioPhaseState from './components/PipelineStudioPhaseState';
import PipelineStudioCinemaMode from './components/PipelineStudioCinemaMode';
import LandingPage from './components/LandingPage';
import Sidebar from './components/Sidebar';
import { Layout } from 'lucide-react';

const App: React.FC = () => {
  const [activeStudio] = useState('home'); // Default starting studio
  const [currentStudio, setCurrentStudio] = useState(activeStudio);

  return (
    <div className="flex w-full h-screen bg-slate-950 overflow-hidden">
      <Sidebar activeStudio={currentStudio} onSelect={setCurrentStudio} />
      
      <main className="flex-1 relative overflow-hidden">
        {currentStudio === 'home' && <LandingPage onSelect={setCurrentStudio} />}
        {currentStudio === 'definitive' && <PipelineStudioDefinitive />}
        {currentStudio === 'nano' && <PipelineStudioLinearNano />}
        {currentStudio === 'enhanced' && <PipelineStudioEnhanced />}
        {currentStudio === 'phase-state' && <PipelineStudioPhaseState />}
        {currentStudio === 'cinema' && <PipelineStudioCinemaMode />}
        {currentStudio === 'fusion' && <PipelineStudio />}
        {![ 'home', 'definitive', 'nano', 'enhanced', 'phase-state', 'cinema', 'fusion' ].includes(currentStudio) && (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 space-y-4 bg-[#020617]">
            <Layout className="w-16 h-16 opacity-20" />
            <div className="text-center">
              <h2 className="text-xl font-bold text-slate-300">Workspace Pending</h2>
              <p className="text-sm">The {currentStudio} studio environment is being initialized.</p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
