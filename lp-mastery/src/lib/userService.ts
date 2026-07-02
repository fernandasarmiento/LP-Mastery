import { UserProfile, StationState } from "../types";

const USER_KEY = "mvp_user_profile";
const STATIONS_PROGRESS_KEY = "mvp_stations_progress";
const TERRITORIES_PROGRESS_KEY = "mvp_territories_progress";

// Safe UUID generator
function generateUUID(): string {
  return "usr_" + Math.random().toString(36).substr(2, 9);
}

// Retrieve or initialize user profile
export function getOrCreateUserProfile(): UserProfile {
  const stored = localStorage.getItem(USER_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (parsed && typeof parsed.lives === "undefined") {
        parsed.lives = 3;
        saveUserProfile(parsed);
      }
      return parsed;
    } catch {
      // If corrupted, reinitialize
    }
  }

  const defaultUser: UserProfile = {
    id: generateUUID(),
    username: "Candidate_Alpha",
    xp_total: 0,
    daily_xp_target: 100,
    daily_xp_current: 0,
    streak_days: 7, // Initial default shown in designs
    userRole: "Software Engineer",
    targetLevel: "L6",
    lives: 3,
  };

  saveUserProfile(defaultUser);
  return defaultUser;
}

// Save user profile
export function saveUserProfile(profile: UserProfile): void {
  localStorage.setItem(USER_KEY, JSON.stringify(profile));
}

// Update user XP
export function addUserXP(xpAmount: number): UserProfile {
  const profile = getOrCreateUserProfile();
  profile.xp_total += xpAmount;
  profile.daily_xp_current += xpAmount;
  saveUserProfile(profile);
  return profile;
}

// Lose a life
export function loseUserLife(): UserProfile {
  const profile = getOrCreateUserProfile();
  const currentLives = typeof profile.lives === "number" ? profile.lives : 3;
  profile.lives = Math.max(0, currentLives - 1);
  saveUserProfile(profile);
  return profile;
}

// Restore all lives to 3
export function restoreUserLives(): UserProfile {
  const profile = getOrCreateUserProfile();
  profile.lives = 3;
  saveUserProfile(profile);
  return profile;
}

// Reset user progress for demonstration or testing
export function resetUserProfile(): UserProfile {
  const defaultUser: UserProfile = {
    id: generateUUID(),
    username: "Candidate_Alpha",
    xp_total: 0,
    daily_xp_target: 100,
    daily_xp_current: 0,
    streak_days: 7,
    userRole: "Software Engineer",
    targetLevel: "L6",
    lives: 3,
  };
  saveUserProfile(defaultUser);
  localStorage.removeItem(STATIONS_PROGRESS_KEY);
  localStorage.removeItem(TERRITORIES_PROGRESS_KEY);
  return defaultUser;
}

// Get territories progress (LP Island unlocking states)
export interface TerritoryProgress {
  id: string;
  unlocked: boolean;
  mastery_percentage: number;
}

export function getTerritoriesProgress(): { [lpId: string]: TerritoryProgress } {
  const stored = localStorage.getItem(TERRITORIES_PROGRESS_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      // If corrupted, reinitialize
    }
  }

  // Initial state: only LP-12 is unlocked, all others are locked
  const initial: { [lpId: string]: TerritoryProgress } = {};
  for (let i = 1; i <= 16; i++) {
    const lpId = `LP-${i.toString().padStart(2, "0")}`;
    initial[lpId] = {
      id: lpId,
      unlocked: lpId === "LP-12", // Dive Deep is unlocked initially
      mastery_percentage: 0,
    };
  }
  
  saveTerritoriesProgress(initial);
  return initial;
}

// Save territories progress
export function saveTerritoriesProgress(progress: { [lpId: string]: TerritoryProgress }): void {
  localStorage.setItem(TERRITORIES_PROGRESS_KEY, JSON.stringify(progress));
}

// Get the 3 LPs with lowest mastery index (SMI < 50%) for context tracking
export function getLowestMasteryLPs(): string[] {
  const territories = getTerritoriesProgress();
  const weakLPs = Object.values(territories).filter((t: TerritoryProgress) => t.mastery_percentage < 50);
  weakLPs.sort((a: TerritoryProgress, b: TerritoryProgress) => a.mastery_percentage - b.mastery_percentage);
  return weakLPs.slice(0, 3).map((t: TerritoryProgress) => t.id);
}

