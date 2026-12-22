import {
  cn,
  extractYouTubeId,
  buildTopicTree,
  getDescendantIds,
  filterTopicTree,
  extractPlainTextFromTiptap,
  countWords,
  formatBytes,
  formatRelativeDate,
} from '@/lib/utils/index'
import type { Topic, TopicNode } from '@/types/database'

describe('cn utility', () => {
  it('should merge class names correctly', () => {
    const result = cn('px-2', 'py-1', ['rounded', 'shadow-md'])
    expect(result).toContain('px-2')
    expect(result).toContain('py-1')
    expect(result).toContain('rounded')
  })

  it('should handle conditional classes', () => {
    const result = cn('base', true && 'active', false && 'inactive')
    expect(result).toContain('base')
    expect(result).toContain('active')
    expect(result).not.toContain('inactive')
  })

  it('should merge tailwind classes with conflict resolution', () => {
    const result = cn('px-4', 'px-2')
    expect(result).toContain('px-2')
  })
})

describe('extractYouTubeId', () => {
  it('should extract ID from youtube.com URL with v parameter', () => {
    const result = extractYouTubeId('https://youtube.com/watch?v=dQw4w9WgXcQ')
    expect(result).toBe('dQw4w9WgXcQ')
  })

  it('should extract ID from youtu.be short URL', () => {
    const result = extractYouTubeId('https://youtu.be/dQw4w9WgXcQ')
    expect(result).toBe('dQw4w9WgXcQ')
  })

  it('should extract ID from m.youtube.com', () => {
    const result = extractYouTubeId('https://m.youtube.com/watch?v=dQw4w9WgXcQ')
    expect(result).toBe('dQw4w9WgXcQ')
  })

  it('should extract ID from youtube.com/embed/', () => {
    const result = extractYouTubeId('https://youtube.com/embed/dQw4w9WgXcQ')
    expect(result).toBe('dQw4w9WgXcQ')
  })

  it('should extract ID from youtube.com/shorts/', () => {
    const result = extractYouTubeId('https://youtube.com/shorts/dQw4w9WgXcQ')
    expect(result).toBe('dQw4w9WgXcQ')
  })

  it('should return null for invalid URL', () => {
    const result = extractYouTubeId('https://example.com')
    expect(result).toBeNull()
  })

  it('should return null for invalid YouTube ID', () => {
    const result = extractYouTubeId('https://youtube.com/watch?v=invalid')
    expect(result).toBeNull()
  })

  it('should return null for malformed URL', () => {
    const result = extractYouTubeId('not a url')
    expect(result).toBeNull()
  })
})

describe('buildTopicTree', () => {
  const mockTopics: Topic[] = [
    {
      id: '1',
      subject_id: 'sub1',
      parent_id: null,
      title: 'Root',
      description: 'Root topic',
      status: 'pending',
      is_folder: true,
      sort_order: 0,
      created_at: '2024-01-01',
      updated_at: '2024-01-01',
      user_id: 'user1',
      completed_at: null,
      last_accessed_at: null,
    },
    {
      id: '2',
      subject_id: 'sub1',
      parent_id: '1',
      title: 'Child 1',
      description: 'First child',
      status: 'pending',
      is_folder: false,
      sort_order: 0,
      created_at: '2024-01-02',
      updated_at: '2024-01-02',
      user_id: 'user1',
      completed_at: null,
      last_accessed_at: null,
    },
    {
      id: '3',
      subject_id: 'sub1',
      parent_id: '1',
      title: 'Child 2',
      description: 'Second child',
      status: 'pending',
      is_folder: false,
      sort_order: 1,
      created_at: '2024-01-03',
      updated_at: '2024-01-03',
      user_id: 'user1',
      completed_at: null,
      last_accessed_at: null,
    },
  ]

  it('should build correct tree structure', () => {
    const result = buildTopicTree(mockTopics)
    expect(result).toHaveLength(1)
    expect(result[0].id).toBe('1')
    expect(result[0].children).toHaveLength(2)
  })

  it('should set correct depth values', () => {
    const result = buildTopicTree(mockTopics)
    expect(result[0].depth).toBe(0)
    expect(result[0].children[0].depth).toBe(1)
  })

  it('should sort children by sort_order', () => {
    const result = buildTopicTree(mockTopics)
    expect(result[0].children[0].sort_order).toBeLessThanOrEqual(result[0].children[1].sort_order)
  })

  it('should handle empty topics array', () => {
    const result = buildTopicTree([])
    expect(result).toEqual([])
  })
})

