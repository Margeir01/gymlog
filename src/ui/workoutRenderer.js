// src/ui/workoutRenderer.js

import { calculateWorkoutVolume } from "../utils/calculations.js";
import { formatDate } from "../utils/dateUtils.js";

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function renderWorkoutHistory(container, workouts = []) {
  if (!container) return;

  if (workouts.length === 0) {
    container.innerHTML = `<p class="empty-state">Ingen økter logget enda.</p>`;
    return;
  }

  container.innerHTML = workouts
    .map((workout) => renderWorkoutCard(workout, { includeDelete: true }))
    .join("");
}

export function renderWorkoutCard(workout, { includeDelete = false } = {}) {
  const exercises = workout.exercises || [];
  const setCount = exercises.reduce((total, exercise) => total + (exercise.sets || []).length, 0);
  const volume = calculateWorkoutVolume(workout);

  return `
    <article class="workout-card" data-workout-id="${escapeHtml(workout.id)}">
      <div class="workout-card-header">
        <div>
          <h4>${escapeHtml(workout.title)}</h4>
          <p>${formatDate(workout.date)} · ${setCount} sett · ${volume} kg</p>
        </div>
        ${
          includeDelete
            ? `<button type="button" class="danger-btn delete-workout-btn" data-workout-id="${escapeHtml(workout.id)}">Slett</button>`
            : ""
        }
      </div>
      ${workout.notes ? `<p class="workout-notes">${escapeHtml(workout.notes)}</p>` : ""}
      <div class="workout-exercises">
        ${exercises.map(renderWorkoutExercise).join("")}
      </div>
    </article>
  `;
}

function renderWorkoutExercise(exercise) {
  return `
    <div class="workout-exercise">
      <div class="exercise-line">
        <strong>${escapeHtml(exercise.name)}</strong>
        <span>${escapeHtml(exercise.muscleGroup || "")}</span>
      </div>
      <ul class="set-list">
        ${(exercise.sets || [])
          .map((set) => {
            return `<li>Sett ${set.setNumber}: ${set.weight} kg x ${set.reps}</li>`;
          })
          .join("")}
      </ul>
    </div>
  `;
}

export function renderWorkoutDraft(container, draftExercises = []) {
  if (!container) return;

  if (draftExercises.length === 0) {
    container.innerHTML = `<p class="empty-state">Ingen øvelser lagt til i denne økten enda.</p>`;
    return;
  }

  container.innerHTML = draftExercises
    .map((exercise) => {
      return `
        <article class="draft-exercise" data-exercise-id="${escapeHtml(exercise.id)}">
          <div class="draft-exercise-header">
            <div>
              <h4>${escapeHtml(exercise.name)}</h4>
              <p>${escapeHtml(exercise.muscleGroup)} · ${escapeHtml(exercise.equipment || "")}</p>
            </div>
            <button type="button" class="secondary-small-btn add-set-btn" data-exercise-id="${escapeHtml(exercise.id)}">Legg til sett</button>
          </div>

          <div class="set-input-grid">
            ${(exercise.sets || [])
              .map((set, index) => {
                return `
                  <div class="set-row">
                    <span>Sett ${index + 1}</span>
                    <label>
                      Vekt
                      <input type="number" min="0" step="0.5" data-exercise-id="${escapeHtml(exercise.id)}" data-set-index="${index}" data-set-field="weight" value="${set.weight}">
                    </label>
                    <label>
                      Reps
                      <input type="number" min="1" step="1" data-exercise-id="${escapeHtml(exercise.id)}" data-set-index="${index}" data-set-field="reps" value="${set.reps}">
                    </label>
                  </div>
                `;
              })
              .join("")}
          </div>
        </article>
      `;
    })
    .join("");
}
