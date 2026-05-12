import type { FetchBaseQueryError } from '@reduxjs/toolkit/query'
import type { SerializedError } from '@reduxjs/toolkit'

type RtkError = FetchBaseQueryError | SerializedError | undefined

export function getErrorMessage(error: unknown, fallback = 'Something went wrong.'): string {
  if (!error) return fallback

  const rtk = error as RtkError
  if (rtk && typeof rtk === 'object') {
    if ('status' in rtk) {
      if (rtk.status === 'FETCH_ERROR') {
        return 'Network error. Make sure JSON Server is running on port 3001.'
      }
      if (rtk.status === 'PARSING_ERROR') {
        return 'The server returned an invalid response.'
      }
      if (rtk.status === 'TIMEOUT_ERROR') {
        return 'The request timed out. Please try again.'
      }
      if (typeof rtk.status === 'number') {
        const data = rtk.data as { message?: string } | string | undefined
        const detail =
          typeof data === 'string'
            ? data
            : data && typeof data === 'object' && 'message' in data
              ? data.message
              : undefined
        if (rtk.status === 413) {
          return 'Image is too large for the server. Try a smaller image.'
        }
        return detail ? `${rtk.status}: ${detail}` : `Request failed with status ${rtk.status}.`
      }
    }
    if ('message' in rtk && typeof rtk.message === 'string') {
      return rtk.message
    }
  }

  if (error instanceof Error) return error.message
  return fallback
}
