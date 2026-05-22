// src/utils/dateUtils.js

export function getTodayInputDate() {
  return new Date().toISOString().slice(0, 10);
}

export function formatDate(dateString) {
  if (!dateString) return "Ukjent dato";

  const date = new Date(`${dateString}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return dateString;
  }

  return new Intl.DateTimeFormat("nb-NO", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(date);
}

export function formatFirebaseDate(value) {
  if (!value) return "";

  if (typeof value.toDate === "function") {
    return formatDate(value.toDate().toISOString().slice(0, 10));
  }

  return formatDate(value);
}
