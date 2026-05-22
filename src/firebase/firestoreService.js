// src/firebase/firestoreService.js

import {
  collection,
  doc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js";

import { db } from "./firebaseConfig.js";

// Get reference to a user's document
export function getUserDocRef(userId) {
  return doc(db, "users", userId);
}

// Get reference to a user's workouts collection
export function getUserWorkoutsCollection(userId) {
  return collection(db, "users", userId, "workouts");
}

// Get reference to one specific workout document
export function getUserWorkoutDoc(userId, workoutId) {
  return doc(db, "users", userId, "workouts", workoutId);
}

// Get reference to a user's custom exercises collection
export function getUserCustomExercisesCollection(userId) {
  return collection(db, "users", userId, "customExercises");
}

// Reusable timestamp helper
export function getServerTimestamp() {
  return serverTimestamp();
}