import { describe, expect, it } from 'vitest'

import {
  checkPersonSplit,
  emptyPersonSplit,
  personSplitFromApi,
  personSplitToRequest,
  type PersonSplitValues,
} from './person-split'

const split = (changes: Partial<PersonSplitValues> = {}): PersonSplitValues => ({
  ...emptyPersonSplit,
  splitWithPerson: true,
  personId: 1,
  ...changes,
})

describe('personSplitToRequest', () => {
  it('integral → 100, metade → 50, percentual → valor digitado', () => {
    expect(personSplitToRequest(split({ shareMode: 'full' }))).toEqual({ personId: 1, personPercent: 100 })
    expect(personSplitToRequest(split({ shareMode: 'half' }))).toEqual({ personId: 1, personPercent: 50 })
    expect(personSplitToRequest(split({ shareMode: 'percent', personPercent: 30 }))).toEqual({ personId: 1, personPercent: 30 })
  })

  it('sem pessoa → ambos nulos', () => {
    expect(personSplitToRequest({ ...emptyPersonSplit })).toEqual({ personId: null, personPercent: null })
  })
})

describe('personSplitFromApi', () => {
  const person = { id: 7 }

  it('50% vira "half" só quando allowHalf é verdadeiro', () => {
    expect(personSplitFromApi(person, 50, true)).toMatchObject({ shareMode: 'half', personPercent: null })
    expect(personSplitFromApi(person, 50, false)).toMatchObject({ shareMode: 'percent', personPercent: 50 })
  })

  it('100%/nulo → full; parcial diferente de 50 → percent', () => {
    expect(personSplitFromApi(person, 100, true)).toMatchObject({ shareMode: 'full' })
    expect(personSplitFromApi(person, null, true)).toMatchObject({ shareMode: 'full' })
    expect(personSplitFromApi(person, 30, true)).toMatchObject({ shareMode: 'percent', personPercent: 30 })
  })

  it('sem pessoa → divisão desligada', () => {
    expect(personSplitFromApi(null, null, true)).toMatchObject({ splitWithPerson: false, personId: null })
  })
})

describe('checkPersonSplit', () => {
  const collect = (form: PersonSplitValues) => {
    const errors: string[] = []
    checkPersonSplit(form, (_path, message) => errors.push(message))
    return errors
  }

  it('"half" não exige percentual', () => {
    expect(collect(split({ shareMode: 'half' }))).toEqual([])
  })

  it('"percent" sem valor válido acusa erro', () => {
    expect(collect(split({ shareMode: 'percent', personPercent: null }))).toHaveLength(1)
  })
})
