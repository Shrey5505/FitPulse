(() => {
  'use strict';

  function createWorkoutStreakSummary(weeklyMinutes = {}, thresholdMinutes = 15) {
    const order = [
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday'
    ];

    const activeDays = order.filter(day => Number(weeklyMinutes?.[day] || 0) >= thresholdMinutes);
    const totalMinutes = order.reduce((sum, day) => sum + (Number(weeklyMinutes?.[day]) || 0), 0);

    return {
      activeDaysCount: activeDays.length,
      activeDays,
      totalMinutes
    };
  }

  function renderWeeklyStreakBadge(weeklyMinutes = {}, thresholdMinutes = 15) {
    const summary = createWorkoutStreakSummary(weeklyMinutes, thresholdMinutes);
    return `<span class="streak-badge">${summary.activeDaysCount}/7 Active Days • ${summary.totalMinutes} mins/wk</span>`;
  }

  window.createWorkoutStreakSummary = createWorkoutStreakSummary;
  window.renderWeeklyStreakBadge = renderWeeklyStreakBadge;

  function injectWeeklySummary() {
    const modal = document.querySelector('#modalRoot .modal');
    const profileForm = modal?.querySelector('#profileForm');
    if (!profileForm || modal.querySelector('[data-weekly-summary]')) return;

    let state = {};
    try {
      state = JSON.parse(localStorage.getItem('fitpulse_app_state_v1') || '{}');
    } catch {
      // Display the empty weekly summary if stored data is unreadable.
    }

    const summary = createWorkoutStreakSummary(state.weeklyMinutes || {});
    const section = document.createElement('section');
    section.className = 'card';
    section.dataset.weeklySummary = 'true';
    section.style.marginTop = '14px';
    section.innerHTML = `
      <h3>Weekly workout summary</h3>
      ${renderWeeklyStreakBadge(state.weeklyMinutes || {})}
      <p class="sub">Active days (15+ min): ${summary.activeDays.length ? summary.activeDays.join(', ') : 'None yet'}</p>`;
    profileForm.after(section);
  }

  const observer = new MutationObserver(injectWeeklySummary);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', injectWeeklySummary);
})();
