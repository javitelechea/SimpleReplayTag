const KEYS = {
    templates: 'srt_user_templates',
    sessions: 'srt_sessions',
    activeBoard: 'srt_active_board',
    prefs: 'srt_prefs',
    live: 'srt_live',
};

function readJson(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return fallback;
        return JSON.parse(raw);
    } catch (_) {
        return fallback;
    }
}

/** Devuelve true si se guardó; false si el navegador rechazó la escritura (cuota, modo privado). */
function writeJson(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (_) {
        return false;
    }
}

export const Storage = {
    getUserTemplates() {
        return readJson(KEYS.templates, []);
    },
    setUserTemplates(list) {
        return writeJson(KEYS.templates, list);
    },
    getSessions() {
        return readJson(KEYS.sessions, []);
    },
    setSessions(list) {
        return writeJson(KEYS.sessions, list);
    },
    getActiveBoard() {
        return readJson(KEYS.activeBoard, null);
    },
    setActiveBoard(board) {
        try {
            if (!board) localStorage.removeItem(KEYS.activeBoard);
            else return writeJson(KEYS.activeBoard, board);
        } catch (_) { /* noop */ }
        return true;
    },
    /** Sesión en curso: permite retomarla tras recargar o cerrar la pestaña. */
    getLive() {
        return readJson(KEYS.live, null);
    },
    setLive(live) {
        try {
            if (!live) localStorage.removeItem(KEYS.live);
            else writeJson(KEYS.live, live);
        } catch (_) { /* noop */ }
    },
    getPrefs() {
        return readJson(KEYS.prefs, { lang: 'es' });
    },
    setPrefs(prefs) {
        return writeJson(KEYS.prefs, prefs);
    },
};
