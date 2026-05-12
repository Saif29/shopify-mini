import { z } from 'zod'

export const imageEntrySchema = z.object({
  url: z.string().url('Must be a valid URL'),
})

export const productSchema = z.object({
  title: z.string().min(2, 'Title must be at least 2 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  category: z.string().min(1, 'Category is required'),
  basePrice: z.number().positive('Price must be greater than 0'),
  status: z.enum(['active', 'inactive']),
  images: z.array(imageEntrySchema),
})

export type ProductFormValues = z.infer<typeof productSchema>
