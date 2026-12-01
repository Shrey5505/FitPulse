(() => {
  'use strict';
  const STORAGE_KEY = 'fitpulse_app_state_v1';

  // Keep the profile, steps, hydration and personal records while clearing
  // only today's workout calories and completed-set checklists.
  function resetWorkoutProgress(state) {
    return {
      ...state,
      workoutCaloriesToday: 0,
      completedSets: {}
    };
  }

  window.resetWorkoutProgress = resetWorkoutProgress;

  function addResetControl() {
    const modal = document.querySelector('#modalRoot .modal');
    if (!modal || !modal.querySelector('#profileForm') || modal.querySelector('[data-reset-workout-progress]')) return;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn';
    button.dataset.resetWorkoutProgress = 'true';
    button.textContent = 'Reset workout progress only';
    button.style.marginTop = '8px';
    button.title = 'Clears today’s workout calories and all completed-set checkmarks; keeps profile and other data.';
    button.addEventListener('click', () => {
      let state;
      try {
        state = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      } catch {
        window.alert('Could not read saved FitPulse data.');
        return;
      }
      if (!window.confirm('Reset workout calories and completed sets? Your profile, steps, water, workout history and records will stay.')) return;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(resetWorkoutProgress(state)));
        window.location.reload();
      } catch {
        window.alert('Could not save the workout progress reset.');
      }
    });

    const fullReset = modal.querySelector('[data-action="reset"]');
    if (fullReset) fullReset.before(button);
    else modal.append(button);
  }

  const observer = new MutationObserver(addResetControl);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', addResetControl);
})();