describe('getDescendantIds', () => {
  const mockTopics: Topic[] = [
    {
      id: '1',
      subject_id: 'sub1',
      parent_id: null,
      title: 'Root',
      description: '',
      status: 'pending',
      is_folder: true,
      sort_order: 0,
      created_at: '2024-01-01',
      updated_at: '2024-01-01',
      user_id: 'user1',
      completed_at: null,
      last_accessed_at: null,
    },
    {
      id: '2',
      subject_id: 'sub1',
      parent_id: '1',
      title: 'Child 1',
      description: '',
      status: 'pending',
      is_folder: false,
      sort_order: 0,
      created_at: '2024-01-02',
      updated_at: '2024-01-02',
      user_id: 'user1',
      completed_at: null,
      last_accessed_at: null,
    },
    {
      id: '3',
      subject_id: 'sub1',
      parent_id: '2',
      title: 'Grandchild',
      description: '',
      status: 'pending',
      is_folder: false,
      sort_order: 0,
      created_at: '2024-01-03',
      updated_at: '2024-01-03',
      user_id: 'user1',
      completed_at: null,
      last_accessed_at: null,
    },
  ]

  it('should return root and all descendants', () => {
    const result = getDescendantIds(mockTopics, '1')
    expect(result.has('1')).toBe(true)
    expect(result.has('2')).toBe(true)
    expect(result.has('3')).toBe(true)
  })

  it('should return only root when no descendants exist', () => {
    const result = getDescendantIds(mockTopics, '3')
    expect(result).toEqual(new Set(['3']))
  })
})

describe('filterTopicTree', () => {
  const mockTree: TopicNode[] = [
    {
      id: '1',
      subject_id: 'sub1',
      parent_id: null,
      title: 'Mathematics',
      description: 'Math topics',
      status: 'pending',
      is_folder: true,
      sort_order: 0,
      created_at: '2024-01-01',
      updated_at: '2024-01-01',
      user_id: 'user1',
      completed_at: null,
      last_accessed_at: null,
      depth: 0,
      children: [
        {
          id: '2',
          subject_id: 'sub1',
          parent_id: '1',
          title: 'Algebra',
          description: 'Algebraic equations',
          status: 'pending',
          is_folder: false,
          sort_order: 0,
          created_at: '2024-01-02',
          updated_at: '2024-01-02',
          user_id: 'user1',
          completed_at: null,
          last_accessed_at: null,
          depth: 1,
          children: [],
        },
      ],
    },
  ]

  it('should filter by title match', () => {
    const result = filterTopicTree(mockTree, 'Algebra')
    expect(result).toHaveLength(1)
    expect(result[0].children).toHaveLength(1)
  })

  it('should filter by description match', () => {
    const result = filterTopicTree(mockTree, 'Algebraic')
    expect(result).toHaveLength(1)
  })

  it('should return all nodes when query is empty', () => {
    const result = filterTopicTree(mockTree, '')
    expect(result).toEqual(mockTree)
  })

  it('should return empty array when no matches', () => {
    const result = filterTopicTree(mockTree, 'Physics')
    expect(result).toHaveLength(0)
  })
})

describe('extractPlainTextFromTiptap', () => {
  it('should extract text from simple paragraph', () => {
    const doc = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Hello world' }],
        },
      ],
    }
    const result = extractPlainTextFromTiptap(doc)
    expect(result).toContain('Hello world')
  })

  it('should handle multiple paragraphs', () => {
    const doc = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Paragraph 1' }],
        },
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Paragraph 2' }],
        },
      ],
    }
    const result = extractPlainTextFromTiptap(doc)
    expect(result).toContain('Paragraph 1')
    expect(result).toContain('Paragraph 2')
  })

  it('should return empty string for null input', () => {
    const result = extractPlainTextFromTiptap(null)
    expect(result).toBe('')
  })

  it('should return empty string for invalid input', () => {
    const result = extractPlainTextFromTiptap('invalid')
    expect(result).toBe('')
  })
})

describe('countWords', () => {
  it('should count words in text', () => {
    const result = countWords('hello world test')
    expect(result).toBe(3)
  })

  it('should handle multiple spaces', () => {
    const result = countWords('hello    world    test')
    expect(result).toBe(3)
  })

  it('should return 0 for empty string', () => {
    const result = countWords('')
    expect(result).toBe(0)
  })

  it('should return 1 for single word', () => {
    const result = countWords('word')
    expect(result).toBe(1)
  })
})

describe('formatBytes', () => {
  it('should format bytes correctly', () => {
    expect(formatBytes(1024)).toBe('1 KB')
    expect(formatBytes(1024 * 1024)).toBe('1 MB')
    expect(formatBytes(1024 * 1024 * 1024)).toBe('1 GB')
  })

  it('should return 0 B for zero or null', () => {
    expect(formatBytes(0)).toBe('0 B')
    expect(formatBytes(null)).toBe('0 B')
    expect(formatBytes(undefined)).toBe('0 B')
  })

  it('should format partial sizes', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(1536)).toMatch(/1\.5 KB/)
  })
})

describe('formatRelativeDate', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    jest.setSystemTime(new Date('2024-01-15T12:00:00Z'))
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('should return "Just now" for recent timestamps', () => {
    const result = formatRelativeDate(new Date(Date.now() - 30000).toISOString())
    expect(result).toBe('Just now')
  })

  it('should return minutes ago', () => {
    const result = formatRelativeDate(new Date(Date.now() - 300000).toISOString())
    expect(result).toMatch(/\dm ago/)
  })

  it('should return "Never" for null/undefined', () => {
    expect(formatRelativeDate(null)).toBe('Never')
    expect(formatRelativeDate(undefined)).toBe('Never')
  })
})
