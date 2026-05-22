// src/ui/exerciseRenderer.js

export function renderExerciseOptions(selectElement, exercises = []) {
  if (!selectElement) return;

  selectElement.innerHTML = [
    `<option value="">Velg \u00f8velse</option>`,
    ...exercises.map((exercise) => {
      return `<option value="${escapeHtml(exercise.id)}">${escapeHtml(exercise.name)} (${escapeHtml(exercise.muscleGroup)})</option>`;
    })
  ].join("");
}

export function renderExerciseLibrary(container, exercises = [], muscleGroups = [], source = "local") {
  if (!container) return;
  const localImageCount = exercises.filter((exercise) => exercise.localImageUrl).length;

  container.innerHTML = `
    <div class="library-status">
      <p>${getSourceText(source)} Viser ${exercises.length} \u00f8velser.${localImageCount > 0 ? ` ${localImageCount} lokale bilder er koblet til.` : ""}</p>
    </div>
    <div class="library-toolbar">
      <input type="search" id="exerciseSearchInput" placeholder="S\u00f8k etter \u00f8velse, muskelgruppe eller utstyr">
      <select id="muscleGroupFilter">
        <option value="all">Alle muskelgrupper</option>
        ${muscleGroups
          .map((muscleGroup) => `<option value="${muscleGroup}">${muscleGroup}</option>`)
          .join("")}
      </select>
    </div>
    <div id="exerciseLibraryGrid" class="exercise-grid">
      ${renderExerciseCards(exercises)}
    </div>
  `;
}

export function renderExerciseCards(exercises = []) {
  if (exercises.length === 0) {
    return `<p class="empty-state">Ingen \u00f8velser matcher s\u00f8ket.</p>`;
  }

  return exercises
    .map((exercise) => {
      return `
        <article class="exercise-card">
          ${renderExerciseImage(exercise)}
          <div class="exercise-card-content">
            <h4>${escapeHtml(exercise.name)}</h4>
            <p>${escapeHtml(exercise.muscleGroup)}</p>
            <span>${escapeHtml(exercise.equipment)}</span>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderExerciseImage(exercise) {
  if (!exercise.imageUrl) {
    return `
      <div class="exercise-image-placeholder" aria-hidden="true">
        ${escapeHtml(exercise.name.slice(0, 1))}
      </div>
    `;
  }

  return `
    <img
      class="exercise-image"
      src="${escapeHtml(exercise.imageUrl)}"
      alt="${escapeHtml(exercise.name)}"
      loading="lazy"
      referrerpolicy="no-referrer"
    >
  `;
}

function getSourceText(source) {
  if (source === "free-exercise-db") {
    return "\u00d8velser og bilder hentet fra Free Exercise DB.";
  }

  if (source === "exercisedb") {
    return "\u00d8velser hentet fra ExerciseDB.";
  }

  if (source === "exercisedb-cache") {
    return "\u00d8velser hentet fra lokal cache.";
  }

  return "Viser lokale standard\u00f8velser. Ekstern \u00f8velsesdatabase brukes automatisk hvis API-et svarer.";
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
