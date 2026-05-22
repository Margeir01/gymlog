// src/main.js

import {
  registerUser,
  loginUser,
  loginWithGoogle,
  logoutUser,
  watchAuthState
} from "./firebase/authService.js";
import { getExerciseById, getExerciseSource, getMuscleGroups, filterExercises, loadExercises } from "./services/exerciseService.js";
import { createWorkout, deleteWorkout, getWorkouts } from "./services/workoutService.js";
import { renderExerciseCards, renderExerciseLibrary, renderExerciseOptions } from "./ui/exerciseRenderer.js";
import { setupNavigation } from "./ui/navigation.js";
import { renderDashboardStats, renderStatsSummary } from "./ui/statsRenderer.js";
import { renderWorkoutDraft, renderWorkoutHistory } from "./ui/workoutRenderer.js";
import { getTodayInputDate } from "./utils/dateUtils.js";
import { validateWorkout } from "./utils/validation.js";

const currentPage = window.location.pathname.split("/").pop() || "index.html";
const isAuthPage = currentPage === "index.html" || currentPage === "";
const isAppPage = currentPage === "app.html";

let appInitialized = false;
let currentUser = null;
let workouts = [];
let draftExercises = [];
let availableExercises = [];

function text(value) {
  return value;
}

function getElement(selector) {
  return document.querySelector(selector);
}

function showAuthMessage(message, type = "info") {
  const authMessage = getElement("#authMessage");
  if (!authMessage) return;

  authMessage.textContent = message;
  authMessage.className = `auth-message ${type}`;
}

function showWorkoutMessage(message, type = "info") {
  const workoutMessage = getElement("#workoutMessage");
  if (!workoutMessage) return;

  workoutMessage.textContent = message;
  workoutMessage.className = `form-message ${type}`;
}

function getAuthInputValues() {
  return {
    email: getElement("#emailInput")?.value.trim() || "",
    password: getElement("#passwordInput")?.value.trim() || ""
  };
}

function validateAuthInputs(email, password) {
  if (!email || !password) {
    showAuthMessage(text("Fyll inn b\u00e5de e-post og passord."), "error");
    return false;
  }

  if (password.length < 6) {
    showAuthMessage(text("Passordet m\u00e5 v\u00e6re minst 6 tegn."), "error");
    return false;
  }

  return true;
}

function getFriendlyAuthError(errorCode) {
  switch (errorCode) {
    case "auth/invalid-email":
      return "E-postadressen er ikke gyldig.";
    case "auth/user-not-found":
      return "Fant ingen bruker med denne e-posten.";
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Feil e-post eller passord.";
    case "auth/email-already-in-use":
      return "Denne e-posten er allerede registrert.";
    case "auth/weak-password":
      return "Passordet er for svakt. Bruk minst 6 tegn.";
    case "auth/popup-closed-by-user":
      return "Google-innloggingen ble avbrutt.";
    case "auth/popup-blocked":
      return text("Nettleseren blokkerte Google-vinduet. Tillat popups og pr\u00f8v igjen.");
    case "auth/operation-not-allowed":
      return "Denne innloggingsmetoden er ikke aktivert i Firebase.";
    default:
      return "Noe gikk galt. Sjekk Console for feilmelding.";
  }
}

function getFriendlyFirestoreError(error) {
  if (error?.code === "permission-denied") {
    return text("Firestore nekter tilgang. Sjekk at reglene tillater innlogget bruker \u00e5 lese/skrive egne \u00f8kter.");
  }

  if (error?.code === "unavailable" || error?.message?.includes("timeout") || error?.message?.includes("tok for lang tid")) {
    return "Fikk ikke kontakt med Firestore. Sjekk nettverk, Firebase-prosjekt og at Firestore er aktivert.";
  }

  return "Kunne ikke lagre eller hente treningsdata. Sjekk Console for detaljer.";
}

