import { describe, it, expect } from 'vitest'
import { generatePermutations, mergeVariants } from './variants'
import type { VariantType, Variant } from '@/types'

describe('generatePermutations', () => {
  it('returns empty array when no variant types', () => {
    expect(generatePermutations([])).toEqual([])
  })

  it('returns single-dimension permutations', () => {
    const types: VariantType[] = [{ id: 'vt_1', name: 'Color', values: ['Red', 'Blue'] }]
    const result = generatePermutations(types)
    expect(result).toHaveLength(2)
    expect(result).toContainEqual({ Color: 'Red' })
    expect(result).toContainEqual({ Color: 'Blue' })
  })

  it('returns full cartesian product for multiple types', () => {
    const types: VariantType[] = [
      { id: 'vt_1', name: 'Size', values: ['S', 'M'] },
      { id: 'vt_2', name: 'Color', values: ['Red', 'Blue'] },
    ]
    const result = generatePermutations(types)
    expect(result).toHaveLength(4)
    expect(result).toContainEqual({ Size: 'S', Color: 'Red' })
    expect(result).toContainEqual({ Size: 'S', Color: 'Blue' })
    expect(result).toContainEqual({ Size: 'M', Color: 'Red' })
    expect(result).toContainEqual({ Size: 'M', Color: 'Blue' })
  })

  it('skips variant types with no values', () => {
    const types: VariantType[] = [
      { id: 'vt_1', name: 'Size', values: ['S', 'M'] },
      { id: 'vt_2', name: 'Color', values: [] },
    ]
    const result = generatePermutations(types)
    expect(result).toHaveLength(2)
  })

  it('handles three dimensions', () => {
    const types: VariantType[] = [
      { id: 'vt_1', name: 'Size', values: ['S', 'M'] },
      { id: 'vt_2', name: 'Color', values: ['Red', 'Blue'] },
      { id: 'vt_3', name: 'Material', values: ['Cotton'] },
    ]
    expect(generatePermutations(types)).toHaveLength(4)
  })
})

describe('mergeVariants', () => {
  const makeVariant = (options: Record<string, string>, overrides: Partial<Variant> = {}): Variant => ({
    id: 'var_test',
    sku: 'TEST',
    options,
    stock: 10,
    priceOverride: null,
    enabled: true,
    ...overrides,
  })

  it('preserves existing variant data on merge', () => {
    const types: VariantType[] = [
      { id: 'vt_1', name: 'Color', values: ['Red', 'Blue'] },
    ]
    const existing: Variant[] = [
      makeVariant({ Color: 'Red' }, { id: 'existing_1', sku: 'CUSTOM-SKU', stock: 42, priceOverride: 99 }),
    ]
    const result = mergeVariants(types, existing)

    const redVariant = result.find((v) => v.options.Color === 'Red')
    expect(redVariant?.id).toBe('existing_1')
    expect(redVariant?.sku).toBe('CUSTOM-SKU')
    expect(redVariant?.stock).toBe(42)
    expect(redVariant?.priceOverride).toBe(99)
  })

  it('generates new variants for added combinations', () => {
    const types: VariantType[] = [
      { id: 'vt_1', name: 'Color', values: ['Red', 'Blue', 'Green'] },
    ]
    const existing: Variant[] = [
      makeVariant({ Color: 'Red' }),
    ]
    const result = mergeVariants(types, existing)
    expect(result).toHaveLength(3)
    expect(result.some((v) => v.options.Color === 'Green')).toBe(true)
  })

  it('drops variants removed from types', () => {
    const types: VariantType[] = [
      { id: 'vt_1', name: 'Color', values: ['Red'] },
    ]
    const existing: Variant[] = [
      makeVariant({ Color: 'Red' }),
      makeVariant({ Color: 'Blue' }, { id: 'blue_id' }),
    ]
    const result = mergeVariants(types, existing)
    expect(result).toHaveLength(1)
    expect(result.some((v) => v.options.Color === 'Blue')).toBe(false)
  })

  it('generates auto SKU for new variants', () => {
    const types: VariantType[] = [
      { id: 'vt_1', name: 'Size', values: ['XL'] },
    ]
    const result = mergeVariants(types, [])
    expect(result[0].sku).toBe('XL')
  })
})
