import { requireAuth, parseBody } from '@/lib/api/auth'
import { NextResponse } from 'next/server'
import { z } from 'zod'

// Mock Supabase
jest.mock('@/lib/supabase/server', () => ({
  createClient: jest.fn(),
}))

jest.mock('@/lib/supabase/env', () => ({
  isSupabaseConfigured: jest.fn(),
  getSupabaseEnv: jest.fn(),
}))

import { createClient as mockCreateClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/env'

describe('requireAuth', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('should return error when Supabase is not configured', async () => {
    ;(isSupabaseConfigured as jest.Mock).mockReturnValue(false)

    const result = await requireAuth()

    expect(result.error).toBeDefined()
    expect(result.user).toBeNull()
    expect(result.supabase).toBeNull()
  })

  it('should return error when user is not authenticated', async () => {
    ;(isSupabaseConfigured as jest.Mock).mockReturnValue(true)
    ;(mockCreateClient as jest.Mock).mockResolvedValue({
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: null },
          error: null,
        }),
      },
    })

    const result = await requireAuth()

    expect(result.error).toBeDefined()
    expect(result.user).toBeNull()
  })

  it('should return error when getUser throws', async () => {
    ;(isSupabaseConfigured as jest.Mock).mockReturnValue(true)
    ;(mockCreateClient as jest.Mock).mockResolvedValue({
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: null },
          error: new Error('Auth error'),
        }),
      },
    })

    const result = await requireAuth()

    expect(result.error).toBeDefined()
    expect(result.user).toBeNull()
  })

  it('should return user and supabase client when authenticated', async () => {
    const mockUser = {
      id: 'user-123',
      email: 'user@example.com',
    }

    ;(isSupabaseConfigured as jest.Mock).mockReturnValue(true)
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: mockUser },
          error: null,
        }),
      },
    }
    ;(mockCreateClient as jest.Mock).mockResolvedValue(mockSupabase)

    const result = await requireAuth()

    expect(result.error).toBeNull()
    expect(result.user).toEqual(mockUser)
    expect(result.supabase).toEqual(mockSupabase)
  })
})

describe('parseBody', () => {
  const testSchema = z.object({
    name: z.string().min(1),
    age: z.number().int().positive(),
  })

  it('should parse valid JSON body', async () => {
    const request = new Request('http://localhost', {
      method: 'POST',
      body: JSON.stringify({ name: 'John', age: 30 }),
    })

    const result = await parseBody(request, testSchema)

    expect(result.error).toBeNull()
    expect(result.data).toEqual({ name: 'John', age: 30 })
  })

  it('should return validation error for invalid data', async () => {
    const request = new Request('http://localhost', {
      method: 'POST',
      body: JSON.stringify({ name: '', age: 30 }),
    })

    const result = await parseBody(request, testSchema)

    expect(result.data).toBeNull()
    expect(result.error).toBeDefined()
  })

  it('should return error for invalid JSON', async () => {
    const request = new Request('http://localhost', {
      method: 'POST',
      body: 'invalid json',
    })

    const result = await parseBody(request, testSchema)

    expect(result.data).toBeNull()
    expect(result.error).toBeDefined()
  })

  it('should validate required fields', async () => {
    const request = new Request('http://localhost', {
      method: 'POST',
      body: JSON.stringify({ name: 'John' }),
    })

    const result = await parseBody(request, testSchema)

    expect(result.data).toBeNull()
    expect(result.error).toBeDefined()
  })

  it('should validate field types', async () => {
    const request = new Request('http://localhost', {
      method: 'POST',
      body: JSON.stringify({ name: 'John', age: '30' }),
    })

    const result = await parseBody(request, testSchema)

    expect(result.data).toBeNull()
    expect(result.error).toBeDefined()
  })

  it('should return response with 400 status for validation error', async () => {
    const request = new Request('http://localhost', {
      method: 'POST',
      body: JSON.stringify({ name: '', age: 30 }),
    })

    const result = await parseBody(request, testSchema)

    expect(result.error).toBeDefined()
    if (result.error instanceof NextResponse) {
      expect(result.error.status).toBe(400)
    }
  })
})
