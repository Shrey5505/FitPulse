(() => {
  'use strict';
  const STORAGE_KEY = 'fitpulse_app_state_v1';

  function runFitPulseSmokeCheck(state, validateBackupObject) {
    const checks = {
      hasProfile: Boolean(state?.profile?.name),
      hasValidSteps: typeof state?.steps === 'number' && state.steps >= 0,
      hasValidWater: typeof state?.waterGlasses === 'number' && state.waterGlasses >= 0,
      hasWeeklyChartData: Boolean(state?.weeklyMinutes && Object.keys(state.weeklyMinutes).length === 7),
      hasSetLogsMap: Boolean(state?.setLogs && typeof state.setLogs === 'object' && !Array.isArray(state.setLogs)),
      validatorWorks: typeof validateBackupObject === 'function'
    };
    return { passed: Object.values(checks).every(Boolean), checks };
  }

  window.runFitPulseSmokeCheck = runFitPulseSmokeCheck;

  function injectSmokeCheck() {
    const modal = document.querySelector('#modalRoot .modal');
    if (!modal || !modal.querySelector('#profileForm') || modal.querySelector('[data-smoke-check]')) return;

    const section = document.createElement('section');
    section.className = 'card';
    section.dataset.smokeCheck = 'true';
    section.style.marginTop = '14px';
    section.innerHTML = '<h3>App health check</h3><p class="sub">Check the saved profile and tracking data structure.</p><button class="btn" type="button" data-run-smoke-check>Run smoke check</button><div data-smoke-result role="status" aria-live="polite" style="margin-top:10px"></div>';
    modal.querySelector('#profileForm').after(section);
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-run-smoke-check]');
    if (!button) return;
    let state;
    try {
      state = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch {
      state = {};
    }
    const result = runFitPulseSmokeCheck(state, window.validateBackupObject);
    const output = document.querySelector('[data-smoke-result]');
    if (!output) return;
    output.innerHTML = `<strong>${result.passed ? 'All checks passed' : 'Some checks need attention'}</strong><ul>${Object.entries(result.checks).map(([name, passed]) => `<li>${name}: ${passed ? 'PASS' : 'FAIL'}</li>`).join('')}</ul>`;
    output.style.color = result.passed ? 'var(--emerald)' : 'var(--amber)';
  });

  const observer = new MutationObserver(injectSmokeCheck);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', injectSmokeCheck);
})();
