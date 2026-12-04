/* Auxiliares para declarar desafios. XP base por nível: 1 = 20, 2 = 30, 3 = 50. */
export const XP = { 1: 20, 2: 30, 3: 50 };
const base = (track, o) => ({ track, xp: XP[o.level], hints: [], ...o });
export const quiz = (track, o) => base(track, { type: "quiz", ...o });
export const js = (track, o) => base(track, { type: "js", ...o });
export const py = (track, o) => base(track, { type: "py", ...o });
export const sql = (track, o) => base(track, { type: "sql", ordered: false, ...o });
export const html = (track, o) => base(track, { type: "html", ...o });
export const terminal = (track, o) => base(track, { type: "terminal", ...o });
export const git = (track, o) => base(track, { type: "git", ...o });
