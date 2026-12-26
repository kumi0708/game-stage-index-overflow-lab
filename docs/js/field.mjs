// 平行な電極にはさまれた10×10点の電位。101番目から先には、電位ではない設定値が並ぶ
export const N = 10, POINTS = N * N, HIGH = 100;
export const SETTINGS = [['温度', 'Temperature', 293], ['画面の幅', 'Screen width', 320], ['コマ数', 'Frame rate', 60], ['音量', 'Volume', 80], ['年', 'Year', 2026], ['保存回数', 'Saves', 7], ['明るさ', 'Brightness', 255], ['言語', 'Language', 1], ['時', 'Hour', 21], ['分', 'Minute', 48]];
/** 番号は縦に数える。1〜10番が左の列、91〜100番が右の列 */
export const create = () => { const m = new Float64Array(POINTS + N); SETTINGS.forEach((s, i) => { m[POINTS + i] = s[2]; }); return m; };
/** 1回なぞる。となりの点の平均に近づける。limit 番までは「点」とみなして読む */
export function relax(m, limit = POINTS) {
  for (let c = 0; c < N; c++) for (let r = 0; r < N; r++) {
    const i = c * N + r, left = c ? m[i - N] : HIGH;
    const right = i + N < limit ? m[i + N] : 0; // 右端のとなりは0Vの電極。limit が100なら正しい
    let sum = left + right, n = 2; if (r) { sum += m[i - 1]; n++; } if (r < N - 1) { sum += m[i + 1]; n++; }
    m[i] = sum / n;
  }
}
/** 左の電極から入る電流と、右の電極へ出る電流。電荷が保存すれば等しい */
export function currents(m) { let a = 0, b = 0; for (let r = 0; r < N; r++) { a += HIGH - m[r]; b += m[POINTS - N + r]; } return [a, b]; }
/** 点の電場。右端では、計算が読んだのと同じ値を使う */
export function fieldAt(m, c, r, limit = POINTS) { const at = (x, y) => x < 0 ? HIGH : x >= N ? POINTS + y < limit ? m[POINTS + y] : 0 : m[x * N + Math.max(0, Math.min(N - 1, y))]; return [(at(c - 1, r) - at(c + 1, r)) / 2, (at(c, r - 1) - at(c, r + 1)) / 2]; }
