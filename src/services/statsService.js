// src/services/statsService.js

import {
  calculateTotalSets,
  calculateTotalVolume
} from "../utils/calculations.js";

export function getWorkoutStats(workouts = []) {
  const sortedWorkouts = [...workouts].sort((a, b) => {
    return (b.date || "").localeCompare(a.date || "");
  });

  return {
    totalWorkouts: workouts.length,
    totalSets: calculateTotalSets(workouts),
    totalVolume: calculateTotalVolume(workouts),
    latestWorkout: sortedWorkouts[0] || null
  };
}
