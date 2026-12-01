(() => {
  'use strict';
  const STORAGE_KEY = 'fitpulse_app_state_v1';

  function logSetPerformance(state, exerciseId, setIndex, weightKg, repsCount) {
    const key = `${exerciseId}-set-${setIndex}`;
    const weight = Math.max(0, Number(weightKg) || 0);
    const reps = Math.max(0, Number(repsCount) || 0);
    const prev = state.setLogs?.[key] || { pr: 0 };
    const pr = Math.max(Number(prev.pr) || 0, weight);
    const existingDone = state.completedSets?.[exerciseId]
      ? [...state.completedSets[exerciseId]]
      : [];
    existingDone[setIndex] = weight > 0 || reps > 0;

    return {
      ...state,
      completedSets: {
        ...state.completedSets,
        [exerciseId]: existingDone
      },
      setLogs: {
        ...state.setLogs,
        [key]: { weight, reps, pr }
      }
    };
  }

  window.logSetPerformance = logSetPerformance;

  function readState() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  }

  function saveState(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function renderSetLoggers(exerciseId, setCount, state) {
    const rows = [];
    for (let i = 0; i < setCount; i++) {
      const key = `${exerciseId}-set-${i}`;
      const entry = state.setLogs?.[key] || { weight: '', reps: '', pr: 0 };
      rows.push(`<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:8px">
        <span style="min-width:48px;font-size:.8rem;color:var(--muted)">Set ${i + 1}</span>
        <input aria-label="Set ${i + 1} weight in kg" type="number" step="0.5" min="0" placeholder="kg" value="${Number(entry.weight) || ''}" data-log-ex="${escapeAttr(exerciseId)}" data-log-set="${i}" data-log-field="weight" style="width:68px;padding:5px;border:1px solid var(--line);border-radius:8px;background:#0b1424;color:white">
        <input aria-label="Set ${i + 1} reps" type="number" min="0" placeholder="reps" value="${Number(entry.reps) || ''}" data-log-ex="${escapeAttr(exerciseId)}" data-log-set="${i}" data-log-field="reps" style="width:68px;padding:5px;border:1px solid var(--line);border-radius:8px;background:#0b1424;color:white">
        <span style="font-size:.75rem;color:var(--emerald)">PR: ${Number(entry.pr) || 0} kg</span>
      </div>`);
    }
    return rows.join('');
  }

  function escapeAttr(value) {
    return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  function enhanceExerciseCards() {
    document.querySelectorAll('#app button.exercise[data-exercise]').forEach(card => {
      if (card.dataset.setLoggerReady) return;
      const exerciseId = card.dataset.exercise;
      const setsText = card.querySelector('.tag')?.textContent || '';
      const setCount = Math.max(1, Math.min(20, Number(setsText.match(/\d+/)?.[0]) || 1));
      const state = readState();
      const wrapper = document.createElement('article');
      wrapper.className = 'card';
      wrapper.style.padding = '12px';
      wrapper.dataset.setLoggerCard = exerciseId;
      card.dataset.setLoggerReady = 'true';
      card.remove();
      wrapper.innerHTML = `<button type="button" class="exercise" data-exercise="${escapeAttr(exerciseId)}" style="width:100%">${card.innerHTML}</button><div class="set-loggers">${renderSetLoggers(exerciseId, setCount, state)}</div>`;
      document.querySelectorAll('#app .exercise-list').forEach(list => {
        const originalExists = [...list.querySelectorAll('[data-exercise]')].some(item => item.dataset.exercise === exerciseId);
        if (originalExists) list.append(wrapper);
      });
    });
  }

  document.addEventListener('change', event => {
    const input = event.target.closest('[data-log-ex][data-log-set][data-log-field]');
    if (!input) return;
    const state = readState();
    const id = input.dataset.logEx;
    const index = Number(input.dataset.logSet);
    const key = `${id}-set-${index}`;
    const previous = state.setLogs?.[key] || { weight: 0, reps: 0, pr: 0 };
    const weight = input.dataset.logField === 'weight' ? input.value : previous.weight;
    const reps = input.dataset.logField === 'reps' ? input.value : previous.reps;
    saveState(logSetPerformance(state, id, index, weight, reps));
    // Reload from persisted state so the app's in-memory workout completion and PR view stay in sync.
    window.location.reload();
  });

  const observer = new MutationObserver(enhanceExerciseCards);
  document.addEventListener('DOMContentLoaded', () => {
    const app = document.querySelector('#app');
    if (app) observer.observe(app, { childList: true, subtree: true });
    enhanceExerciseCards();
  });
})();
