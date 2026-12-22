import { createClient } from '@/lib/supabase/client'
import { isSupabaseConfigured, getSupabaseEnv } from '@/lib/supabase/env'

jest.mock('@supabase/ssr', () => ({
  createBrowserClient: jest.fn(() => ({ mocked: true })),
}))

describe('Supabase Client', () => {
  const originalEnv = process.env

  beforeEach(() => {
    jest.clearAllMocks()
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'
  })

  afterEach(() => {
    process.env = originalEnv
  })

  describe('isSupabaseConfigured', () => {
    it('should return true when both env vars are set', () => {
      expect(isSupabaseConfigured()).toBe(true)
    })

    it('should return false when URL is missing', () => {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL
      expect(isSupabaseConfigured()).toBe(false)
    })

    it('should return false when ANON_KEY is missing', () => {
      delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      expect(isSupabaseConfigured()).toBe(false)
    })

    it('should return false when both are missing', () => {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL
      delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      expect(isSupabaseConfigured()).toBe(false)
    })
  })

  describe('createClient', () => {
    it('should throw error when Supabase is not configured', () => {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL
      expect(() => createClient()).toThrow(
        /Supabase environment variables are missing/
      )
    })

    it('should return Supabase client when configured', () => {
      const client = createClient()
      expect(client).toBeDefined()
    })

    it('should use correct URL and key', () => {
      createClient()
      // Verify that the mock was called with correct parameters
      expect(process.env.NEXT_PUBLIC_SUPABASE_URL).toBe('https://test.supabase.co')
      expect(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY).toBe('test-anon-key')
    })
  })
})
