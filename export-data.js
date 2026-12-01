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
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function importFitPulseJsonBackup(file, currentState, validateBackupObject) {
    return new Promise((resolve, reject) => {
      if (!file) {
        reject(new Error('No file selected'));
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || ''));
          if (typeof validateBackupObject === 'function' && !validateBackupObject(parsed)) {
            reject(new Error('Invalid backup format'));
            return;
          }

          const nextState = {
            ...currentState,
            profile: parsed.profile ?? currentState.profile,
            healthSyncAllowed: Boolean(parsed.health?.healthSyncAllowed),
            steps: Number(parsed.health?.steps ?? currentState.steps) || 0,
            stepGoal: Number(parsed.health?.stepGoal ?? currentState.stepGoal) || 10000,
            workoutCaloriesToday: Number(parsed.health?.workoutCaloriesToday ?? 0) || 0,
            waterGlasses: Number(parsed.health?.waterGlasses ?? 0) || 0,
            waterGoal: Number(parsed.health?.waterGoal ?? 8) || 8,
            weeklyMinutes: {
              ...currentState.weeklyMinutes,
              ...(parsed.weeklyMinutes || {})
            },
            completedSets: parsed.completedSets || {},
            setLogs: parsed.setLogs || {}
          };
          resolve(nextState);
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = () => reject(reader.error || new Error('File read failed'));
      reader.readAsText(file);
    });
  }

  window.exportFitPulseData = exportFitPulseData;
  window.importFitPulseJsonBackup = importFitPulseJsonBackup;

  function injectDataControls() {
    const modal = document.querySelector('#modalRoot .modal');
    if (!modal || !modal.querySelector('#profileForm') || modal.querySelector('[data-data-controls]')) return;

    const section = document.createElement('section');
    section.className = 'card';
    section.dataset.dataControls = 'true';
    section.style.marginTop = '14px';
    section.innerHTML = `
      <h3>Backup & restore</h3>
      <p class="sub">Download your profile and activity, export set logs, or restore from a FitPulse JSON backup.</p>
      <div class="actions">
        <button class="btn" type="button" data-export-format="json">Export JSON backup</button>
        <button class="btn" type="button" data-export-format="csv">Export set logs CSV</button>
      </div>
      <div class="actions" style="align-items:center;margin-top:12px">
        <input type="file" accept=".json,application/json" data-import-file aria-label="Choose FitPulse JSON backup">
        <button class="btn primary" type="button" data-import-backup>Import JSON backup</button>
      </div>`;
    modal.querySelector('#profileForm').after(section);
  }

  document.addEventListener('click', event => {
    const exportButton = event.target.closest('[data-export-format]');
    if (exportButton) {
      let state;
      try {
        state = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
        exportFitPulseData(state, exportButton.dataset.exportFormat);
      } catch {
        window.alert('Could not create the FitPulse export. Please try again.');
      }
      return;
    }

    const importButton = event.target.closest('[data-import-backup]');
    if (!importButton) return;
    const file = document.querySelector('[data-import-file]')?.files?.[0];
    if (!file) {
      window.alert('Choose a FitPulse JSON backup file first.');
      return;
    }

    let currentState;
    try {
      currentState = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch {
      window.alert('Could not read the current FitPulse data.');
      return;
    }

    importFitPulseJsonBackup(file, currentState, window.validateBackupObject)
      .then(nextState => {
        if (!window.confirm('Import this backup? Profile, health totals, weekly minutes and set logs will be restored; other existing history and preferences will be kept.')) return;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
          window.location.reload();
        } catch {
          window.alert('Could not save the imported backup. Check available browser storage and try again.');
        }
      })
      .catch(error => window.alert(`Backup import failed: ${error.message || 'Invalid backup file.'}`));
  });

  const observer = new MutationObserver(injectDataControls);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', injectDataControls);
})();
