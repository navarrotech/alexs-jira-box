// Copyright © 2026 Jalapeno Labs

import type { JiraIssue } from './types.js'

// Core
import { describe, expect, expectTypeOf, it } from 'vitest'

// Utility
import {
  buildSortedIssues,
  compareSortedIssues,
  formatIssueLine,
  getAssigneeName,
  getPriorityLabel,
  getPriorityRank,
  getStatusBucket,
  getStatusLabel,
  normalizeIssues,
} from './issue-sorting.js'

describe('normalizeIssues', () => {
  it('normalizes and filters missing data', () => {
    const issues = normalizeIssues([
      {
        id: '10001',
        key: 'LABS-1',
        fields: {
          assignee: { displayName: 'Alex' },
          priority: { name: 'High' },
          status: { name: 'Done' },
        },
      },
      {
        id: '10002',
        key: undefined,
        fields: {
          assignee: null,
          priority: null,
          status: null,
        },
      },
    ])

    expect(issues).toHaveLength(1)
    expect(issues[0].key).toBe('LABS-1')
  })
})

describe('getAssigneeName', () => {
  it('returns display name when present', () => {
    const issue: JiraIssue = {
      key: 'LABS-2',
      fields: {
        assignee: { displayName: 'Alex Navarro' },
        priority: null,
        status: null,
      },
    }

    expect(getAssigneeName(issue)).toBe('Alex Navarro')
  })

  it('returns Unassigned when missing', () => {
    const issue: JiraIssue = {
      key: 'LABS-3',
      fields: {
        assignee: null,
        priority: null,
        status: null,
      },
    }

    expect(getAssigneeName(issue)).toBe('Unassigned')
  })
})

describe('getStatusBucket', () => {
  it('maps statuses to expected buckets', () => {
    expect(getStatusBucket('Closed')).toBe(0)
    expect(getStatusBucket('Done')).toBe(1)
    expect(getStatusBucket('In Review')).toBe(2)
    expect(getStatusBucket('In Progress')).toBe(3)
    expect(getStatusBucket('On Deck')).toBe(4)
    expect(getStatusBucket('Blocked')).toBe(5)
  })
})

describe('getPriorityRank', () => {
  it('maps priority names to ranked index', () => {
    expect(getPriorityRank('Highest')).toBe(0)
    expect(getPriorityRank('Low')).toBe(3)
    expect(getPriorityRank('Unknown')).toBeGreaterThan(10)
  })
})

describe('buildSortedIssues', () => {
  it('builds entries with metadata', () => {
    const issue: JiraIssue = {
      key: 'LABS-4',
      fields: {
        assignee: { displayName: 'Alex Navarro' },
        priority: { name: 'High' },
        status: { name: 'Done' },
      },
    }

    const sorted = buildSortedIssues([ issue ])

    expect(sorted).toHaveLength(1)
    expect(sorted[0].assigneeName).toBe('Alex Navarro')
    expect(sorted[0].statusBucket).toBe(1)
    expect(sorted[0].priorityRank).toBe(1)
  })

  it('exposes the correct type shape', () => {
    const entries = buildSortedIssues([])
    expectTypeOf(entries).toEqualTypeOf<ReturnType<typeof buildSortedIssues>>()
  })
})

describe('compareSortedIssues', () => {
  it('sorts by assignee then status then priority', () => {
    const issueOne: JiraIssue = {
      key: 'LABS-5',
      fields: {
        assignee: { displayName: 'Alex Navarro' },
        priority: { name: 'High' },
        status: { name: 'Done' },
      },
    }

    const issueTwo: JiraIssue = {
      key: 'LABS-6',
      fields: {
        assignee: { displayName: 'Beth' },
        priority: { name: 'Highest' },
        status: { name: 'Closed' },
      },
    }

    const sortedIssues = buildSortedIssues([ issueTwo, issueOne ])
    const ordered = sortedIssues.sort(compareSortedIssues)

    expect(ordered[0].issue.key).toBe('LABS-5')
  })
})

describe('labels', () => {
  it('formats labels and lines', () => {
    const issue: JiraIssue = {
      key: 'LABS-7',
      fields: {
        assignee: { displayName: 'Alex Navarro' },
        priority: { name: 'High' },
        status: { name: 'Done' },
      },
    }

    expect(getPriorityLabel(issue)).toBe('High')
    expect(getStatusLabel(issue)).toBe('Done')
    expect(formatIssueLine(issue)).toBe('LABS-7 | Alex Navarro | Done | High')
  })
})