function setupAuthPage() {
  const authForm = getElement("#authForm");
  const registerBtn = getElement("#registerBtn");
  const googleLoginBtn = getElement("#googleLoginBtn");

  authForm?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const { email, password } = getAuthInputValues();
    if (!validateAuthInputs(email, password)) return;

    try {
      showAuthMessage("Logger inn...", "info");
      await loginUser(email, password);
      window.location.href = "app.html";
    } catch (error) {
      console.error("Login error:", error);
      showAuthMessage(getFriendlyAuthError(error.code), "error");
    }
  });

  registerBtn?.addEventListener("click", async () => {
    const { email, password } = getAuthInputValues();
    if (!validateAuthInputs(email, password)) return;

    try {
      showAuthMessage("Oppretter bruker...", "info");
      await registerUser(email, password);
      window.location.href = "app.html";
    } catch (error) {
      console.error("Register error:", error);
      showAuthMessage(getFriendlyAuthError(error.code), "error");
    }
  });

  googleLoginBtn?.addEventListener("click", async () => {
    try {
      showAuthMessage(text("\u00c5pner Google-innlogging..."), "info");
      await loginWithGoogle();
      window.location.href = "app.html";
    } catch (error) {
      console.error("Google login error:", error);
      showAuthMessage(getFriendlyAuthError(error.code), "error");
    }
  });
}

async function setupAppPage(user) {
  if (appInitialized) return;

  appInitialized = true;
  currentUser = user;

  const userEmail = getElement("#userEmail");
  if (userEmail) userEmail.textContent = user.email || "Innlogget bruker";

  const avatar = getElement(".user-avatar");
  if (avatar && user.email) avatar.textContent = user.email[0].toUpperCase();

  const workoutDateInput = getElement("#workoutDateInput");
  if (workoutDateInput) workoutDateInput.value = getTodayInputDate();

  setupNavigation();
  setupLogout();
  await setupExerciseLibrary();
  setupWorkoutForm();

  await refreshWorkouts();
}

function setupLogout() {
  getElement("#logoutBtn")?.addEventListener("click", async () => {
    try {
      await logoutUser();
      window.location.href = "index.html";
    } catch (error) {
      console.error("Logout error:", error);
    }
  });
}

async function setupExerciseLibrary() {
  const exerciseList = getElement("#exerciseList");
  if (exerciseList) {
    exerciseList.innerHTML = `<p class="empty-state">${text("Laster \u00f8velsesbibliotek...")}</p>`;
  }

  const exercises = await loadExercises();
  availableExercises = exercises;
  const muscleGroups = getMuscleGroups(exercises);
  const exerciseSelect = getElement("#exerciseSelect");

  renderExerciseOptions(exerciseSelect, exercises);
  renderExerciseLibrary(exerciseList, exercises, muscleGroups, getExerciseSource());
  setupExercisePicker(exercises);

  const searchInput = getElement("#exerciseSearchInput");
  const muscleGroupFilter = getElement("#muscleGroupFilter");
  const grid = getElement("#exerciseLibraryGrid");

  function updateLibrary() {
    const filtered = filterExercises({
      searchTerm: searchInput?.value || "",
      muscleGroup: muscleGroupFilter?.value || "all",
      exercises
    });

    if (grid) grid.innerHTML = renderExerciseCards(filtered);
  }

  searchInput?.addEventListener("input", updateLibrary);
  muscleGroupFilter?.addEventListener("change", updateLibrary);
  grid?.addEventListener("error", handleExerciseImageError, true);
}

function setupExercisePicker(exercises) {
  const pickerInput = getElement("#exerciseSearchPickerInput");
  const selectedExerciseIdInput = getElement("#selectedExerciseIdInput");
  const resultsContainer = getElement("#exerciseSearchResults");
  const exerciseSelect = getElement("#exerciseSelect");

  if (!pickerInput || !selectedExerciseIdInput || !resultsContainer) return;

  function updateResults() {
    const searchTerm = pickerInput.value.trim();
    selectedExerciseIdInput.value = "";
    if (exerciseSelect) exerciseSelect.value = "";

    if (!searchTerm) {
      renderExercisePickerResults(resultsContainer, exercises.slice(0, 8));
      return;
    }

    const matches = filterExercises({
      searchTerm,
      exercises
    }).slice(0, 8);

    renderExercisePickerResults(resultsContainer, matches);
  }

  pickerInput.addEventListener("focus", updateResults);
  pickerInput.addEventListener("input", updateResults);

  pickerInput.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;

    const firstResult = resultsContainer.querySelector(".exercise-result-btn");
    if (!firstResult) return;

    event.preventDefault();
    selectExerciseFromPicker(firstResult.dataset.exerciseId);
  });

  resultsContainer.addEventListener("click", (event) => {
    const resultButton = event.target.closest(".exercise-result-btn");
    if (!resultButton) return;

    selectExerciseFromPicker(resultButton.dataset.exerciseId);
  });
}

