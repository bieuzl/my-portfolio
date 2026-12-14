import { describe, expect, it } from 'vitest'
import { initialJourney, journeyReducer } from './journey'
import type { DoorId, Journey } from './journey'

describe('portfolio journey', () => {
  const doors: DoorId[] = ['ayllu', 'ayni', 'financer', 'sabor', 'prune']

  it.each(doors)('enters and returns through the %s door', (door) => {
    const hero = journeyReducer(initialJourney, { type: 'reveal' })
    expect(hero).toEqual({ phase: 'hero' })

    const corridor = journeyReducer(hero, { type: 'show-corridor' })
    expect(corridor).toEqual({ phase: 'corridor' })
    expect(journeyReducer(corridor, { type: 'show-hero' })).toEqual(hero)

    const entering = journeyReducer(corridor, { type: 'enter', door })
    expect(entering).toEqual({ phase: 'entering', door })
    const room = journeyReducer(entering, { type: 'entered' })
    expect(room).toEqual({ phase: 'room', door })

    const leaving = journeyReducer(room, { type: 'leave' })
    expect(leaving).toMatchObject({ phase: 'leaving', door })
    expect(journeyReducer(leaving, { type: 'left' })).toEqual(corridor)
  })

  it('accepts a door selection before the corridor phase is reached', () => {
    expect(journeyReducer({ phase: 'hero' }, { type: 'enter', door: 'sabor' })).toEqual({
      phase: 'entering',
      door: 'sabor',
    })
  })

  it('waits for the exit to finish before entering a different room', () => {
    const room: Journey = { phase: 'room', door: 'ayllu' }
    expect(journeyReducer(room, { type: 'leave', next: 'ayllu' })).toBe(room)

    const leaving = journeyReducer(room, { type: 'leave', next: 'ayni' })
    expect(leaving).toEqual({ phase: 'leaving', door: 'ayllu', next: 'ayni' })
    expect(journeyReducer(leaving, { type: 'left' })).toEqual({ phase: 'entering', door: 'ayni' })
  })

  it('ignores scroll, repeat clicks, and completions outside their expected phase', () => {
    const entering: Journey = { phase: 'entering', door: 'financer' }
    const room: Journey = { phase: 'room', door: 'financer' }
    const leaving: Journey = { phase: 'leaving', door: 'financer' }

    expect(journeyReducer(initialJourney, { type: 'enter', door: 'ayllu' })).toBe(initialJourney)
    expect(journeyReducer(entering, { type: 'enter', door: 'sabor' })).toBe(entering)
    expect(journeyReducer(entering, { type: 'left' })).toBe(entering)
    expect(journeyReducer(room, { type: 'show-hero' })).toBe(room)
    expect(journeyReducer(leaving, { type: 'entered' })).toBe(leaving)
  })
})
