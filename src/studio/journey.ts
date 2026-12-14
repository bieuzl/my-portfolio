export type DoorId = 'ayllu' | 'ayni' | 'financer' | 'sabor' | 'prune'

export type Journey =
  | { phase: 'intro' }
  | { phase: 'hero' }
  | { phase: 'corridor' }
  | { phase: 'entering'; door: DoorId }
  | { phase: 'room'; door: DoorId }
  | { phase: 'leaving'; door: DoorId; next?: DoorId }

export type JourneyEvent =
  | { type: 'reveal' }
  | { type: 'show-hero' }
  | { type: 'show-corridor' }
  | { type: 'enter'; door: DoorId }
  | { type: 'entered' }
  | { type: 'leave'; next?: DoorId }
  | { type: 'left' }

export const initialJourney: Journey = { phase: 'intro' }

export function journeyReducer(journey: Journey, event: JourneyEvent): Journey {
  switch (event.type) {
    case 'reveal':
      return journey.phase === 'intro' ? { phase: 'hero' } : journey
    case 'show-hero':
      return journey.phase === 'corridor' ? { phase: 'hero' } : journey
    case 'show-corridor':
      return journey.phase === 'hero' ? { phase: 'corridor' } : journey
    case 'enter':
      return journey.phase === 'hero' || journey.phase === 'corridor'
        ? { phase: 'entering', door: event.door }
        : journey
    case 'entered':
      return journey.phase === 'entering' ? { phase: 'room', door: journey.door } : journey
    case 'leave':
      return journey.phase === 'room' && event.next !== journey.door
        ? { phase: 'leaving', door: journey.door, next: event.next }
        : journey
    case 'left':
      if (journey.phase !== 'leaving') return journey
      return journey.next ? { phase: 'entering', door: journey.next } : { phase: 'corridor' }
  }
}
