(() => {
  'use strict';
  const STORAGE_KEY = 'fitpulse_app_state_v1';

  function exportFitPulseData(state, format = 'json') {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile: state.profile,
      health: {
        healthSyncAllowed: state.healthSyncAllowed,
        steps: state.steps,
        stepGoal: state.stepGoal,
        workoutCaloriesToday: state.workoutCaloriesToday,
        waterGlasses: state.waterGlasses,
        waterGoal: state.waterGoal
      },
      weeklyMinutes: state.weeklyMinutes,
      completedSets: state.completedSets,
      setLogs: state.setLogs || {}
    };

    let content;
    let mimeType;
    let filename;
    if (format === 'csv') {
      const rows = [['exercise_set', 'weight_kg', 'reps', 'pr_kg']];
      Object.entries(payload.setLogs).forEach(([key, entry]) => {
        rows.push([key, entry?.weight ?? 0, entry?.reps ?? 0, entry?.pr ?? 0]);
      });
      content = rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
      mimeType = 'text/csv;charset=utf-8;';
      filename = 'fitpulse-set-logs.csv';
    } else {
      content = JSON.stringify(payload, null, 2);
      mimeType = 'application/json';
      filename = 'fitpulse-backup.json';
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Defer revocation so browsers have time to start the download.
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  window.exportFitPulseData = exportFitPulseData;

  function injectExportControls() {
    const modal = document.querySelector('#modalRoot .modal');
    if (!modal || !modal.querySelector('#profileForm') || modal.querySelector('[data-export-controls]')) return;

    const section = document.createElement('section');
    section.className = 'card';
    section.dataset.exportControls = 'true';
    section.style.marginTop = '14px';
    section.innerHTML = '<h3>Export your data</h3><p class="sub">Download a local backup of your profile and activity, or export set logs as CSV.</p><div class="actions"><button class="btn" type="button" data-export-format="json">Export JSON backup</button><button class="btn" type="button" data-export-format="csv">Export set logs CSV</button></div>';
    modal.querySelector('#profileForm').after(section);
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-export-format]');
    if (!button) return;
    let state;
    try {
      state = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch {
      window.alert('Could not read saved FitPulse data for export.');
      return;
    }
    try {
      exportFitPulseData(state, button.dataset.exportFormat);
    } catch {
      window.alert('Could not create the FitPulse export. Please try again.');
    }
  });

  const observer = new MutationObserver(injectExportControls);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', injectExportControls);
})();
