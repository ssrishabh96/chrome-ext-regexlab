/**
 * RegexLab — Onboarding Script
 * Handles the get-started button behavior.
 */

document.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('btn-get-started');
  if (btn) {
    btn.addEventListener('click', () => {
      // Close the onboarding tab
      window.close();
    });
  }
});
