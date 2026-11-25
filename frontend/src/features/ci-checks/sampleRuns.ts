// Hand-authored display snapshots. Counts, readings, paths, stage states and
// results are independent fixture values; selecting a run only changes the view.
export const outcomes = {
  passed: { label: 'Passed', result: 'BUILD PASSED', count: '02' },
  failed: { label: 'Failed', result: 'BUILD FAILED - INSPECTION REQUIRED', count: '01' },
  insufficient: { label: 'Insufficient Data', result: 'INSUFFICIENT DATA', count: '01' },
} as const

export type Outcome = keyof typeof outcomes
export type StageState = 'Done' | 'Passed' | 'Failed' | 'Partial' | 'Skipped' | 'Reported'
export type Trace = { peak: string; path: string; coverage: string }

export interface SampleRun {
  id: string
  outcome: Outcome
  road: string
  segment: string
  repair: string
  pr: string
  date: string
  start: string
  reported: string
  vehicles: string
  note: string
  before: Trace
  after: Trace
  stages: readonly [StageState, StageState, StageState, StageState, StageState]
}

export const stageNames = ['Repair Completed', 'Await Vehicle Passes', 'Collect Observations', 'Compare Evidence', 'Report Result'] as const

// All chart artwork uses the same 0–6 second, 0–3 m/s² display scale.
export const runs: SampleRun[] = [
  {
    id: '048', outcome: 'passed', road: 'Station Road', segment: 'RD-008',
    repair: 'Patch the bus bay surface', pr: 'Repair PR #124',
    date: '21 Nov 2026', start: '09:12', reported: '10:36', vehicles: '12',
    note: 'The post-repair sample shows a smoother pass through the bus bay.',
    before: { peak: '2.6', coverage: '6 s', path: 'M0 72 L8 74 15 65 23 71 29 47 35 64 43 59 48 75 56 52 62 29 69 61 76 53 82 70 90 66 96 40 103 62 111 54 118 74 125 48 133 12 140 63 147 58 155 72 163 41 169 56 174 31 181 69 187 60 194 64 201 43 208 53 216 26 222 60 227 53 234 71 241 64 248 41 255 61 263 53 270 70 276 49 284 65 291 59 300 69' },
    after: { peak: '0.7', coverage: '6 s', path: 'M0 80 L9 79 17 81 25 76 32 78 40 72 48 78 56 77 65 79 72 74 80 76 88 73 97 79 105 76 112 78 120 75 128 69 137 76 146 74 154 78 162 76 171 72 179 75 187 78 195 76 203 79 212 73 220 77 229 75 238 78 246 73 254 77 263 75 272 78 281 73 290 77 300 76' },
    stages: ['Done', 'Done', 'Done', 'Done', 'Passed'],
  },
  {
    id: '047', outcome: 'failed', road: 'Market Road', segment: 'RD-012',
    repair: 'Reinstate the utility trench', pr: 'Archived PR #122',
    date: '19 Nov 2026', start: '14:05', reported: '15:42', vehicles: '09',
    note: 'A pronounced bump remains at the trench edge in the post-repair sample.',
    before: { peak: '2.8', coverage: '6 s', path: 'M0 76 L12 64 23 74 35 42 44 59 53 66 62 31 70 68 82 57 92 36 101 56 109 64 119 43 127 6 135 64 145 47 156 68 167 32 178 55 189 46 198 65 209 40 220 19 229 56 239 61 250 38 261 54 271 69 280 48 292 57 300 64' },
    after: { peak: '2.5', coverage: '6 s', path: 'M0 78 L12 71 24 74 35 57 47 67 59 72 70 48 80 69 92 63 101 49 112 65 122 52 131 15 141 63 153 54 164 71 175 46 187 64 199 59 210 67 221 34 232 55 244 68 255 49 267 67 279 58 290 72 300 68' },
    stages: ['Done', 'Done', 'Done', 'Done', 'Failed'],
  },
  {
    id: '046', outcome: 'insufficient', road: 'Lake Road', segment: 'RD-021',
    repair: 'Level the lakeside shoulder', pr: 'Archived PR #121',
    date: '18 Nov 2026', start: '10:20', reported: '11:05', vehicles: '02',
    note: 'Only two vehicles appear in this snapshot. The post-repair trace is incomplete.',
    before: { peak: '2.1', coverage: '6 s', path: 'M0 75 L14 61 26 72 39 43 49 65 59 58 68 74 79 53 90 37 102 63 114 49 125 67 137 55 148 27 158 62 169 53 180 71 192 46 204 62 216 41 229 66 241 53 252 72 266 44 276 59 289 52 300 67' },
    after: { peak: '0.9', coverage: '2 s only', path: 'M0 78 L10 75 19 79 29 72 38 74 49 63 58 75 68 71 79 77 88 69 100 74' },
    stages: ['Done', 'Done', 'Partial', 'Skipped', 'Reported'],
  },
  {
    id: '045', outcome: 'passed', road: 'Park Avenue', segment: 'RD-035',
    repair: 'Repair the park entrance apron', pr: 'Archived PR #119',
    date: '17 Nov 2026', start: '08:15', reported: '09:28', vehicles: '10',
    note: 'The post-repair sample shows a more even surface at the park entrance.',
    before: { peak: '2.3', coverage: '6 s', path: 'M0 72 L13 59 25 68 38 45 49 60 61 38 74 64 87 48 98 71 111 55 122 21 135 59 147 38 159 67 171 47 184 60 196 29 208 56 220 45 232 66 244 52 256 35 269 59 280 49 291 66 300 62' },
    after: { peak: '0.6', coverage: '6 s', path: 'M0 80 L13 78 26 81 38 76 51 79 64 73 76 78 89 75 102 79 114 77 126 72 138 77 151 75 163 80 176 76 188 78 201 73 214 77 227 75 239 79 251 76 265 74 277 78 289 75 300 77' },
    stages: ['Done', 'Done', 'Done', 'Done', 'Passed'],
  },
]
