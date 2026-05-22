// src/services/exerciseService.js

import { defaultExercises } from "../constants/defaultExercises.js";
import { localExerciseImages } from "../constants/localExerciseImages.js";

const FREE_EXERCISE_DB_URL =
  "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json";
const FREE_EXERCISE_DB_IMAGE_BASE_URL =
  "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises";
const EXERCISE_DB_URLS = [
  "https://exercisedb-api.vercel.app/api/v1/exercises",
  "https://exercisedbv1.ascendapi.com/api/v1/exercises"
];
const EXERCISE_CACHE_KEY = "gymlog_remote_exercises_v2";
const EXERCISE_CACHE_MAX_AGE = 1000 * 60 * 60 * 24 * 7;

let cachedExercises = null;
let activeSource = "local";

export async function loadExercises() {
  if (cachedExercises) {
    return cachedExercises;
  }

  const cachedRemoteExercises = getCachedRemoteExercises();
  if (cachedRemoteExercises.length > 0) {
    cachedExercises = cachedRemoteExercises;
    activeSource = "exercisedb-cache";
    return cachedExercises;
  }

  try {
    const remoteExercises = await fetchRemoteExercises();

    if (remoteExercises.length > 0) {
      cachedExercises = remoteExercises;
      activeSource = remoteExercises[0]?.source || "remote";
      saveRemoteExercises(remoteExercises);
      return cachedExercises;
    }
  } catch (error) {
    console.warn("ExerciseDB kunne ikke lastes. Bruker lokale ovelser.", error);
  }

  cachedExercises = getDefaultExercises();
  activeSource = "local";
  return cachedExercises;
}

export function getExerciseSource() {
  return activeSource;
}

