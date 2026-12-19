// 戦闘の地図に重ねる天気と時間帯（見た目だけ。戦闘の数値には影響しない）。描画は src/render/atmosphere.ts。
// 章ファイル（chNN.ts）とは別に、章番号 → 設定の表をここに置く。章データ（Chapter）に weather / time があれば、そちらを優先する。
// 各章の雰囲気は、台本（design/script-ch*.md）の開幕・終幕の地の文から決めた。

/** 天気：clear = なし、rain = 雨（細い線）、snow = 雪（ゆっくり舞う粒）、fog = 霧（薄い白）。 */
export type Weather = 'clear' | 'rain' | 'snow' | 'fog';
/** 時間帯：day = 昼（色かぶりなし）、dusk = 夕暮れ（橙）、night = 夜（暗く青い。自軍の周りだけ少し明るい）、dawn = 夜明け（淡い光）、cave = 地下（暗め。自軍の周りだけ明るい）。 */
export type TimeOfDay = 'day' | 'dusk' | 'night' | 'dawn' | 'cave';
export interface Atmosphere { weather: Weather; time: TimeOfDay }
/** 切り替え：stage（段、0 = 1段目）・turn（そのターン以降）を満たす最後の行が効く。 */
export interface AtmosphereStep { stage?: number; turn?: number; weather?: Weather; time?: TimeOfDay }

/** 章番号（1〜10）→ 天気と時間帯の並び。無い章は晴れの昼。 */
export const ATMOSPHERE: Record<number, AtmosphereStep[]> = {
  // 1章「帰郷」：草原・昼。　2章「捜索団の灯」：昼。どちらも晴れ（指定なし）。
  // 3章「師との再会」：森の窪地に残滓の白い光（「霧のように散るもの」）→ 薄い霧。
  3: [{ weather: 'fog' }],
  // 4章「白い髪の護衛」：初夏の宿場町。晴れ。
  // 5章「弓の冒険者」：北東の森、残滓の結晶。木陰に薄い霧。
  5: [{ weather: 'fog' }],
  // 6章「神子と天才」：三日目の朝から日暮れまで持ちこたえる防衛戦（終幕は「日が傾きかけたころ」）→ 後半は夕暮れ。
  6: [{ time: 'day' }, { turn: 7, time: 'dusk' }],
  // 7章「獣の牙」：秋の森。バラクを捕らえた後半は日が傾く（終幕「日が傾くころ」）。
  7: [{ time: 'day' }, { stage: 1, time: 'dusk' }],
  // 8章「残滓の迷宮」：旧鉱山の最深部 → 暗め。
  8: [{ time: 'cave' }],
  // 9章「ロアの城壁」：冬の初め → 雪。
  9: [{ weather: 'snow' }],
  // 10章「本気で生きる」：夜明け前の街道でオルステッドと戦い、後半（「夜が明けきった」）は夜明け。
  10: [{ time: 'night' }, { stage: 1, time: 'dawn' }],
};

/** いまの天気と時間帯。own = 章データの weather / time（あれば優先）。 */
export function atmosphereAt(chapterNo: number, stage: number, turn: number, own?: { weather?: Weather; time?: TimeOfDay }): Atmosphere {
  const a: Atmosphere = { weather: 'clear', time: 'day' };
  for (const s of ATMOSPHERE[chapterNo] ?? []) {
    if ((s.stage ?? 0) > stage || (s.turn ?? 0) > turn) continue;
    if (s.weather) a.weather = s.weather;
    if (s.time) a.time = s.time;
  }
  if (own?.weather) a.weather = own.weather;
  if (own?.time) a.time = own.time;
  return a;
}
