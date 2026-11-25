import { roads } from '../road-health/sampleRoads'

// Fixed examples for the Configure 2026 frontend preview.
export const statuses = ['Proposed', 'Conflict', 'Approved', 'Completed'] as const
export type Status = typeof statuses[number]
export type Segment = Pick<typeof roads[number], 'id' | 'name' | 'area'>

export interface RepairRequest {
  id: number
  title: string
  roadId: string
  agency: string
  start: string
  end: string
  status: Status
  description: string
  conflictNote?: string
  activity: { date: string; text: string }[]
}

export const requests: RepairRequest[] = [
  {
    id: 128, title: 'Resurface the market junction', roadId: 'RD-012',
    agency: 'City Roads Division', start: '2026-12-02', end: '2026-12-04', status: 'Conflict',
    description: 'Mill the worn eastbound lane at the market junction, lay a fresh asphalt course, and repaint the crossing.',
    conflictNote: 'The Water Works crew also needs the eastbound lane on 3 Dec for a valve replacement. Both example work orders reserve the same lane that day.',
    activity: [
      { date: '24 Nov', text: 'City Roads Division proposed the resurfacing work.' },
      { date: '25 Nov', text: 'Ward 12 coordinator added the lane closure plan.' },
      { date: '26 Nov', text: 'Water Works noted the shared work window.' },
    ],
  },
  {
    id: 127, title: 'Rebuild the station approach kerb', roadId: 'RD-008',
    agency: 'Transit Works Unit', start: '2026-12-05', end: '2026-12-07', status: 'Proposed',
    description: 'Reset the damaged kerb beside the station drop-off and reinstate the tactile paving at the crossing.',
    activity: [
      { date: '23 Nov', text: 'Transit Works Unit drafted the kerb repair.' },
      { date: '25 Nov', text: 'The ward coordinator received the proposal for review.' },
    ],
  },
  {
    id: 126, title: 'Restore lakeside drainage', roadId: 'RD-021',
    agency: 'Water Works', start: '2026-11-30', end: '2026-12-02', status: 'Approved',
    description: 'Clear the silted street inlets along the lake frontage and replace two damaged grates.',
    activity: [
      { date: '21 Nov', text: 'Water Works proposed the drain repairs.' },
      { date: '24 Nov', text: 'The ward coordinator approved the work window.' },
    ],
  },
  {
    id: 125, title: 'Refresh the park crossing', roadId: 'RD-035',
    agency: 'Traffic Engineering', start: '2026-12-08', end: '2026-12-09', status: 'Proposed',
    description: 'Renew the faded zebra crossing and approach markings at the west park entrance.',
    activity: [
      { date: '20 Nov', text: 'Traffic Engineering opened the crossing proposal.' },
      { date: '22 Nov', text: 'The crew attached the marking plan for review.' },
    ],
  },
  {
    id: 124, title: 'Patch the bus bay surface', roadId: 'RD-008',
    agency: 'City Roads Division', start: '2026-11-18', end: '2026-11-20', status: 'Completed',
    description: 'Patch the worn bus bay surface and reinstate the edge line beside the station shelter.',
    activity: [
      { date: '14 Nov', text: 'City Roads Division proposed the bus bay repair.' },
      { date: '17 Nov', text: 'The ward coordinator approved the work.' },
      { date: '20 Nov', text: 'The crew recorded the patch and markings as complete.' },
    ],
  },
]

export function getSegment(id: string): Segment {
  const road = roads.find(item => item.id === id)
  if (!road) throw new Error('Unknown preview road segment: ' + id)
  return road
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
})

export function displayWindow(start: string, end: string) {
  const asDate = (value: string) => new Date(value + 'T00:00:00Z')
  return dateFormat.formatRange(asDate(start), asDate(end))
}
