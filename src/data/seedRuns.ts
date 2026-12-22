import type { ProfileSettings, RunRecord } from '../types'

// A gentle loop around KLCC Park / Titiwangsa-inspired coordinates for demo GPX map preview
const SAMPLE_OUTDOOR_LOOP: [number, number][] = [
  [3.1538, 101.7131],
  [3.1544, 101.7139],
  [3.1549, 101.7151],
  [3.1552, 101.7163],
  [3.1546, 101.7172],
  [3.1535, 101.7174],
  [3.1524, 101.7169],
  [3.1519, 101.7157],
  [3.1521, 101.7145],
  [3.1528, 101.7135],
  [3.1538, 101.7131],
]

const SAMPLE_LAKE_LOOP: [number, number][] = [
  [3.1768, 101.7034],
  [3.1782, 101.7042],
  [3.1794, 101.7056],
  [3.1798, 101.7073],
  [3.1789, 101.7087],
  [3.1773, 101.7091],
  [3.1758, 101.7082],
  [3.1751, 101.7066],
  [3.1755, 101.7049],
  [3.1768, 101.7034],
]

function makeRun(
  id: string,
  runDate: string,
  runType: 'treadmill' | 'outdoor',
  distanceKm: number,
  durationSec: number,
  source: RunRecord['source'],
  options?: Partial<Pick<RunRecord, 'steps' | 'calories' | 'note' | 'gpxTrack'>>
): RunRecord {
  return {
    id,
    runDate,
    runType,
    distanceKm,
    durationSec,
    paceSecPerKm: durationSec / distanceKm,
    steps: options?.steps ?? Math.round(distanceKm * 1285),
    calories: options?.calories ?? Math.round(distanceKm * 62),
    note: options?.note,
    source,
    gpxTrack: options?.gpxTrack,
    createdAt: `${runDate}T20:30:00Z`,
  }
}

export const SEED_RUNS: RunRecord[] = [
  // December 2026 (current month)
  makeRun('dec-01', '2026-12-01', 'treadmill', 5.0, 1980, 'photo_manual', {
    steps: 6420,
    note: '十二月第一晚，慢一点也没关系。',
  }),
  makeRun('dec-03', '2026-12-03', 'treadmill', 6.2, 2410, 'ios_shortcut', {
    steps: 7940,
    note: '下班后空调房跑感很稳。',
  }),
  makeRun('dec-05', '2026-12-05', 'outdoor', 7.5, 2940, 'gpx', {
    steps: 9610,
    note: '雨后公园空气清亮，晚风刚好。',
    gpxTrack: SAMPLE_OUTDOOR_LOOP,
  }),
  makeRun('dec-07', '2026-12-07', 'treadmill', 4.5, 1785, 'photo_manual', {
    steps: 5790,
    note: '轻恢复，出点微汗就停。',
  }),
  makeRun('dec-09', '2026-12-09', 'treadmill', 6.8, 2590, 'photo_manual', {
    steps: 8730,
    note: '最后 800 米略微提速。',
  }),
  makeRun('dec-11', '2026-12-11', 'treadmill', 5.5, 2110, 'ios_shortcut', {
    steps: 7080,
    note: '听完一期播客刚好结束。',
  }),
  makeRun('dec-13', '2026-12-13', 'outdoor', 8.4, 3260, 'gpx', {
    steps: 10840,
    note: '清晨环湖一圈，遇到几只慢吞吞的猫。',
    gpxTrack: SAMPLE_LAKE_LOOP,
  }),
  makeRun('dec-15', '2026-12-15', 'treadmill', 6.0, 2295, 'photo_manual', {
    steps: 7710,
    note: '坡度 1.5%，呼吸比上周顺。',
  }),
  makeRun('dec-18', '2026-12-18', 'treadmill', 7.0, 2630, 'photo_manual', {
    steps: 8990,
    note: '状态很好，配速进 6:16 了。',
  }),
  makeRun('dec-20', '2026-12-20', 'treadmill', 5.3, 2045, 'manual', {
    steps: 6810,
    note: '忘带手机，凭仪表盘记下。',
  }),

  // November 2026 (comparison month)
  makeRun('nov-02', '2026-11-02', 'treadmill', 4.2, 1740, 'photo_manual', { steps: 5400 }),
  makeRun('nov-05', '2026-11-05', 'treadmill', 5.0, 2040, 'photo_manual', { steps: 6410 }),
  makeRun('nov-08', '2026-11-08', 'outdoor', 6.0, 2460, 'gpx', {
    steps: 7710,
    note: '傍晚户外小跑，顺路买咖啡。',
    gpxTrack: SAMPLE_OUTDOOR_LOOP,
  }),
  makeRun('nov-11', '2026-11-11', 'treadmill', 5.2, 2090, 'ios_shortcut', { steps: 6690 }),
  makeRun('nov-14', '2026-11-14', 'treadmill', 4.8, 1930, 'photo_manual', { steps: 6180 }),
  makeRun('nov-17', '2026-11-17', 'treadmill', 5.6, 2230, 'photo_manual', { steps: 7200 }),
  makeRun('nov-20', '2026-11-20', 'treadmill', 6.0, 2380, 'ios_shortcut', { steps: 7710 }),
  makeRun('nov-24', '2026-11-24', 'treadmill', 5.5, 2170, 'photo_manual', { steps: 7070 }),
  makeRun('nov-28', '2026-11-28', 'treadmill', 6.5, 2540, 'photo_manual', {
    steps: 8360,
    note: '十一月收官，稳步向前。',
  }),

  // October 2026
  makeRun('oct-04', '2026-10-04', 'treadmill', 4.0, 1710, 'manual', { steps: 5150 }),
  makeRun('oct-09', '2026-10-09', 'treadmill', 4.5, 1890, 'photo_manual', { steps: 5790 }),
  makeRun('oct-14', '2026-10-14', 'treadmill', 5.0, 2080, 'photo_manual', { steps: 6430 }),
  makeRun('oct-19', '2026-10-19', 'treadmill', 4.8, 1990, 'photo_manual', { steps: 6170 }),
  makeRun('oct-25', '2026-10-25', 'outdoor', 5.5, 2280, 'gpx', {
    steps: 7070,
    note: '第一次在公园跑完 5 公里。',
    gpxTrack: SAMPLE_LAKE_LOOP,
  }),
  makeRun('oct-29', '2026-10-29', 'treadmill', 5.2, 2120, 'photo_manual', { steps: 6690 }),
]

export const DEFAULT_PROFILE: ProfileSettings = {
  nickname: '阿成',
  groupName: '晚风慢跑小队',
  inviteCode: 'RUN-2026-KL',
  syncToken: 'dwr_demo_8f3a92c1b7e4',
  monthlyGoalKm: 80,
}
