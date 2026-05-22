// src/utils/calculations.js

export function calculateSetVolume(weight, reps) {
  const safeWeight = Number(weight) || 0;
  const safeReps = Number(reps) || 0;
  return safeWeight * safeReps;
}

export function calculateExerciseVolume(sets = []) {
  return sets.reduce((total, set) => {
    return total + calculateSetVolume(set.weight, set.reps);
  }, 0);
}

export function calculateWorkoutVolume(workout) {
  const exercises = workout?.exercises || [];

  return exercises.reduce((total, exercise) => {
    return total + calculateExerciseVolume(exercise.sets || []);
  }, 0);
}

export function calculateTotalVolume(workouts = []) {
  return workouts.reduce((total, workout) => {
    return total + calculateWorkoutVolume(workout);
  }, 0);
}

export function calculateTotalSets(workouts = []) {
  return workouts.reduce((total, workout) => {
    const workoutSets = (workout.exercises || []).reduce((exerciseTotal, exercise) => {
      return exerciseTotal + (exercise.sets || []).length;
    }, 0);

    return total + workoutSets;
  }, 0);
}
