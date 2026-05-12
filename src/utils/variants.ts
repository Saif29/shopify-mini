import type { Variant, VariantType } from '@/types'
import { generateId } from './id'

export function generatePermutations(variantTypes: VariantType[]): VariantOptions[] {
  const active = variantTypes.filter((vt) => vt.values.length > 0)
  if (active.length === 0) return []

  return active.reduce<VariantOptions[]>((acc, vt) => {
    if (acc.length === 0) return vt.values.map((v) => ({ [vt.name]: v }))
    return acc.flatMap((combo) => vt.values.map((v) => ({ ...combo, [vt.name]: v })))
  }, [])
}

type VariantOptions = Record<string, string>

function optionsKey(options: VariantOptions): string {
  return Object.entries(options)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}:${v}`)
    .join('|')
}

export function mergeVariants(
  variantTypes: VariantType[],
  existing: Variant[]
): Variant[] {
  const permutations = generatePermutations(variantTypes)
  const existingMap = new Map(existing.map((v) => [optionsKey(v.options), v]))

  return permutations.map((options) => {
    const key = optionsKey(options)
    const prev = existingMap.get(key)

    if (prev) return prev

    const skuParts = Object.entries(options)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => v.toUpperCase().replace(/\s+/g, '-'))

    return {
      id: generateId('var'),
      sku: skuParts.join('-'),
      options,
      stock: 0,
      priceOverride: null,
      enabled: true,
    }
  })
}
