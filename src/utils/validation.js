// src/utils/validation.js

export function validateWeight(weight) {
  const value = Number(weight);
  return Number.isFinite(value) && value >= 0;
}

export function validateReps(reps) {
  const value = Number(reps);
  return Number.isInteger(value) && value > 0;
}

export function validateSet(set) {
  const errors = [];

  if (!validateWeight(set?.weight)) {
    errors.push("Vekt må være 0 kg eller mer.");
  }

  if (!validateReps(set?.reps)) {
    errors.push("Reps må være et heltall over 0.");
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

export function validateExercise(exercise) {
  const errors = [];

  if (!exercise?.id || !exercise?.name) {
    errors.push("Velg en gyldig øvelse.");
  }

  if (!Array.isArray(exercise?.sets) || exercise.sets.length === 0) {
    errors.push(`${exercise?.name || "Øvelsen"} må ha minst ett sett.`);
  }

  (exercise?.sets || []).forEach((set, index) => {
    const setResult = validateSet(set);
    setResult.errors.forEach((error) => {
      errors.push(`Sett ${index + 1}: ${error}`);
    });
  });

  return {
    isValid: errors.length === 0,
    errors
  };
}

export function validateWorkout(workout) {
  const errors = [];

  if (!workout?.title?.trim()) {
    errors.push("Skriv inn navn på treningsøkten.");
  }

  if (!workout?.date) {
    errors.push("Velg dato for treningsøkten.");
  }

  if (!Array.isArray(workout?.exercises) || workout.exercises.length === 0) {
    errors.push("Legg til minst en øvelse.");
  }

  (workout?.exercises || []).forEach((exercise) => {
    const exerciseResult = validateExercise(exercise);
    exerciseResult.errors.forEach((error) => errors.push(error));
  });

  return {
    isValid: errors.length === 0,
    errors
  };
}