function renderExercisePickerResults(container, exercises) {
  if (!container) return;

  if (exercises.length === 0) {
    container.innerHTML = `<p class="exercise-result-empty">Ingen treff</p>`;
    return;
  }

  container.innerHTML = exercises
    .map((exercise) => {
      return `
        <button type="button" class="exercise-result-btn" data-exercise-id="${escapeHtml(exercise.id)}">
          <span>${escapeHtml(exercise.name)}</span>
          <small>${escapeHtml(exercise.muscleGroup)} · ${escapeHtml(exercise.equipment)}</small>
        </button>
      `;
    })
    .join("");
}

function selectExerciseFromPicker(exerciseId) {
  const exercise = availableExercises.find((item) => item.id === exerciseId);
  const pickerInput = getElement("#exerciseSearchPickerInput");
  const selectedExerciseIdInput = getElement("#selectedExerciseIdInput");
  const resultsContainer = getElement("#exerciseSearchResults");
  const exerciseSelect = getElement("#exerciseSelect");

  if (!exercise || !pickerInput || !selectedExerciseIdInput) return;

  pickerInput.value = `${exercise.name} (${exercise.muscleGroup})`;
  selectedExerciseIdInput.value = exercise.id;
  if (exerciseSelect) exerciseSelect.value = exercise.id;
  if (resultsContainer) resultsContainer.innerHTML = "";
}

function handleExerciseImageError(event) {
  const image = event.target;
  if (!image.classList.contains("exercise-image")) return;

  const placeholder = document.createElement("div");
  placeholder.className = "exercise-image-placeholder";
  placeholder.setAttribute("aria-hidden", "true");
  placeholder.textContent = image.alt.slice(0, 1) || "?";

  image.replaceWith(placeholder);
}

function setupWorkoutForm() {
  const workoutForm = getElement("#workoutForm");
  const addExerciseBtn = getElement("#addExerciseBtn");
  const draftContainer = getElement("#workoutDraft");

  renderWorkoutDraft(draftContainer, draftExercises);

  addExerciseBtn?.addEventListener("click", () => {
    const selectedExerciseId =
      getElement("#selectedExerciseIdInput")?.value ||
      getElement("#exerciseSelect")?.value;
    const exercise = getExerciseById(selectedExerciseId);

    if (!exercise) {
      showWorkoutMessage(text("Velg en \u00f8velse f\u00f8rst."), "error");
      return;
    }

    const existingExercise = draftExercises.find((draftExercise) => draftExercise.id === exercise.id);

    if (existingExercise) {
      existingExercise.sets.push(createEmptySet(existingExercise.sets.length + 1));
    } else {
      draftExercises.push({
        ...exercise,
        sets: [createEmptySet(1)]
      });
    }

    showWorkoutMessage("", "info");
    renderWorkoutDraft(draftContainer, draftExercises);
    resetExercisePicker();
  });

  draftContainer?.addEventListener("click", (event) => {
    const addSetButton = event.target.closest(".add-set-btn");
    if (!addSetButton) return;

    const exercise = draftExercises.find((draftExercise) => draftExercise.id === addSetButton.dataset.exerciseId);
    if (!exercise) return;

    exercise.sets.push(createEmptySet(exercise.sets.length + 1));
    renderWorkoutDraft(draftContainer, draftExercises);
  });

  draftContainer?.addEventListener("input", (event) => {
    const input = event.target;
    const exerciseId = input.dataset.exerciseId;
    const setIndex = Number(input.dataset.setIndex);
    const field = input.dataset.setField;

    if (!exerciseId || Number.isNaN(setIndex) || !field) return;

    const exercise = draftExercises.find((draftExercise) => draftExercise.id === exerciseId);
    if (!exercise?.sets[setIndex]) return;

    exercise.sets[setIndex][field] = field === "reps"
      ? Number.parseInt(input.value, 10)
      : Number.parseFloat(input.value);
  });

  workoutForm?.addEventListener("submit", handleSaveWorkout);
}

