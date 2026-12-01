(() => {
  'use strict';

  // Validate a parsed FitPulse JSON backup before using or restoring it.
  function validateBackupObject(data) {
    return Boolean(
      data &&
      typeof data === 'object' &&
      !Array.isArray(data) &&
      data.exportedAt &&
      data.health &&
      typeof data.health === 'object' &&
      data.setLogs &&
      typeof data.setLogs === 'object' &&
      !Array.isArray(data.setLogs)
    );
  }

  // Validate the header and row shape of a downloaded set-log CSV string.
  function validateSetLogsCsv(csvText) {
    if (typeof csvText !== 'string') return false;
    const lines = csvText.trim().split(/\r?\n/);
    if (!lines.length) return false;
    const header = lines[0].split(',').map(cell => cell.trim().replace(/^"|"$/g, ''));
    if (header.join('|') !== 'exercise_set|weight_kg|reps|pr_kg') return false;
    return lines.slice(1).every(line => {
      const columns = line.match(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g);
      return !line || (columns && columns.filter(Boolean).length === 4);
    });
  }

  window.validateBackupObject = validateBackupObject;
  window.validateSetLogsCsv = validateSetLogsCsv;
})();