// Get stations progress for a specific LP
export function getStationsProgress(lpId: string = "LP-12"): { [stationId: string]: StationState } {
  const stored = localStorage.getItem(STATIONS_PROGRESS_KEY);
  let rawProgress: { [key: string]: StationState } = {};
  
  if (stored) {
    try {
      rawProgress = JSON.parse(stored);
    } catch {
      rawProgress = {};
    }
  }

  // Handle backward compatibility for legacy non-prefixed stations for LP-12
  if (lpId === "LP-12") {
    let hasLegacy = false;
    const legacyKeys = ["station-1", "station-2", "station-3", "station-4", "station-5"];
    legacyKeys.forEach(k => {
      if (rawProgress[k] && !rawProgress[`LP-12_${k}`]) {
        rawProgress[`LP-12_${k}`] = rawProgress[k];
        hasLegacy = true;
      }
    });
    if (hasLegacy) {
      localStorage.setItem(STATIONS_PROGRESS_KEY, JSON.stringify(rawProgress));
    }
  }

  // Verify if stations for this LP are initialized
  const lpStations = ["station-1", "station-2", "station-3", "station-4", "station-5"];
  let needsInit = false;
  
  lpStations.forEach(st => {
    if (!rawProgress[`${lpId}_${st}`]) {
      needsInit = true;
    }
  });

  if (needsInit) {
    // Initialize LP stations: station-1 is UNLOCKED, others are LOCKED
    rawProgress[`${lpId}_station-1`] = rawProgress[`${lpId}_station-1`] || "UNLOCKED";
    rawProgress[`${lpId}_station-2`] = rawProgress[`${lpId}_station-2`] || "LOCKED";
    rawProgress[`${lpId}_station-3`] = rawProgress[`${lpId}_station-3`] || "LOCKED";
    rawProgress[`${lpId}_station-4`] = rawProgress[`${lpId}_station-4`] || "LOCKED";
    rawProgress[`${lpId}_station-5`] = rawProgress[`${lpId}_station-5`] || "LOCKED";
    localStorage.setItem(STATIONS_PROGRESS_KEY, JSON.stringify(rawProgress));
  }

  // Return filtered and un-prefixed map
  const filteredProgress: { [stationId: string]: StationState } = {};
  lpStations.forEach(st => {
    filteredProgress[st] = rawProgress[`${lpId}_${st}`];
  });

  return filteredProgress;
}

// Update state for a single station of a specific LP
export function updateStationState(
  stationId: string,
  state: StationState,
  lpId: string = "LP-12"
): { [stationId: string]: StationState } {
  const stored = localStorage.getItem(STATIONS_PROGRESS_KEY);
  let rawProgress: { [key: string]: StationState } = {};
  
  if (stored) {
    try {
      rawProgress = JSON.parse(stored);
    } catch {
      rawProgress = {};
    }
  }

  // Update prefixed key
  rawProgress[`${lpId}_${stationId}`] = state;
  localStorage.setItem(STATIONS_PROGRESS_KEY, JSON.stringify(rawProgress));

  // If station-5 is marked completed, mark this territory as completed and trigger cascade unlock
  if (stationId === "station-5" && state === "COMPLETED") {
    const territories = getTerritoriesProgress();
    if (territories[lpId]) {
      territories[lpId].mastery_percentage = 100;
      
      // Cascade Unlock Rule: Completing Dive Deep (LP-12) automatically unlocks LP-03 and LP-04
      if (lpId === "LP-12") {
        if (territories["LP-03"]) {
          territories["LP-03"].unlocked = true;
        }
        if (territories["LP-04"]) {
          territories["LP-04"].unlocked = true;
        }
      } else {
        // Generic Cascade Rule: also unlock any adjacent connected nodes to keep user moving!
        // For LP-03 (Invent and Simplify) -> unlocks LP-05 and LP-06
        if (lpId === "LP-03") {
          if (territories["LP-05"]) territories["LP-05"].unlocked = true;
          if (territories["LP-06"]) territories["LP-06"].unlocked = true;
        }
        // For LP-04 (Are Right, A Lot) -> unlocks LP-01 and LP-02
        if (lpId === "LP-04") {
          if (territories["LP-01"]) territories["LP-01"].unlocked = true;
          if (territories["LP-02"]) territories["LP-02"].unlocked = true;
        }
      }
      
      saveTerritoriesProgress(territories);
    }
  }

  // Return the active filtered progress map
  const lpStations = ["station-1", "station-2", "station-3", "station-4", "station-5"];
  const filteredProgress: { [id: string]: StationState } = {};
  lpStations.forEach(st => {
    filteredProgress[st] = rawProgress[`${lpId}_${st}`] || "LOCKED";
  });

  return filteredProgress;
}