function resetExercisePicker() {
  const pickerInput = getElement("#exerciseSearchPickerInput");
  const selectedExerciseIdInput = getElement("#selectedExerciseIdInput");
  const resultsContainer = getElement("#exerciseSearchResults");
  const exerciseSelect = getElement("#exerciseSelect");

  if (pickerInput) pickerInput.value = "";
  if (selectedExerciseIdInput) selectedExerciseIdInput.value = "";
  if (exerciseSelect) exerciseSelect.value = "";
  if (resultsContainer) resultsContainer.innerHTML = "";
}

async function handleSaveWorkout(event) {
  event.preventDefault();

  if (!currentUser) {
    showWorkoutMessage(text("Du m\u00e5 v\u00e6re innlogget for \u00e5 lagre."), "error");
    return;
  }

  const workout = {
    title: getElement("#workoutTitleInput")?.value.trim() || "",
    date: getElement("#workoutDateInput")?.value || "",
    notes: getElement("#workoutNotesInput")?.value.trim() || "",
    exercises: draftExercises.map((exercise) => ({
      id: exercise.id,
      name: exercise.name,
      muscleGroup: exercise.muscleGroup,
      sets: exercise.sets.map((set, index) => ({
        setNumber: index + 1,
        weight: Number(set.weight),
        reps: Number(set.reps)
      }))
    }))
  };

  const validation = validateWorkout(workout);

  if (!validation.isValid) {
    showWorkoutMessage(validation.errors[0], "error");
    return;
  }

  try {
    setSaveButtonLoading(true);
    showWorkoutMessage(text("Lagrer trenings\u00f8kt..."), "info");
    await withUiTimeout(
      createWorkout(currentUser.uid, workout),
      "Lagring til Firestore tok for lang tid."
    );
    resetWorkoutForm();
    await refreshWorkouts();
    showWorkoutMessage(text("Trenings\u00f8kten er lagret."), "success");
  } catch (error) {
    console.error("Save workout error:", error);
    showWorkoutMessage(getFriendlyFirestoreError(error), "error");
  } finally {
    setSaveButtonLoading(false);
  }
}

function createEmptySet(setNumber) {
  return {
    setNumber,
    weight: 0,
    reps: 1
  };
}

function resetWorkoutForm() {
  getElement("#workoutForm")?.reset();

  const workoutDateInput = getElement("#workoutDateInput");
  if (workoutDateInput) workoutDateInput.value = getTodayInputDate();

  draftExercises = [];
  renderWorkoutDraft(getElement("#workoutDraft"), draftExercises);
  resetExercisePicker();
}

async function refreshWorkouts() {
  try {
    workouts = await getWorkouts(currentUser.uid);
    renderDashboardStats(workouts);
    renderWorkoutHistory(getElement("#workoutHistory"), workouts);
    renderStatsSummary(getElement("#statsSummary"), workouts);
  } catch (error) {
    console.error("Load workouts error:", error);
    renderWorkoutHistory(getElement("#workoutHistory"), []);
    showWorkoutMessage(getFriendlyFirestoreError(error), "error");
  }
}

getElement("#workoutHistory")?.addEventListener("click", async (event) => {
  const deleteButton = event.target.closest(".delete-workout-btn");
  if (!deleteButton || !currentUser) return;

  const shouldDelete = window.confirm(text("Vil du slette denne trenings\u00f8kten?"));
  if (!shouldDelete) return;

  try {
    await deleteWorkout(currentUser.uid, deleteButton.dataset.workoutId);
    await refreshWorkouts();
  } catch (error) {
    console.error("Delete workout error:", error);
    showWorkoutMessage(getFriendlyFirestoreError(error), "error");
  }
});

function setSaveButtonLoading(isLoading) {
  const saveButton = getElement("#saveWorkoutBtn");
  if (!saveButton) return;

  saveButton.disabled = isLoading;
  saveButton.textContent = isLoading ? "Lagrer..." : text("Lagre trenings\u00f8kt");
}

function withUiTimeout(promise, message, timeoutMs = 8000) {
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

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

if (isAuthPage) {
  setupAuthPage();
}

watchAuthState((user) => {
  if (isAuthPage && user) {
    window.location.href = "app.html";
    return;
  }

  if (isAppPage && !user) {
    window.location.href = "index.html";
    return;
  }

  if (isAppPage && user) {
    setupAppPage(user);
  }
});
