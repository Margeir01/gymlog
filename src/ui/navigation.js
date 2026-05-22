// src/ui/navigation.js

export function setupNavigation() {
  const navButtons = document.querySelectorAll(".nav-btn");
  const sections = document.querySelectorAll(".app-section");
  const pageLabel = document.querySelector(".page-label");
  const appHeaderTitle = document.querySelector(".app-header h2");

  navButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const targetSectionId = button.dataset.section;
      const targetSection = document.querySelector(`#${targetSectionId}`);

      if (!targetSection) return;

      navButtons.forEach((navButton) => navButton.classList.remove("active"));
      sections.forEach((section) => section.classList.remove("active-section"));

      button.classList.add("active");
      targetSection.classList.add("active-section");

      const buttonText = button.dataset.label || button.textContent.trim();

      if (pageLabel) pageLabel.textContent = buttonText;
      if (appHeaderTitle) appHeaderTitle.textContent = buttonText;
    });
  });
}
