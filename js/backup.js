/* ═══════════════════════════════════════════
   Simple Replay Tag — Backup (export / import JSON)
   ═══════════════════════════════════════════ */
import { ExportManager } from './export.js?v=24';
import { Storage } from './storage.js?v=24';
import * as AppState from './state.js?v=24';

const BACKUP_APP = 'simple-replay-tag-backup';

export function buildBackup() {
    return {
        app: BACKUP_APP,
        version: 1,
        exportedAt: new Date().toISOString(),
        sessions: AppState.getSessions(),
        templates: Storage.getUserTemplates(),
    };
}

export function downloadBackup() {
    const stamp = new Date().toISOString().slice(0, 10);
    ExportManager.download(JSON.stringify(buildBackup(), null, 2), `simple-replay-tag-respaldo-${stamp}.json`, 'application/json');
}

/** Importa un respaldo. Devuelve { sessions, templates } con lo agregado; lanza si el archivo no es válido. */
export function importBackup(text) {
    const data = JSON.parse(text);
    if (!data || data.app !== BACKUP_APP || !Array.isArray(data.sessions)) {
        throw new Error('invalid-backup');
    }
    const sessions = AppState.mergeSessions(data.sessions);
    let templates = 0;
    if (Array.isArray(data.templates)) {
        const current = Storage.getUserTemplates();
        const ids = new Set(current.map((tpl) => tpl.id));
        const extra = data.templates.filter((tpl) => tpl?.id && Array.isArray(tpl.buttons) && !ids.has(tpl.id));
        if (extra.length) {
            Storage.setUserTemplates([...extra, ...current]);
            templates = extra.length;
        }
    }
    return { sessions, templates };
}