export function getDefaultExercises() {
  return normalizeLocalExercises(defaultExercises)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function getExerciseById(exerciseId) {
  const exercises = cachedExercises || getDefaultExercises();
  return exercises.find((exercise) => exercise.id === exerciseId) || null;
}

export function getMuscleGroups(exercises = cachedExercises || getDefaultExercises()) {
  return [...new Set(exercises.map((exercise) => exercise.muscleGroup).filter(Boolean))].sort();
}

export function filterExercises({ searchTerm = "", muscleGroup = "all", exercises = cachedExercises || getDefaultExercises() } = {}) {
  const normalizedSearch = searchTerm.trim().toLowerCase();

  return exercises.filter((exercise) => {
    const matchesSearch =
      !normalizedSearch ||
      exercise.name.toLowerCase().includes(normalizedSearch) ||
      exercise.equipment.toLowerCase().includes(normalizedSearch) ||
      exercise.muscleGroup.toLowerCase().includes(normalizedSearch);

    const matchesMuscleGroup =
      muscleGroup === "all" || exercise.muscleGroup === muscleGroup;

    return matchesSearch && matchesMuscleGroup;
  });
}

async function fetchRemoteExercises() {
  try {
    const freeExerciseDbExercises = await fetchFreeExerciseDbExercises();
    if (freeExerciseDbExercises.length > 0) {
      return freeExerciseDbExercises;
    }
  } catch (error) {
    console.warn("Free Exercise DB kunne ikke lastes.", error);
  }

  return fetchExerciseDbExercises();
}

async function fetchFreeExerciseDbExercises() {
  const response = await withTimeout(fetch(FREE_EXERCISE_DB_URL), 12000);

  if (!response.ok) {
    throw new Error(`Free Exercise DB svarte med ${response.status}.`);
  }

  const data = await response.json();

  return data
    .map(normalizeFreeExerciseDbExercise)
    .filter(Boolean)
    .sort((a, b) => a.name.localeCompare(b.name));
}

async function fetchExerciseDbExercises() {
  let lastError = null;

  for (const url of EXERCISE_DB_URLS) {
    try {
      const response = await withTimeout(fetch(url), 9000);

      if (!response.ok) {
        throw new Error(`ExerciseDB svarte med ${response.status}.`);
      }

      const data = await response.json();
      const rawExercises = Array.isArray(data) ? data : data.data || data.exercises || [];

      const normalizedExercises = rawExercises
        .map(normalizeRemoteExercise)
        .filter(Boolean)
        .sort((a, b) => a.name.localeCompare(b.name));

      if (normalizedExercises.length > 0) {
        return normalizedExercises;
      }
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error("ExerciseDB svarte ikke.");
}

function normalizeLocalExercises(exercises) {
  return exercises.map((exercise) => ({
    ...exercise,
    imageUrl: localExerciseImages[exercise.id] || exercise.imageUrl || "",
    localImageUrl: localExerciseImages[exercise.id] || "",
    source: "local"
  }));
}

function normalizeFreeExerciseDbExercise(exercise) {
  const id = exercise.id || slugify(exercise.name);
  const name = exercise.name;

  if (!id || !name) return null;

  const primaryMuscle = firstValue(exercise.primaryMuscles) || "Ukjent";
  const equipment = exercise.equipment || "Ukjent";
  const imagePath = firstValue(exercise.images);

  const localImageUrl = getLocalImageForRemoteExercise(id, name);

  return {
    id: `free_exercise_db_${id}`,
    name: formatLabel(name),
    muscleGroup: formatLabel(primaryMuscle),
    equipment: formatLabel(equipment),
    imageUrl: localImageUrl || (imagePath ? `${FREE_EXERCISE_DB_IMAGE_BASE_URL}/${imagePath}` : ""),
    localImageUrl,
    source: "free-exercise-db"
  };
}

function normalizeRemoteExercise(exercise) {
  const id = exercise.exerciseId || exercise.id || exercise._id || slugify(exercise.name);
  const name = exercise.name || exercise.exerciseName;

  if (!id || !name) return null;

  const muscleGroup =
    firstValue(exercise.targetMuscles) ||
    firstValue(exercise.bodyParts) ||
    exercise.target ||
    exercise.bodyPart ||
    "Ukjent";

  const equipment =
    firstValue(exercise.equipments) ||
    exercise.equipment ||
    "Ukjent";

  const localImageUrl = getLocalImageForRemoteExercise(id, name);

  return {
    id: `exercisedb_${id}`,
    name: formatLabel(name),
    muscleGroup: formatLabel(muscleGroup),
    equipment: formatLabel(equipment),
    imageUrl: localImageUrl || normalizeMediaUrl(exercise.gifUrl || exercise.imageUrl || exercise.thumbnailUrl || ""),
    localImageUrl,
    source: "exercisedb"
  };
}

function getLocalImageForRemoteExercise(id, name) {
  const candidates = [
    String(id || ""),
    slugify(name)
  ];

  return candidates.reduce((foundImage, candidate) => {
    if (foundImage) return foundImage;
    return localExerciseImages[candidate] || "";
  }, "");
}

function normalizeMediaUrl(url) {
  if (!url) return "";
  if (url.startsWith("http")) return url;

  return `https://static.exercisedb.dev/media/${url.replace(/^\/+/, "")}`;
}

function firstValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function formatLabel(value = "") {
  return String(value)
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function slugify(value = "") {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function getCachedRemoteExercises() {
  try {
    const cachedValue = localStorage.getItem(EXERCISE_CACHE_KEY);
    if (!cachedValue) return [];

    const parsed = JSON.parse(cachedValue);
    const isFresh = Date.now() - parsed.savedAt < EXERCISE_CACHE_MAX_AGE;

    return isFresh && Array.isArray(parsed.exercises) ? parsed.exercises : [];
  } catch {
    return [];
  }
}

function saveRemoteExercises(exercises) {
  try {
    localStorage.setItem(EXERCISE_CACHE_KEY, JSON.stringify({
      savedAt: Date.now(),
      exercises
    }));
  } catch {
    // localStorage can fail in private browsing or strict browser settings.
  }
}

function withTimeout(promise, timeoutMs) {
  let timeoutId;

  const timeout = new Promise((_, reject) => {
    timeoutId = globalThis.setTimeout(() => {
      reject(new Error("ExerciseDB tok for lang tid."));
    }, timeoutMs);
  });

  return Promise.race([promise, timeout]).finally(() => {
    globalThis.clearTimeout(timeoutId);
  });
}
