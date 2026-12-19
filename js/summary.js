/* ═══════════════════════════════════════════
   Simple Replay Tag — Resumen de la sesión
   Funciones puras: conteos por tag y equipo, texto para compartir y CSV.
   ═══════════════════════════════════════════ */
import { formatTime } from './utils.js?v=24';

const NEUTRAL_KEYS = new Set(['start', 'especial']);

function isNeutral(tag) {
    return !!tag && (tag.id === 'tag-start' || tag.id === 'tag-especial' || NEUTRAL_KEYS.has(tag.key));
}

/** 'own' | 'rival' | 'neutral' según la fila y si es una marca neutra. */
export function teamOf(tag) {
    if (!tag) return 'own';
    if (isNeutral(tag)) return 'neutral';
    return tag.row === 'bottom' ? 'rival' : 'own';
}

/**
 * @param {object} session sesión con clips y buttonsSnapshot
 * @param {(tag:object)=>string} labelOf cómo se muestra el nombre de un tag
 */
export function buildSummary(session, labelOf) {
    const tags = session?.buttonsSnapshot || [];
    const clips = (session?.clips || []).filter((c) => !c.is_open);
    const byTag = new Map();
    for (const clip of clips) {
        const entry = byTag.get(clip.tag_type_id) || { count: 0, seconds: 0 };
        entry.count += 1;
        entry.seconds += Math.max(0, (Number(clip.end_sec) || 0) - (Number(clip.start_sec) || 0));
        byTag.set(clip.tag_type_id, entry);
    }
    const groups = { own: [], rival: [], neutral: [] };
    for (const tag of tags) {
        const entry = byTag.get(tag.id);
        if (!entry) continue;
        groups[teamOf(tag)].push({ id: tag.id, label: labelOf(tag), count: entry.count, seconds: entry.seconds });
        byTag.delete(tag.id);
    }
    // Clips cuyo tag ya no existe en la plantilla de la sesión.
    for (const [id, entry] of byTag) {
        groups.own.push({ id, label: id, count: entry.count, seconds: entry.seconds });
    }
    const list = ['own', 'rival', 'neutral']
        .map((team) => ({ team, rows: groups[team], total: groups[team].reduce((n, r) => n + r.count, 0) }))
        .filter((g) => g.rows.length);
    return {
        name: session?.name || '',
        totalClips: clips.length,
        elapsedSec: Number(session?.elapsedSec) || 0,
        groups: list,
    };
}

/** Texto plano pensado para pegar en WhatsApp. `t` es la función de traducción. */
export function summaryToText(summary, t) {
    const lines = [];
    lines.push(`*${summary.name || t('js.unnamedSession')}*`);
    lines.push(t('summary.textHeader', { events: summary.totalClips, time: formatTime(summary.elapsedSec) }));
    for (const g of summary.groups) {
        lines.push('');
        lines.push(`*${t(`summary.team.${g.team}`)}* (${g.total})`);
        for (const r of g.rows) lines.push(`• ${r.label}: ${r.count}`);
    }
    return lines.join('\n');
}

function csvCell(value) {
    const s = String(value ?? '');
    return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Un renglón por evento. BOM al inicio para que Excel respete los acentos. */
export function clipsToCsv(session, labelOf, t) {
    const tags = session?.buttonsSnapshot || [];
    const header = [t('summary.csv.tag'), t('summary.csv.team'), t('summary.csv.time'), t('summary.csv.start'), t('summary.csv.end')];
    const rows = (session?.clips || [])
        .filter((c) => !c.is_open)
        .map((clip) => {
            const tag = tags.find((x) => x.id === clip.tag_type_id);
            return [
                tag ? labelOf(tag) : clip.tag_type_id,
                t(`summary.team.${teamOf(tag)}`),
                clip.t_sec,
                clip.start_sec,
                clip.end_sec,
            ];
        });
    return '\ufeff' + [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
}
