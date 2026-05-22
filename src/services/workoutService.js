// src/services/workoutService.js

import { auth, firebaseConfig } from "../firebase/firebaseConfig.js";

const FIRESTORE_BASE_URL =
  `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents`;

export async function createWorkout(userId, workoutData) {
  validateUserId(userId, "creating workout");

  const now = new Date().toISOString();
  const workout = {
    title: workoutData.title || "Uten navn",
    date: workoutData.date,
    notes: workoutData.notes || "",
    exercises: workoutData.exercises || [],
    createdAt: now,
    updatedAt: now
  };

  const response = await firestoreRequest(
    collectionUrl(userId),
    {
      method: "POST",
      body: JSON.stringify({
        fields: toFirestoreFields(workout)
      })
    },
    "Lagring til Firestore tok for lang tid."
  );

  return {
    id: getDocumentId(response.name),
    ...workout
  };
}

export async function getWorkouts(userId) {
  validateUserId(userId, "getting workouts");

  const response = await firestoreRequest(
    collectionUrl(userId),
    { method: "GET" },
    "Henting fra Firestore tok for lang tid."
  );

  return (response.documents || [])
    .map((document) => ({
      id: getDocumentId(document.name),
      ...fromFirestoreFields(document.fields || {})
    }))
    .sort((a, b) => {
      const aSortValue = a.createdAt || a.date || "";
      const bSortValue = b.createdAt || b.date || "";
      return bSortValue.localeCompare(aSortValue);
    });
}

export async function updateWorkout(userId, workoutId, updatedData) {
  validateUserId(userId, "updating workout");
  if (!workoutId) throw new Error("Missing workoutId when updating workout.");

  const existing = await getWorkout(userId, workoutId);
  const updatedWorkout = {
    ...existing,
    ...updatedData,
    updatedAt: new Date().toISOString()
  };

  await firestoreRequest(
    documentUrl(userId, workoutId),
    {
      method: "PATCH",
      body: JSON.stringify({
        fields: toFirestoreFields(updatedWorkout)
      })
    },
    "Oppdatering i Firestore tok for lang tid."
  );
}

export async function deleteWorkout(userId, workoutId) {
  validateUserId(userId, "deleting workout");
  if (!workoutId) throw new Error("Missing workoutId when deleting workout.");

  await firestoreRequest(
    documentUrl(userId, workoutId),
    { method: "DELETE" },
    "Sletting fra Firestore tok for lang tid."
  );
}

async function getWorkout(userId, workoutId) {
  const response = await firestoreRequest(
    documentUrl(userId, workoutId),
    { method: "GET" },
    "Henting fra Firestore tok for lang tid."
  );

  return {
    id: getDocumentId(response.name),
    ...fromFirestoreFields(response.fields || {})
  };
}

async function firestoreRequest(url, options, timeoutMessage) {
  const token = await getAuthToken();

  const response = await withTimeout(
    fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...(options.headers || {})
      }
    }),
    timeoutMessage
  );

  const responseText = await response.text();
  const data = responseText ? JSON.parse(responseText) : {};

  if (!response.ok) {
    const error = new Error(data.error?.message || "Firestore request failed.");
    error.code = statusToFirebaseCode(response.status);
    error.status = response.status;
    throw error;
  }

  return data;
}

async function getAuthToken() {
  const user = auth.currentUser;
  if (!user) throw new Error("Missing authenticated user.");

  return user.getIdToken();
}

function validateUserId(userId, action) {
  if (!userId) {
    throw new Error(`Missing userId when ${action}.`);
  }
}

function collectionUrl(userId) {
  return `${FIRESTORE_BASE_URL}/users/${encodeURIComponent(userId)}/workouts`;
}

function documentUrl(userId, workoutId) {
  return `${collectionUrl(userId)}/${encodeURIComponent(workoutId)}`;
}

function getDocumentId(documentName = "") {
  return documentName.split("/").pop();
}

function toFirestoreFields(data) {
  return Object.entries(data).reduce((fields, [key, value]) => {
    fields[key] = toFirestoreValue(value);
    return fields;
  }, {});
}

function toFirestoreValue(value) {
  if (Array.isArray(value)) {
    return {
      arrayValue: {
        values: value.map(toFirestoreValue)
      }
    };
  }

  if (value && typeof value === "object") {
    return {
      mapValue: {
        fields: toFirestoreFields(value)
      }
    };
  }

  if (typeof value === "number") {
    return Number.isInteger(value)
      ? { integerValue: value }
      : { doubleValue: value };
  }

  if (typeof value === "boolean") {
    return { booleanValue: value };
  }

  if (value === null || value === undefined) {
    return { nullValue: null };
  }

  if (isIsoTimestamp(value)) {
    return { timestampValue: value };
  }

  return { stringValue: String(value) };
}

function fromFirestoreFields(fields) {
  return Object.entries(fields).reduce((data, [key, value]) => {
    data[key] = fromFirestoreValue(value);
    return data;
  }, {});
}

function fromFirestoreValue(value) {
  if ("stringValue" in value) return value.stringValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return Number(value.doubleValue);
  if ("booleanValue" in value) return value.booleanValue;
  if ("timestampValue" in value) return value.timestampValue;
  if ("nullValue" in value) return null;

  if ("arrayValue" in value) {
    return (value.arrayValue.values || []).map(fromFirestoreValue);
  }

  if ("mapValue" in value) {
    return fromFirestoreFields(value.mapValue.fields || {});
  }

  return null;
}

function isIsoTimestamp(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value);
}

function statusToFirebaseCode(status) {
  if (status === 401 || status === 403) return "permission-denied";
  if (status === 404) return "not-found";
  if (status >= 500) return "unavailable";
  return "unknown";
}

function withTimeout(promise, message, timeoutMs = 12000) {
  let timeoutId;

  const timeout = new Promise((_, reject) => {
    timeoutId = globalThis.setTimeout(() => {
      reject(new Error(message));
    }, timeoutMs);
  });

  return Promise.race([promise, timeout]).finally(() => {
    globalThis.clearTimeout(timeoutId);
  });
}
