export type Status = 'active' | 'completed' | 'abandoned' | 'unsorted' | 'maintenance' | 'backlog';
export interface ScopeEvent { date: string; type: 'feature' | 'requirement' | 'dependency'; title: string; reason: string }
export interface Project {
  id: string; name: string; status: Status; statusLabel?: string; parts?: string[]; description: string;
  originalObjective: string; currentObjective: string;
  /** false until the original scope has been written down */
  historyTracked: boolean;
  initialScope: string[];
  events: ScopeEvent[];
  backlog?: string[];
  /** original scope and later growth in prose, for projects without a tracked history */
  scopeNote?: string; growth?: string;
  /** subjective scope creep out of 10, null when there is no honest baseline */
  estimate?: number | null;
  link?: string;
}
/** Added items as a percentage of the initial items. null means unknown, not zero. */
export function scopeIndex(p: Project): number | null {
  if (!p.historyTracked || p.initialScope.length === 0) return null;
  return Math.round((p.events.length / p.initialScope.length) * 100);
}
/** 0-100 for colour and size: the estimate if there is one, else the measured index. */
export function creep(p: Project): number | null {
  return p.estimate != null ? p.estimate * 10 : scopeIndex(p);
}
