(() => {
  'use strict';

  function createWorkoutStreakSummary(weeklyMinutes = {}, thresholdMinutes = 15) {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const activeDays = days.filter(day => Number(weeklyMinutes?.[day] || 0) >= thresholdMinutes);
    const totalMinutes = days.reduce((sum, day) => sum + (Number(weeklyMinutes?.[day]) || 0), 0);
    return { activeDaysCount: activeDays.length, activeDays, totalMinutes };
  }

  function renderWeeklyStreakBadge(weeklyMinutes = {}, thresholdMinutes = 15) {
    const summary = createWorkoutStreakSummary(weeklyMinutes, thresholdMinutes);
    return `<span class="streak-badge">${summary.activeDaysCount}/7 Active Days • ${summary.totalMinutes} mins/wk</span>`;
  }

  function verifyStreakBadgeRender(badgeElement, expectedText) {
    if (!badgeElement) return { ok: false, reason: 'Badge element not found in DOM' };
    const actualText = String(badgeElement.textContent || '').trim();
    return { ok: actualText === expectedText, actualText, expectedText };
  }

  function runFitPulsePostVerifyCheck(state, badgeElement, expectedText, verifyStreakBadgeRender) {
    const badgeResult = typeof verifyStreakBadgeRender === 'function'
      ? verifyStreakBadgeRender(badgeElement, expectedText)
      : { ok: false, reason: 'Verifier missing' };
    return {
      verifiedAt: new Date().toISOString(),
      hasProfile: Boolean(state?.profile?.name),
      hasSetLogs: Boolean(state?.setLogs && typeof state.setLogs === 'object'),
      badgeResult
    };
  }

  function summarizeFitPulseReleaseReadiness(state, postVerifyResult) {
    const badgeOk = Boolean(postVerifyResult?.badgeResult?.ok);
    const hasProfile = Boolean(postVerifyResult?.hasProfile);
    const hasSetLogs = Boolean(postVerifyResult?.hasSetLogs);
    return {
      ready: badgeOk && hasProfile && hasSetLogs,
      checkedAt: new Date().toISOString(),
      checks: { hasProfile, hasSetLogs, badgeOk }
    };
  }

  window.createWorkoutStreakSummary = createWorkoutStreakSummary;
  window.renderWeeklyStreakBadge = renderWeeklyStreakBadge;
  window.verifyStreakBadgeRender = verifyStreakBadgeRender;
  window.runFitPulsePostVerifyCheck = runFitPulsePostVerifyCheck;
  window.summarizeFitPulseReleaseReadiness = summarizeFitPulseReleaseReadiness;

  function injectWeeklySummary() {
    const modal = document.querySelector('#modalRoot .modal');
    const profileForm = modal?.querySelector('#profileForm');
    if (!profileForm || modal.querySelector('[data-weekly-summary]')) return;

    let state = {};
    try {
      state = JSON.parse(localStorage.getItem('fitpulse_app_state_v1') || '{}');
    } catch {
      // Use an empty summary if local data cannot be read.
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

    const badge = section.querySelector('.streak-badge');
    const expected = `${summary.activeDaysCount}/7 Active Days • ${summary.totalMinutes} mins/wk`;
    const postVerifyResult = runFitPulsePostVerifyCheck(state, badge, expected, verifyStreakBadgeRender);
    const readiness = summarizeFitPulseReleaseReadiness(state, postVerifyResult);
    section.dataset.badgeVerification = postVerifyResult.badgeResult.ok ? 'passed' : 'failed';
    section.dataset.releaseReady = String(readiness.ready);
    section.dataset.releaseChecks = JSON.stringify(readiness.checks);
    if (!postVerifyResult.badgeResult.ok) {
      console.warn('FitPulse streak badge did not render as expected.', postVerifyResult.badgeResult);
    }
    profileForm.after(section);
  }

  const observer = new MutationObserver(injectWeeklySummary);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', injectWeeklySummary);
})();
