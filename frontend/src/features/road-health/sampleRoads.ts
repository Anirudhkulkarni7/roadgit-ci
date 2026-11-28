// Hand-authored UI fixtures for the offline Configure 2026 preview.
export const conditions = {
  defect: { label: 'Defect detected', color: '#ff637b' },
  review: { label: 'Under review', color: '#f4bc66' },
  healthy: { label: 'Healthy', color: '#30dba2' },
} as const

export type Condition = keyof typeof conditions

export interface Road {
  id: string
  name: string
  area: string
  status: Condition
  observations: number
  description: string
  point: [number, number]
  segment: string
  profile: string
}

export const roads: Road[] = [
  {
    id: 'RD-012', name: 'Market Road', area: 'Ward 12', status: 'defect',
    observations: 24, description: 'Sample surface irregularity flagged for inspection near the market junction.',
    point: [413, 207], segment: 'M317 264 L369 235 Q375 232 381 228 L439 190 Q446 186 451 177 L481 125',
    profile: '0,31 10,31 15,28 22,33 29,30 38,31 44,27 50,30 57,28 63,34 70,21 77,36 84,29 94,30 101,23 107,32 115,30 121,37 127,8 132,44 139,19 145,33 151,25 157,31 167,29 174,32 182,27 187,30 200,29',
  },
  {
    id: 'RD-008', name: 'Station Road', area: 'Ward 08', status: 'review',
    observations: 11, description: 'Sample observations along the station approach are awaiting surface review.',
    point: [229, 123], segment: 'M143 159 L191 140 L267 106 Q277 101 288 102 L327 103',
    profile: '0,31 13,30 23,32 38,28 49,32 60,26 70,34 82,23 93,31 101,26 119,32 130,24 140,34 151,28 168,31 186,29 200,30',
  },
  {
    id: 'RD-021', name: 'Lake Road', area: 'Ward 21', status: 'healthy',
    observations: 18, description: 'Sample observations indicate an even surface along the lakeside segment.',
    point: [584, 284], segment: 'M508 323 Q523 309 542 303 L586 283 Q604 275 615 258 L636 223',
    profile: '0,30 16,29 25,31 39,30 51,28 63,31 76,30 89,32 101,28 117,30 132,29 149,31 162,28 176,31 187,30 200,30',
  },
  {
    id: 'RD-035', name: 'Park Avenue', area: 'Ward 15', status: 'healthy',
    observations: 16, description: 'Sample observations show a consistent surface beside the park.',
    point: [232, 324], segment: 'M158 282 L193 302 L257 339 Q263 342 277 344 L307 347',
    profile: '0,31 17,29 29,30 42,28 54,31 69,29 84,30 94,28 107,30 122,29 137,31 155,29 169,30 183,28 200,30',
  },
]
