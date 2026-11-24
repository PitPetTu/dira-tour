// ---------------------------------------------------------------------------
// On-site measurement form generator.   node tools/measure-form.mjs
// Produces public/measure.html: a self-contained, mobile-first Hebrew page with
// one section per room, a diagram with numbered arrows (drawn from plan.js),
// auto-save on the device, and export (JSON file / share / text / print).
// ---------------------------------------------------------------------------
import { writeFileSync, readFileSync } from 'node:fs';
import { ROOMS, WALLS } from '../src/scene/plan.js';

const tour = JSON.parse(readFileSync(new URL('../public/tour.json', import.meta.url)));
const nameHe = (id) => tour.rooms.find((r) => r.id === id)?.name.he ?? id;

// Each item: [code, label, estimate (cm) | null, geometry | null, kind]
// geometry: ['h', x0, x1, z] horizontal arrow, ['v', z0, z1, x] vertical arrow (plan metres)
// kind: 'num' (default, cm) | 'int' | 'dir' (compass select) | 'yesno'
const SECTIONS = [
  { id: 'general', title: 'כללי', intro: 'מדידות שחוזרות בכל הדירה.', items: [
    ['G1', 'גובה תקרה בסלון (רצפה עד תקרה)', 260],
    ['G2', 'גובה מתחת לתקרה המונמכת (מעל הטלוויזיה/המעבר)', 236],
    ['G3', 'עובי קיר חיצוני (למדוד בפתח החלון של חדר השינה)', 25],
    ['G4', 'עובי מחיצה פנימית (למדוד בפתח דלת חדר הרחצה)', 12],
    ['G5', 'עובי קיר הממ"ד (למדוד בפתח דלת הממ"ד)', 30],
    ['G6', 'לאיזה כיוון פונה הויטרינה של הסלון? (מצפן בטלפון)', null, null, 'dir'],
    ['G7', 'מספר הקומה', 3, null, 'int'],
  ] },
  { id: 'living', title: nameHe('living'), intro: 'קירות: "קיר הויטרינה" (למרפסת), "קיר הכניסה" (עם קיר הטיח), "קיר הספה", "קיר הטלוויזיה".', items: [
    ['L1', 'אורך הסלון: מהויטרינה עד קיר הכניסה', 840, ['h', 0, 8.4, 2.4]],
    ['L2', 'רוחב הסלון: מקיר הספה עד קיר הטלוויזיה', 480, ['v', 0, 4.8, 3.1]],
    ['L3', 'רוחב הויטרינה הכולל (מסגרת עד מסגרת)', 470, ['v', 0.05, 4.75, 0.35]],
    ['L4', 'גובה הויטרינה (רצפה עד המסגרת העליונה)', 230],
    ['L5', 'רוחב המעבר כשדלת ההזזה פתוחה לגמרי', 112, ['v', 3.6, 4.72, 0.9]],
    ['L6', 'לאורך קיר הטלוויזיה: מפינת הויטרינה עד תחילת המעבר למסדרון', 480, ['h', 0, 4.8, 4.62]],
    ['L7', 'רוחב המעבר למסדרון', 110, ['h', 4.8, 5.9, 4.62]],
    ['L8', 'לאורך קיר הטלוויזיה: מסוף המעבר עד פינת המטבח', 250, ['h', 5.9, 8.4, 4.62]],
    ['L9', 'מפינת קיר הספה עד משקוף דלת הכניסה', 15, ['v', 0, 0.15, 7.95]],
    ['L10', 'רוחב דלת הכניסה (פתח נטו בין המשקופים)', 90, ['v', 0.15, 1.05, 8.1]],
    ['L11', 'גובה דלת הכניסה', 210],
    ['L12', 'רוחב קיר הטיח הדקורטיבי (מהדלת עד הפתח למטבח)', 115, ['v', 1.05, 2.2, 8.1]],
    ['L13', 'רוחב הפתח למטבח', 180, ['v', 2.2, 4.0, 8.1]],
    ['L14', 'עומק התקרה המונמכת (מקיר הטלוויזיה)', 85, ['v', 3.95, 4.8, 3.55]],
  ] },
  { id: 'kitchen', title: nameHe('kitchen'), intro: 'קירות: "קיר הכיור" (המשטח הארוך), "קיר החלון", "קיר המקרר והתנור", "הקיר הצפוני" (מעל המשטח הפינתי).', items: [
    ['K1', 'אורך המטבח: מהקיר הצפוני עד קיר החלון', 340, ['v', 2.2, 5.6, 9.55]],
    ['K2', 'רוחב המטבח: מקיר המקרר עד קיר הכיור', 248, ['h', 8.52, 11.0, 4.5]],
    ['K3', 'אורך משטח העבודה הראשי (לאורך קיר הכיור)', 340, ['v', 2.2, 5.6, 10.7]],
    ['K4', 'עומק משטח העבודה (מהקיר עד שפת המשטח)', 60],
    ['K5', 'גובה משטח העבודה מהרצפה', 91],
    ['K6', 'אורך המשטח הפינתי (עד הפאנל השמנת)', 107, ['h', 9.33, 10.4, 2.5]],
    ['K7', 'מהקיר הצפוני עד מרכז הכיור', 89, ['v', 2.2, 3.09, 10.55]],
    ['K8', 'רוחב הכיור (פנימי)', 54],
    ['K9', 'עומק הכיור (פנימי)', 42],
    ['K10', 'מהקיר הצפוני עד מרכז הכיריים', 250, ['v', 2.2, 4.7, 10.9]],
    ['K11', 'רוחב הכיריים', 60],
    ['K12', 'רוחב חלון המטבח', 150, ['h', 9.35, 10.85, 5.42]],
    ['K13', 'גובה חלון המטבח', 107],
    ['K14', 'גובה אדן החלון מהרצפה', 108],
    ['K15', 'מקיר הכיור עד קצה החלון', 15, ['h', 10.85, 11.0, 5.25]],
    ['K16', 'רוחב עמודת התנור', 60],
    ['K17', 'רוחב המקרר (או הנישה שלו)', 90],
    ['K18', 'גובה תחתית הארונות העליונים מהרצפה', 152],
    ['K19', 'עומק הארונות העליונים', 34],
  ] },
  { id: 'balcony', title: nameHe('balcony'), intro: '', items: [
    ['B1', 'אורך המרפסת (לאורך הויטרינה)', 480, ['v', 0, 4.8, -1.15]],
    ['B2', 'עומק המרפסת: מהויטרינה עד המעקה', 208, ['h', -2.2, -0.12, 2.4]],
    ['B3', 'גובה המעקה', 100],
    ['B4', 'גובה גג הבד בצד הקיר', 255],
    ['B5', 'גובה גג הבד בקצה (מעל המעקה)', 155],
  ] },
  { id: 'hallway', title: nameHe('hallway'), intro: 'כל המרחקים נמדדים מתחילת המסדרון (הקצה הקרוב לסלון), לאורך הקיר.', items: [
    ['H1', 'אורך המסדרון: מהסלון עד דלת מרפסת הגג', 708, ['v', 4.92, 12.0, 5.35]],
    ['H2', 'רוחב המסדרון', 110, ['h', 4.8, 5.9, 10.6]],
    ['H3', 'מתחילת המסדרון עד דלת חדר השינה', 23, ['v', 4.92, 5.15, 4.95]],
    ['H4', 'מתחילת המסדרון עד דלת חדר הרחצה', 63, ['v', 4.92, 5.55, 5.78]],
    ['H5', 'מתחילת המסדרון עד דלת שירותי האורחים', 268, ['v', 4.92, 7.6, 5.6]],
    ['H6', 'מתחילת המסדרון עד דלת הממ"ד', 393, ['v', 4.92, 8.85, 5.1]],
    ['H7', 'רוחב דלת מרפסת הגג', 100, ['h', 4.85, 5.85, 11.75]],
    ['H8', 'גובה דלת מרפסת הגג', 220],
  ] },
  { id: 'bedroom', title: nameHe('bedroom'), intro: 'קירות: "קיר החלון", "קיר הדלת", "קיר ראש המיטה", "הקיר המשותף עם הממ"ד".', items: [
    ['R1', 'רוחב החדר: מקיר החלון עד קיר הדלת', 348, ['h', 1.2, 4.68, 7.95]],
    ['R2', 'עומק החדר: מקיר ראש המיטה עד הקיר הנגדי', 348, ['v', 4.92, 8.4, 4.3]],
    ['R3', 'רוחב החלון', 180, ['v', 5.75, 7.55, 1.55]],
    ['R4', 'גובה החלון', 180],
    ['R5', 'גובה אדן החלון מהרצפה', 45],
    ['R6', 'מקיר ראש המיטה עד תחילת החלון', 83, ['v', 4.92, 5.75, 1.4]],
    ['R7', 'רוחב הדלת (פתח נטו)', 80, ['v', 5.15, 5.95, 4.5]],
    ['R8', 'מקיר ראש המיטה עד משקוף הדלת', 23, ['v', 4.92, 5.15, 4.45]],
    ['R9', 'ארון קיר: רוחב (0 אם אין)', null],
    ['R10', 'ארון קיר: עומק', null],
  ] },
  { id: 'mamad', title: nameHe('mamad'), intro: 'קירות: "קיר החלון", "קיר הדלת" (למסדרון), "הקיר הצפוני" (משותף עם חדר השינה).', items: [
    ['M1', 'רוחב החדר: מקיר החלון עד קיר הדלת', 325, ['h', 1.25, 4.5, 10.25]],
    ['M2', 'עומק החדר: מהקיר הצפוני עד הקיר הנגדי', 270, ['v', 8.7, 11.4, 2.0]],
    ['M3', 'רוחב החלון', 90, ['v', 9.6, 10.5, 1.5]],
    ['M4', 'גובה החלון', 100],
    ['M5', 'גובה אדן החלון מהרצפה', 100],
    ['M6', 'מהקיר הצפוני עד תחילת החלון', 90, ['v', 8.7, 9.6, 1.4]],
    ['M7', 'רוחב דלת הממ"ד (פתח נטו)', 80, ['v', 8.85, 9.65, 4.3]],
    ['M8', 'גובה דלת הממ"ד', 205],
    ['M9', 'מהקיר הצפוני עד משקוף הדלת', 15, ['v', 8.7, 8.85, 4.25]],
    ['M10', 'גובה התקרה בממ"ד', 260],
  ] },
  { id: 'bathroom', title: nameHe('bathroom'), intro: 'קירות: "קיר הדלת", "קיר המראה" (ארון הכיור), "קיר העץ" (האסלה והמקלחת), "הקיר הדרומי".', items: [
    ['T1', 'רוחב: מקיר הדלת עד קיר העץ', 238, ['h', 6.02, 8.4, 6.85]],
    ['T2', 'עומק: מקיר המראה עד הקיר הנגדי', 238, ['v', 4.92, 7.3, 6.95]],
    ['T3', 'רוחב הדלת (פתח נטו)', 80, ['v', 5.55, 6.35, 6.08]],
    ['T4', 'מקיר המראה עד משקוף הדלת', 63, ['v', 4.92, 5.55, 6.08]],
    ['T5', 'רוחב ארון הכיור', 80, ['h', 6.45, 7.25, 5.55]],
    ['T6', 'עומק ארון הכיור (כולל המשטח)', 49],
    ['T7', 'גובה המשטח מהרצפה', 86],
    ['T8', 'מקיר הדלת עד ארון הכיור', 43, ['h', 6.02, 6.45, 5.45]],
    ['T9', 'מקיר המראה עד מרכז האסלה', 66, ['v', 4.92, 5.58, 8.0]],
    ['T10', 'בליטת האסלה מהקיר', 52],
    ['T11', 'אורך המקלחת לאורך קיר העץ', 110, ['v', 6.2, 7.3, 8.25]],
    ['T12', 'אורך מחיצת הזכוכית', 82, ['h', 7.58, 8.4, 6.35]],
    ['T13', 'גובה מחיצת הזכוכית', 200],
    ['T14', 'חלון: רוחב', 47],
    ['T15', 'חלון: גובה', 95],
    ['T16', 'חלון: גובה אדן מהרצפה', 120],
    ['T17', 'מקיר העץ עד קצה החלון', 48, ['h', 7.92, 8.4, 4.99]],
    ['T18', 'גובה חיפוי הקרמיקה (אם עד התקרה – לרשום את גובה התקרה)', 260],
  ] },
  { id: 'wc', title: nameHe('wc'), intro: 'קירות: "קיר הדלת", "קיר האסלה", "קיר הכיור", "קיר המתלים".', items: [
    ['W1', 'רוחב: מקיר הדלת עד קיר האסלה', 178, ['h', 6.02, 7.8, 8.6]],
    ['W2', 'עומק: מקיר המתלים עד קיר הכיור', 198, ['v', 7.42, 9.4, 6.4]],
    ['W3', 'רוחב הדלת (פתח נטו)', 70, ['v', 7.6, 8.3, 6.15]],
    ['W4', 'מקיר המתלים עד משקוף הדלת', 18, ['v', 7.42, 7.6, 6.15]],
    ['W5', 'מקיר המתלים עד מרכז האסלה', 78, ['v', 7.42, 8.2, 7.45]],
    ['W6', 'בליטת האסלה מהקיר (כולל המיכל)', 60],
    ['W7', 'רוחב ארון הכיור', 76, ['h', 6.52, 7.28, 9.2]],
    ['W8', 'עומק ארון הכיור', 44],
    ['W9', 'גובה חיפוי הקרמיקה', 205],
  ] },
  { id: 'terrace', title: nameHe('terrace'), intro: '', items: [
    ['P1', 'רוחב המרפסת (מהמעקה הפתוח עד הקיר הנגדי)', 720, ['h', 1.2, 8.4, 15.8]],
    ['P2', 'עומק המרפסת: מקיר הבית עד הקיר הרחוק', 425, ['v', 12.25, 16.5, 2.0]],
    ['P3', 'מדלת היציאה עד הפינה (צד המחסן הקטן – הרחוק מהדלת)', 255, ['h', 5.85, 8.4, 12.6]],
    ['P4', 'גובה המעקה עם הנוף', 110],
    ['P5', 'גובה הקיר הרחוק (מול הבית)', 200],
    ['P6', 'גובה הקיר הצדדי (לשכן)', 240],
    ['P7', 'גובה הפרגולה (רצפה עד קורה תחתונה)', 255],
    ['P8', 'מספר עמודי הפרגולה', 3, null, 'int'],
  ] },
];

