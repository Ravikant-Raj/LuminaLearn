import { z } from 'zod'
import {
  uuidSchema,
  subjectCreateSchema,
  topicCreateSchema,
  noteCreateSchema,
  drawingCreateSchema,
  resourceCreateSchema,
  favoriteToggleSchema,
  profileUpdateSchema,
} from '@/lib/validators/schemas'

describe('Validation Schemas', () => {
  describe('uuidSchema', () => {
    it('should validate correct UUID', () => {
      const uuid = '550e8400-e29b-41d4-a716-446655440000'
      expect(() => uuidSchema.parse(uuid)).not.toThrow()
    })

    it('should reject invalid UUID', () => {
      expect(() => uuidSchema.parse('not-a-uuid')).toThrow(z.ZodError)
    })

    it('should reject empty string', () => {
      expect(() => uuidSchema.parse('')).toThrow(z.ZodError)
    })
  })

  describe('subjectCreateSchema', () => {
    it('should validate correct subject creation', () => {
      const data = {
        title: 'Mathematics',
        description: 'Math fundamentals',
        icon: 'book',
        color: '#6366f1',
      }
      expect(() => subjectCreateSchema.parse(data)).not.toThrow()
    })

    it('should require title', () => {
      const data = {
        description: 'Math fundamentals',
      }
      expect(() => subjectCreateSchema.parse(data)).toThrow(z.ZodError)
    })

    it('should trim whitespace', () => {
      const data = {
        title: '  Mathematics  ',
      }
      const result = subjectCreateSchema.parse(data)
      expect(result.title).toBe('Mathematics')
    })

    it('should reject invalid color format', () => {
      const data = {
        title: 'Math',
        color: 'not-a-color',
      }
      expect(() => subjectCreateSchema.parse(data)).toThrow(z.ZodError)
    })

    it('should provide default values', () => {
      const data = {
        title: 'Math',
      }
      const result = subjectCreateSchema.parse(data)
      expect(result.icon).toBe('book')
      expect(result.color).toBe('#6366f1')
      expect(result.description).toBe('')
    })

    it('should reject too long title', () => {
      const data = {
        title: 'a'.repeat(121),
      }
      expect(() => subjectCreateSchema.parse(data)).toThrow(z.ZodError)
    })
  })

  describe('topicCreateSchema', () => {
    const validData = {
      subject_id: '550e8400-e29b-41d4-a716-446655440000',
      title: 'Algebra',
      description: 'Algebraic concepts',
    }

    it('should validate correct topic creation', () => {
      expect(() => topicCreateSchema.parse(validData)).not.toThrow()
    })

    it('should require subject_id', () => {
      const data: Record<string, unknown> = { ...validData }

      delete data.subject_id
      expect(() => topicCreateSchema.parse(data)).toThrow(z.ZodError)
    })

    it('should require title', () => {
      const data: Record<string, unknown> = { ...validData }

      delete data.title
      expect(() => topicCreateSchema.parse(data)).toThrow(z.ZodError)
    })

    it('should allow null parent_id', () => {
      const data = {
        ...validData,
        parent_id: null,
      }
      expect(() => topicCreateSchema.parse(data)).not.toThrow()
    })

    it('should validate status enum', () => {
      const data = {
        ...validData,
        status: 'in_progress',
      }
      expect(() => topicCreateSchema.parse(data)).not.toThrow()
    })

    it('should reject invalid status', () => {
      const data = {
        ...validData,
        status: 'invalid_status',
      }
      expect(() => topicCreateSchema.parse(data)).toThrow(z.ZodError)
    })

    it('should provide default status', () => {
      const result = topicCreateSchema.parse(validData)
      expect(result.status).toBe('pending')
    })
  })

  describe('noteCreateSchema', () => {
    const validData = {
      subject_id: '550e8400-e29b-41d4-a716-446655440000',
      title: 'My Note',
    }

    it('should validate correct note creation', () => {
      expect(() => noteCreateSchema.parse(validData)).not.toThrow()
    })

    it('should require subject_id', () => {
      const data: Record<string, unknown> = { ...validData }

      delete data.subject_id
      expect(() => noteCreateSchema.parse(data)).toThrow(z.ZodError)
    })

    it('should provide default title', () => {
      const data = {
        subject_id: '550e8400-e29b-41d4-a716-446655440000',
      }
      const result = noteCreateSchema.parse(data)
      expect(result.title).toBe('Untitled Note')
    })

    it('should allow null topic_id', () => {
      const data = {
        ...validData,
        topic_id: null,
      }
      expect(() => noteCreateSchema.parse(data)).not.toThrow()
    })

    it('should allow content_json object', () => {
      const data = {
        ...validData,
        content_json: { type: 'doc', content: [] },
      }
      expect(() => noteCreateSchema.parse(data)).not.toThrow()
    })
  })

  describe('drawingCreateSchema', () => {
    const validData = {
      subject_id: '550e8400-e29b-41d4-a716-446655440000',
      title: 'My Drawing',
    }

    it('should validate correct drawing creation', () => {
      expect(() => drawingCreateSchema.parse(validData)).not.toThrow()
    })

    it('should provide default title', () => {
      const data = {
        subject_id: '550e8400-e29b-41d4-a716-446655440000',
      }
      const result = drawingCreateSchema.parse(data)
      expect(result.title).toBe('Untitled Drawing')
    })

    it('should allow scene_data with elements and appState', () => {
      const data = {
        ...validData,
        scene_data: {
          elements: [{ id: 'elem1', type: 'rectangle' }],
          appState: { zoom: { value: 1 } },
          files: {},
        },
      }
      expect(() => drawingCreateSchema.parse(data)).not.toThrow()
    })
  })

  describe('resourceCreateSchema', () => {
    it('should validate URL resource', () => {
      const data = {
        subject_id: '550e8400-e29b-41d4-a716-446655440000',
        title: 'Tutorial',
        resource_type: 'website',
        url: 'https://example.com',
      }
      expect(() => resourceCreateSchema.parse(data)).not.toThrow()
    })

    it('should validate YouTube resource', () => {
      const data = {
        subject_id: '550e8400-e29b-41d4-a716-446655440000',
        title: 'Video',
        resource_type: 'youtube',
        url: 'https://youtube.com/watch?v=dQw4w9WgXcQ',
      }
      expect(() => resourceCreateSchema.parse(data)).not.toThrow()
    })

    it('should require either URL or storage_path', () => {
      const data = {
        subject_id: '550e8400-e29b-41d4-a716-446655440000',
        title: 'Resource',
        resource_type: 'pdf',
      }
      expect(() => resourceCreateSchema.parse(data)).toThrow(z.ZodError)
    })

    it('should validate storage_path resource', () => {
      const data = {
        subject_id: '550e8400-e29b-41d4-a716-446655440000',
        title: 'PDF',
        resource_type: 'pdf',
        storage_path: 'uploads/file.pdf',
      }
      expect(() => resourceCreateSchema.parse(data)).not.toThrow()
    })

    it('should reject invalid URL', () => {
      const data = {
        subject_id: '550e8400-e29b-41d4-a716-446655440000',
        title: 'Resource',
        resource_type: 'website',
        url: 'not a url',
      }
      expect(() => resourceCreateSchema.parse(data)).toThrow(z.ZodError)
    })

    it('should validate file metadata', () => {
      const data = {
        subject_id: '550e8400-e29b-41d4-a716-446655440000',
        title: 'PDF',
        resource_type: 'pdf',
        storage_path: 'uploads/file.pdf',
        file_name: 'document.pdf',
        file_size: 1024000,
        mime_type: 'application/pdf',
      }
      expect(() => resourceCreateSchema.parse(data)).not.toThrow()
    })
  })

  describe('favoriteToggleSchema', () => {
    it('should validate favorite toggle for note', () => {
      const data = {
        entity_type: 'note',
        entity_id: '550e8400-e29b-41d4-a716-446655440000',
      }
      expect(() => favoriteToggleSchema.parse(data)).not.toThrow()
    })

    it('should validate all entity types', () => {
      const types = ['subject', 'topic', 'note', 'drawing', 'resource']
      types.forEach((type) => {
        const data = {
          entity_type: type,
          entity_id: '550e8400-e29b-41d4-a716-446655440000',
        }
        expect(() => favoriteToggleSchema.parse(data)).not.toThrow()
      })
    })

    it('should reject invalid entity type', () => {
      const data = {
        entity_type: 'invalid',
        entity_id: '550e8400-e29b-41d4-a716-446655440000',
      }
      expect(() => favoriteToggleSchema.parse(data)).toThrow(z.ZodError)
    })
  })

  describe('profileUpdateSchema', () => {
    it('should validate partial profile update', () => {
      const data = {
        full_name: 'John Doe',
      }
      expect(() => profileUpdateSchema.parse(data)).not.toThrow()
    })

    it('should validate theme preference', () => {
      const data = {
        theme_preference: 'dark',
      }
      expect(() => profileUpdateSchema.parse(data)).not.toThrow()
    })

    it('should validate empty update', () => {
      expect(() => profileUpdateSchema.parse({})).not.toThrow()
    })

    it('should allow all theme preferences', () => {
      const themes = ['system', 'light', 'dark']
      themes.forEach((theme) => {
        const data = { theme_preference: theme }
        expect(() => profileUpdateSchema.parse(data)).not.toThrow()
      })
    })
  })
})
