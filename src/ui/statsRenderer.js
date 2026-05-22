// src/ui/statsRenderer.js

import { getWorkoutStats } from "../services/statsService.js";
import { formatDate } from "../utils/dateUtils.js";

export function renderDashboardStats(workouts = []) {
  const stats = getWorkoutStats(workouts);

  setText("#totalWorkouts", stats.totalWorkouts);
  setText("#totalSets", stats.totalSets);
  setText("#totalVolume", `${stats.totalVolume} kg`);
  setText(
    "#latestWorkout",
    stats.latestWorkout ? `${stats.latestWorkout.title} (${formatDate(stats.latestWorkout.date)})` : "Ingen enda"
  );
}

export function renderStatsSummary(container, workouts = []) {
  if (!container) return;

  const stats = getWorkoutStats(workouts);
  const averageVolume = stats.totalWorkouts > 0
    ? Math.round(stats.totalVolume / stats.totalWorkouts)
    : 0;

  container.innerHTML = `
    <div class="stats-summary-grid">
      <article class="content-card">
        <p>Gjennomsnittlig volum per økt</p>
        <h4>${averageVolume} kg</h4>
      </article>
      <article class="content-card">
        <p>Mest nylige økt</p>
        <h4>${stats.latestWorkout ? stats.latestWorkout.title : "Ingen data"}</h4>
      </article>
      <article class="content-card">
        <p>Dette er en enkel oppsummering. Grafer kan bygges senere.</p>
      </article>
    </div>
  `;
}

function setText(selector, value) {
  const element = document.querySelector(selector);
  if (element) element.textContent = value;
}