// ---------------------------------------------------------------- diagrams
function diagram(roomId, items) {
  const room = ROOMS.find((r) => r.id === roomId);
  if (!room) return '';
  const [a, b, c, d] = room.rects[0], pad = 0.9;
  const vx0 = a - pad, vz0 = b - pad, vw = c - a + pad * 2, vh = d - b + pad * 2;
  let s = '';
  for (const r of ROOMS) for (const [p, q, u, v] of r.rects)
    s += `<rect x="${p}" y="${q}" width="${u - p}" height="${v - q}" class="${r.id === roomId ? 'rh' : 'ro'}"/>`;
  for (const w of WALLS) {
    const ops = (w.openings || []).slice().sort((p, q) => p.from - q.from);
    let cur = w.from; const segs = [];
    for (const op of ops) { segs.push([cur, op.from]); cur = op.to; }
    segs.push([cur, w.to]);
    for (const [p, q] of segs) if (q > p) s += w.axis === 'x'
      ? `<rect x="${p}" y="${w.at - w.t / 2}" width="${q - p}" height="${w.t}" class="w"/>`
      : `<rect x="${w.at - w.t / 2}" y="${p}" width="${w.t}" height="${q - p}" class="w"/>`;
    for (const op of ops) if (op.kind === 'window' || op.kind === 'glazing') s += w.axis === 'x'
      ? `<rect x="${op.from}" y="${w.at - 0.03}" width="${op.to - op.from}" height="0.06" class="win"/>`
      : `<rect x="${w.at - 0.03}" y="${op.from}" width="0.06" height="${op.to - op.from}" class="win"/>`;
  }
  const tr = Math.max(0.12, vw * 0.028), lw = tr * 0.16;   // tag radius scales with the room so it stays legible
  for (const [code, , , g] of items) {
    if (!g) continue;
    const [t, p, q, at] = g;
    const [x1, y1, x2, y2] = t === 'h' ? [p, at, q, at] : [at, p, at, q];
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="ar" style="stroke-width:${lw.toFixed(3)}"/>`;
    for (const [ex, ey] of [[x1, y1], [x2, y2]]) s += t === 'h' ? `<line x1="${ex}" y1="${ey - tr * 0.6}" x2="${ex}" y2="${ey + tr * 0.6}" class="ar" style="stroke-width:${lw.toFixed(3)}"/>` : `<line x1="${ex - tr * 0.6}" y1="${ey}" x2="${ex + tr * 0.6}" y2="${ey}" class="ar" style="stroke-width:${lw.toFixed(3)}"/>`;
    s += `<g class="tag" data-code="${code}"><circle cx="${mx}" cy="${my}" r="${tr.toFixed(3)}"/><text x="${mx}" y="${(my + tr * 0.36).toFixed(3)}" style="font-size:${(tr * 0.95).toFixed(3)}px">${code}</text></g>`;
  }
  return `<svg viewBox="${vx0} ${vz0} ${vw} ${vh}" class="dg" preserveAspectRatio="xMidYMid meet">${s}</svg>`;
}

const DIRS = ['צפון', 'צפון-מזרח', 'מזרח', 'דרום-מזרח', 'דרום', 'דרום-מערב', 'מערב', 'צפון-מערב'];
const sectionsHtml = SECTIONS.map((sec) => `
<section id="sec-${sec.id}" data-sec="${sec.id}">
  <h2><span>${sec.title}</span><small class="prog" data-prog="${sec.id}"></small></h2>
  ${sec.intro ? `<p class="intro">${sec.intro}</p>` : ''}
  ${sec.id === 'general' ? '' : diagram(sec.id, sec.items)}
  <div class="items">
  ${sec.items.map(([code, label, est, , kind = 'num']) => `
    <div class="it" data-code="${code}">
      <label for="f-${code}"><b class="code">${code}</b> ${label}</label>
      <div class="row">
        ${kind === 'dir'
          ? `<select id="f-${code}" data-code="${code}"><option value="">—</option>${DIRS.map((d) => `<option>${d}</option>`).join('')}</select>`
          : `<input id="f-${code}" data-code="${code}" type="number" inputmode="decimal" step="${kind === 'int' ? 1 : 0.5}" min="0"><span class="unit">${kind === 'int' ? '' : 'ס"מ'}</span>`}
        <span class="est">${est != null && kind !== 'dir' ? `הערכה: ${est}` : ''}</span>
      </div>
      <div class="warn" hidden></div>
    </div>`).join('')}
  </div>
  <label class="notes-l" for="n-${sec.id}">הערות / דברים שלא ברשימה</label>
  <textarea id="n-${sec.id}" data-note="${sec.id}" rows="2" placeholder="לדוגמה: יש ארון חשמל בקיר, הדלת נפתחת לצד השני…"></textarea>
</section>`).join('');

const spec = SECTIONS.map((s) => ({ id: s.id, title: s.title, items: s.items.map(([code, label, est, , kind = 'num']) => ({ code, label, est, kind })) }));

const html = `<!doctype html>
<html lang="he" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#1f2124">
<title>מדידות בדירה – ${tour.apartment.name.he}</title>
<style>
:root{--ink:#1f2124;--muted:#6b6f75;--acc:#b9853f;--ok:#2e7d32;--line:#e4e1da}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Arial,sans-serif;color:var(--ink);background:#f4f2ee;font-size:16px}
header{position:sticky;top:0;z-index:5;background:var(--ink);color:#fff;padding:10px 14px 8px;box-shadow:0 2px 10px rgba(0,0,0,.2)}
header h1{font-size:17px;margin:0 0 6px}
.bar{height:6px;border-radius:4px;background:rgba(255,255,255,.2);overflow:hidden}.bar i{display:block;height:100%;width:0;background:var(--acc);transition:width .3s}
.meta{display:flex;justify-content:space-between;font-size:12px;opacity:.85;margin-top:4px}
nav{display:flex;gap:6px;overflow-x:auto;padding:8px 2px 2px;scrollbar-width:none}nav::-webkit-scrollbar{display:none}
nav a{flex:none;color:#fff;text-decoration:none;font-size:13px;background:rgba(255,255,255,.12);padding:5px 10px;border-radius:99px;white-space:nowrap}
nav a.done{background:var(--ok)}
main{max-width:720px;margin:0 auto;padding:12px}
.card,section{background:#fff;border-radius:14px;padding:14px;margin-bottom:14px;box-shadow:0 1px 4px rgba(0,0,0,.06)}
.card h2,section h2{font-size:18px;margin:0 0 6px;display:flex;justify-content:space-between;align-items:center}
.prog{font-size:12px;color:var(--muted);font-weight:500}.prog.full{color:var(--ok)}
.intro{color:var(--muted);font-size:14px;margin:0 0 8px}
ul.tips{margin:6px 0 0;padding-inline-start:18px;font-size:14px;line-height:1.5}
.dg{width:100%;max-height:300px;display:block;margin:4px 0 10px;background:#fbfaf7;border-radius:10px}
.dg .rh{fill:#f3e7d3}.dg .ro{fill:#f1f0ee}.dg .w{fill:#3a3a3a}.dg .win{fill:#6aa6d6}
.dg .ar{stroke:#c0392b;stroke-width:.035}.dg .tag circle{fill:#c0392b}.dg .tag{cursor:pointer}.dg .tag text{fill:#fff;font-weight:bold;font-family:Arial;text-anchor:middle}
.dg .tag.done circle{fill:var(--ok)}
.it{border-top:1px solid var(--line);padding:10px 0}
.it label{display:block;font-size:15px;line-height:1.35;margin-bottom:6px}
.code{display:inline-block;min-width:34px;text-align:center;background:#c0392b;color:#fff;border-radius:6px;font-size:12px;padding:1px 5px;margin-inline-end:4px}
.it.done .code{background:var(--ok)}
.row{display:flex;align-items:center;gap:8px}
input[type=number],select{width:120px;font-size:20px;padding:8px 10px;border:1.5px solid #cfcac0;border-radius:10px;background:#fff;direction:ltr;text-align:center}
select{width:auto;font-size:16px;direction:rtl}
input:focus,select:focus,textarea:focus{outline:none;border-color:var(--acc);box-shadow:0 0 0 3px rgba(185,133,63,.2)}
.unit{color:var(--muted);font-size:14px}.est{margin-inline-start:auto;color:var(--muted);font-size:13px}
.warn{margin-top:6px;font-size:13px;background:#fff4d6;color:#7a5a00;border-radius:8px;padding:5px 8px}
.notes-l{display:block;font-size:14px;color:var(--muted);margin-top:10px}
textarea{width:100%;font:inherit;font-size:15px;border:1.5px solid #cfcac0;border-radius:10px;padding:8px;margin-top:4px;resize:vertical}
.actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.actions button,.actions label.btn{font:inherit;font-size:15px;font-weight:600;padding:12px;border-radius:12px;border:0;background:#ece8e1;color:var(--ink);cursor:pointer;text-align:center}
.actions .primary{background:var(--ink);color:#fff;grid-column:1/3}
#toast{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);background:var(--ink);color:#fff;padding:10px 16px;border-radius:10px;font-size:14px;z-index:9;display:none}
@media print{header,nav,.actions,#toast,.no-print{display:none!important}body{background:#fff}section{box-shadow:none;break-inside:avoid;border:1px solid #ccc}input,select{border:0;font-size:14px;width:auto}.est{font-size:11px}}
</style></head>
<body>
<header>
  <h1>📏 מדידות בדירה</h1>
  <div class="bar"><i id="bar"></i></div>
  <div class="meta"><span id="count"></span><span id="saved">נשמר במכשיר</span></div>
  <nav id="nav">${SECTIONS.map((s) => `<a href="#sec-${s.id}" data-nav="${s.id}">${s.title}</a>`).join('')}<a href="#finish">סיום ושליחה</a></nav>
</header>
<main>
  <div class="card no-print">
    <h2>איך מודדים</h2>
    <ul class="tips">
      <li>כל המידות ב<b>סנטימטרים</b>. מספיק לדייק לחצי ס"מ.</li>
      <li>מומלץ מד-מרחק לייזר. אורך קיר מודדים מקיר לקיר בגובה כ-1 מטר, <b>בלי</b> הפאנל (השיפולים).</li>
      <li>חלון: רוחב וגובה של הפתח בקיר (בין הטיח, לא המסגרת), ו<b>גובה אדן</b> מהרצפה עד תחתית הפתח.</li>
      <li>דלת: <b>פתח נטו</b> – המרחק בין שני צדי המשקוף כשהדלת פתוחה.</li>
      <li>בכל חדר יש שרטוט: המספר האדום על החץ הוא הקוד של המידה ברשימה. כשממלאים – הוא נהיה ירוק.</li>
      <li>ה"הערכה" היא המידה שבתכנית כרגע. אם המדידה שונה בהרבה – תופיע בקשה לבדוק שוב.</li>
      <li>אפשר לדלג על מה שלא נגיש. הכל נשמר אוטומטית בטלפון – אפשר לסגור ולחזור.</li>
      <li>כדאי לצלם כל חדר מכמה פינות ולשלוח את התמונות יחד עם הקובץ.</li>
    </ul>
  </div>
  ${sectionsHtml}
  <section id="finish" class="no-print-border">
    <h2>סיום ושליחה</h2>
    <label class="notes-l" for="n-extra">חללים או פרטים שלא מופיעים בכלל (חדרים נוספים, ארונות, מחסן, נישות…)</label>
    <textarea id="n-extra" data-note="extra" rows="3"></textarea>
    <label class="notes-l" for="who">מי מדד ומתי</label>
    <textarea id="who" data-note="who" rows="1"></textarea>
    <div class="actions" style="margin-top:12px">
      <button class="primary" id="share">שליחה (WhatsApp / מייל)</button>
      <button id="dl">הורדת קובץ נתונים</button>
      <button id="copy">העתקת סיכום כטקסט</button>
      <button id="print">הדפסה / PDF</button>
      <label class="btn" for="imp">טעינת קובץ קודם</label>
      <button id="reset">ניקוי הכל</button>
    </div>
    <input type="file" id="imp" accept=".json,application/json" hidden>
    <p class="intro" style="margin-top:10px">את <b>קובץ הנתונים (JSON)</b> שלחו אליי – ממנו אעדכן את התכנית האדריכלית ואת הסיור התלת-ממדי.</p>
  </section>
</main>
<div id="toast"></div>
<script>
const SPEC = ${JSON.stringify(spec)};
const KEY = 'measure:${tour.apartment.name.en}';
const ALL = SPEC.flatMap(s => s.items);
let state = { values: {}, notes: {} };
try { state = Object.assign(state, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
function toast(m){ const t=$('#toast'); t.textContent=m; t.style.display='block'; clearTimeout(toast.t); toast.t=setTimeout(()=>t.style.display='none',2500); }
function save(){ state.updated = new Date().toISOString(); localStorage.setItem(KEY, JSON.stringify(state)); $('#saved').textContent = 'נשמר ' + new Date().toLocaleTimeString('he-IL',{hour:'2-digit',minute:'2-digit'}); }
function check(code){
  const it = ALL.find(i => i.code === code), v = state.values[code], box = $('.it[data-code="'+code+'"]');
  const filled = v !== undefined && v !== '';
  box.classList.toggle('done', filled);
  $$('.tag[data-code="'+code+'"]').forEach(t => t.classList.toggle('done', filled));
  const w = box.querySelector('.warn');
  if (filled && it.est && it.kind === 'num') {
    const n = +v, diff = Math.abs(n - it.est);
    if (it.est >= 50 && n < 20) { w.hidden=false; w.textContent='נראה כמו מטרים? יש לרשום בסנטימטרים (למשל 340 ולא 3.4).'; return; }
    if (diff > Math.max(15, it.est * 0.2)) { w.hidden=false; w.textContent='רחוק מההערכה ('+it.est+'). כדאי למדוד שוב – אם זה נכון, מצוין, זה בדיוק מה שצריך לתקן.'; return; }
  }
  w.hidden = true;
}
function progress(){
  const done = ALL.filter(i => state.values[i.code] !== undefined && state.values[i.code] !== '').length;
  $('#bar').style.width = (done / ALL.length * 100) + '%';
  $('#count').textContent = done + ' מתוך ' + ALL.length + ' מידות';
  for (const s of SPEC) {
    const d = s.items.filter(i => state.values[i.code] !== undefined && state.values[i.code] !== '').length;
    const el = $('[data-prog="'+s.id+'"]'); el.textContent = d + '/' + s.items.length; el.classList.toggle('full', d === s.items.length);
    $('[data-nav="'+s.id+'"]').classList.toggle('done', d === s.items.length);
  }
}
function load(){
  for (const el of $$('[data-code]')) if (el.matches('input,select')) el.value = state.values[el.dataset.code] ?? '';
  for (const el of $$('[data-note]')) el.value = state.notes[el.dataset.note] ?? '';
  ALL.forEach(i => check(i.code)); progress();
}
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.code && el.matches('input,select')) { if (el.value === '') delete state.values[el.dataset.code]; else state.values[el.dataset.code] = el.type === 'number' ? +el.value : el.value; check(el.dataset.code); progress(); save(); }
  else if (el.dataset.note) { state.notes[el.dataset.note] = el.value; save(); }
});
// Enter / "next" on the phone keyboard jumps to the next field
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || !e.target.matches('input[type=number]')) return;
  e.preventDefault(); const f = $$('input[type=number],select'); const i = f.indexOf(e.target); f[i+1]?.focus();
});
// tapping a code on a diagram focuses its field
document.addEventListener('click', e => { const t = e.target.closest('.tag'); if (t) { const f = $('#f-'+t.dataset.code); f.scrollIntoView({block:'center'}); f.focus(); } });
function payload(){ return { type: 'apartment-measurements', apartment: '${tour.apartment.name.en}', units: 'cm', exported: new Date().toISOString(), values: state.values, notes: state.notes,
  items: ALL.map(i => ({ code: i.code, label: i.label, estimate: i.est, value: state.values[i.code] ?? null })) }; }
function fileName(){ return 'measurements-' + new Date().toISOString().slice(0,10) + '.json'; }
function summary(){
  const lines = ['מדידות בדירה – ' + new Date().toLocaleDateString('he-IL')];
  for (const s of SPEC) { lines.push('', '■ ' + s.title); for (const i of s.items) { const v = state.values[i.code]; lines.push(i.code + ' ' + i.label + ': ' + (v ?? '—') + (i.kind==='num' && v!==undefined ? ' ס"מ' : '')); } if (state.notes[s.id]) lines.push('הערות: ' + state.notes[s.id]); }
  if (state.notes.extra) lines.push('', 'נוסף: ' + state.notes.extra);
  if (state.notes.who) lines.push('מדד: ' + state.notes.who);
  return lines.join('\\n');
}
function download(){ const b = new Blob([JSON.stringify(payload(), null, 2)], {type:'application/json'}); const a = Object.assign(document.createElement('a'), {href: URL.createObjectURL(b), download: fileName()}); a.click(); setTimeout(()=>URL.revokeObjectURL(a.href), 2000); toast('הקובץ ירד לתיקיית ההורדות'); }
$('#dl').onclick = download;
$('#share').onclick = async () => {
  const file = new File([JSON.stringify(payload(), null, 2)], fileName(), {type:'application/json'});
  try {
    if (navigator.canShare && navigator.canShare({files:[file]})) { await navigator.share({files:[file], title:'מדידות בדירה', text:'מדידות בדירה (קובץ נתונים)'}); return; }
  } catch (e) { if (e.name === 'AbortError') return; }
  download();
};
$('#copy').onclick = async () => { try { await navigator.clipboard.writeText(summary()); toast('הסיכום הועתק'); } catch { const t=document.createElement('textarea'); t.value=summary(); document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); toast('הסיכום הועתק'); } };
$('#print').onclick = () => print();
$('#reset').onclick = () => { if (confirm('למחוק את כל המידות שהוזנו?')) { state = {values:{}, notes:{}}; save(); load(); } };
$('#imp').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const d = JSON.parse(await f.text()); state = { values: d.values || {}, notes: d.notes || {} }; save(); load(); toast('הנתונים נטענו'); } catch { toast('הקובץ לא תקין'); } e.target.value=''; };
load();
</script>
</body></html>`;

writeFileSync(new URL('../public/measure.html', import.meta.url), html);
console.log(`public/measure.html written · ${spec.reduce((n, s) => n + s.items.length, 0)} measurements in ${spec.length} sections`);
