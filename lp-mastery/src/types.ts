export type MascotState = "NEUTRAL" | "SUCCESS" | "ERROR";

export type StationState = "LOCKED" | "UNLOCKED" | "IN_PROGRESS" | "COMPLETED";

export interface UserProfile {
  id: string;
  username: string;
  xp_total: number;
  daily_xp_target: number;
  daily_xp_current: number;
  streak_days: number;
  userRole?: string;
  targetLevel?: string;
  lives?: number;
}

export interface StationProgress {
  stationId: string;
  state: StationState;
}

export interface TerritoryProgress {
  territoryId: string;
  stationsProgress: { [stationId: string]: StationState };
}

export interface LeadershipPrinciple {
  id: string; // e.g., "LP-01" to "LP-16"
  name: string;
  translatedName: string;
  isUnlocked: boolean;
  icon: string;
  color: string;
  coordinates: { x: number; y: number }; // Percentage position on the visual map
  description: string;
}

export interface Station {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  icon: string;
  xp: number;
  estimatedMinutes: number;
}
