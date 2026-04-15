
import { Phase, PipelineNode, Flow } from './types';

export const PHASES: Phase[] = [
  { id: 'design', name: 'Design', color: '#ec4899' },
  { id: 'code', name: 'Code', color: '#3b82f6' },
  { id: 'build', name: 'Build', color: '#10b981' },
  { id: 'qa', name: 'QA', color: '#f59e0b' },
  { id: 'release', name: 'Release', color: '#8b5cf6' }
];

export const NODES: PipelineNode[] = [
  // DESIGN
  { id: 1, phase: 'design', col: 0, row: 1, name: 'Branching', icon: 'branch', role: 'entry' },
  { id: 2, phase: 'design', col: 1, row: 1, name: 'Commit', icon: 'commit', role: 'process' },
  { id: 3, phase: 'design', col: 2, row: 1, name: 'Pull Request', icon: 'pr', role: 'process' },
  { id: 25, phase: 'design', col: 3, row: 1, name: 'Design Gate', icon: 'gate', role: 'gate', type: 'decision', intent: 'Quality Control' },

  // CODE
  { id: 4, phase: 'code', col: 4, row: 1, name: 'Lint', icon: 'lint', role: 'entry' },
  { id: 5, phase: 'code', col: 5, row: 1, name: 'Static Analysis', icon: 'static', role: 'process' },
  { id: 6, phase: 'code', col: 6, row: 1, name: 'Unit Tests', icon: 'unit', role: 'exit' },
  { id: 7, phase: 'code', col: 6, row: 2, name: 'Test Failure', icon: 'fail', role: 'recovery', type: 'decision', intent: 'Risk Acceptance' },
  { id: 18, phase: 'code', col: 7, row: 2, name: 'Feature Flag', icon: 'flag', role: 'recovery' },

  // BUILD
  { id: 8, phase: 'build', col: 8, row: 0, name: 'Security Scan', icon: 'security', role: 'process' },
  { id: 9, phase: 'build', col: 8, row: 1, name: 'Build System', icon: 'build', role: 'entry' },
  { id: 10, phase: 'build', col: 9, row: 1, name: 'Compile', icon: 'compile', role: 'process' },
  { id: 12, phase: 'build', col: 10, row: 1, name: 'Cache', icon: 'cache', role: 'process' },
  { id: 11, phase: 'build', col: 11, row: 1, name: 'Package', icon: 'artifact', role: 'process' },
  { id: 13, phase: 'build', col: 12, row: 1, name: 'Container', icon: 'container', role: 'exit' },

  // QA
  { id: 15, phase: 'qa', col: 13, row: 1, name: 'Test Env', icon: 'env', role: 'entry' },
  { id: 16, phase: 'qa', col: 14, row: 1, name: 'Rollout Sim', icon: 'rollout', role: 'process' },
  { id: 20, phase: 'qa', col: 15, row: 1, name: 'Logs', icon: 'logs', role: 'exit' },

  // RELEASE
  { id: 14, phase: 'release', col: 16, row: 1, name: 'Deploy', icon: 'deploy', role: 'entry' },
  { id: 22, phase: 'release', col: 17, row: 2, name: 'Broken Pipe', icon: 'broken', role: 'recovery', type: 'decision', intent: 'Incident Response' },
  { id: 17, phase: 'release', col: 18, row: 2, name: 'Rollback', icon: 'rollback', role: 'recovery' },
  { id: 21, phase: 'release', col: 19, row: 2, name: 'Alert', icon: 'alert', role: 'recovery', type: 'decision', intent: 'Incident Response' },
  { id: 19, phase: 'release', col: 17, row: 1, name: 'Monitor', icon: 'monitor', role: 'process' },
  { id: 24, phase: 'release', col: 18, row: 3, name: 'Data Pipeline', icon: 'data', role: 'process' },
  { id: 23, phase: 'release', col: 19, row: 1, name: 'Success', icon: 'success', role: 'exit', type: 'terminal' }
];

export const FLOWS: Flow[] = [
  { from: 1, to: 2 }, { from: 2, to: 3 }, { from: 3, to: 25 },
  { from: 25, to: 4, label: 'Approve', severity: 'clean', narrative: 'Design Approved' },
  { from: 25, to: 1, label: 'Reject', severity: 'warning', narrative: 'Design Rejected (Loop)' },
  { from: 4, to: 5 }, { from: 5, to: 6 },
  { from: 6, to: 9, prob: 0.8, severity: 'clean', narrative: 'Tests Passed' },
  { from: 6, to: 7, prob: 0.2, type: 'fail', narrative: 'Tests Failed' },
  { from: 7, to: 4, label: 'Retry', severity: 'clean', narrative: 'Retrying Code' },
  { from: 7, to: 18, label: 'Waive', severity: 'warning', narrative: 'Waived via Flag' },
  { from: 18, to: 9, severity: 'warning' },
  { from: 8, to: 10 },
  { from: 9, to: 8 }, { from: 9, to: 10 },
  { from: 10, to: 12 }, { from: 12, to: 11 }, { from: 11, to: 13 },
  { from: 13, to: 15, severity: 'clean', narrative: 'Build Successful' },
  { from: 15, to: 16 }, { from: 16, to: 20 },
  { from: 20, to: 14, severity: 'clean', narrative: 'QA Verified' },
  { from: 14, to: 19, prob: 0.8, severity: 'clean', narrative: 'Deploy Success' },
  { from: 14, to: 22, prob: 0.2, type: 'fail', narrative: 'Deploy Failed' },
  { from: 22, to: 17, label: 'Rollback', severity: 'critical', narrative: 'Rolled Back' },
  { from: 22, to: 21, label: 'Escalate', severity: 'critical', narrative: 'Escalated' },
  { from: 17, to: 21, narrative: 'System Unstable' },
  { from: 21, to: 14, label: 'Hotfix', severity: 'warning', narrative: 'Hotfix Deployed' },
  { from: 21, to: 1, label: 'Abort', severity: 'critical', narrative: 'Release Aborted' },
  { from: 19, to: 23, prob: 0.9 },
  { from: 19, to: 22, prob: 0.1, type: 'fail' },
  { from: 23, to: 24 }, { from: 24, to: 19 }
];

export const ICONS: Record<string, string> = {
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

export const GRID_W = 140;
export const GRID_H = 160;
