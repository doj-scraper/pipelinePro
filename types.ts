
export type PhaseId = 'design' | 'code' | 'build' | 'qa' | 'release';

export interface Phase {
  id: PhaseId;
  name: string;
  color: string;
}

export type NodeRole = 'entry' | 'process' | 'exit' | 'gate' | 'recovery';
export type NodeType = 'default' | 'decision' | 'terminal';

export interface PipelineNode {
  id: number;
  phase: PhaseId;
  col: number;
  row: number;
  name: string;
  icon: string;
  role: NodeRole;
  type?: NodeType;
  intent?: string;
}

export interface Flow {
  from: number;
  to: number;
  label?: string;
  severity?: 'clean' | 'warning' | 'critical';
  narrative?: string;
  prob?: number;
  type?: 'fail';
}

export interface NarrativeItem {
  text: string;
  type: 'clean' | 'warning' | 'critical';
  time: string;
}

export type NodeState = 'idle' | 'active' | 'success' | 'failure';
