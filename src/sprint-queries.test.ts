// Copyright © 2026 Jalapeno Labs

import type { AgileModels } from 'jira.js'
import type { JiraIssue } from './types.js'

// Core
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AgileClient } from 'jira.js'

// Utility
import {
  applyIssueRanking,
  getActiveAndFutureSprints,
  getActiveSprint,
  getSprintByName,
  getSprintIssues,
} from './sprint-queries.js'

type Context = {
  debugSpy: ReturnType<typeof vi.spyOn>
}

function createSprint(id: number, name: string): AgileModels.Sprint {
  return {
    id,
    name,
    state: 'active',
  }
}

function createIssue(key: string): JiraIssue {
  return {
    key,
    fields: {
      assignee: null,
      priority: null,
      status: null,
    },
  }
}

function createClient(): AgileClient {
  return new AgileClient({
    host: 'https://example.atlassian.net',
    authentication: {
      basic: {
        email: 'alex@example.com',
        apiToken: 'token-value',
      },
    },
  })
}

describe('getActiveSprint', () => {
  beforeEach<Context>((context) => {
    context.debugSpy = vi.spyOn(console, 'debug').mockImplementation(() => undefined)
  })

  it<Context>('returns the first active sprint', async () => {
    const client = createClient()
    vi.spyOn(client.board, 'getAllSprints').mockResolvedValue({
      values: [ createSprint(1, 'Sprint 1') ],
    })

    const sprint = await getActiveSprint(client, 5)

    expect(sprint?.id).toBe(1)
  })

  it<Context>('returns null when no sprints found', async () => {
    const client = createClient()
    vi.spyOn(client.board, 'getAllSprints').mockResolvedValue({ values: []})

    const sprint = await getActiveSprint(client, 5)

    expect(sprint).toBeNull()
  })
})

describe('getActiveAndFutureSprints', () => {
  it('returns sprints across pages', async () => {
    const client = createClient()
    vi.spyOn(client.board, 'getAllSprints')
      .mockResolvedValueOnce({
        values: [ createSprint(1, 'Sprint 1') ],
        isLast: false,
      })
      .mockResolvedValueOnce({
        values: [ createSprint(2, 'Sprint 2') ],
        isLast: true,
      })

    const sprints = await getActiveAndFutureSprints(client, 1)

    expect(sprints).toHaveLength(2)
  })
})

describe('getSprintByName', () => {
  beforeEach<Context>((context) => {
    context.debugSpy = vi.spyOn(console, 'debug').mockImplementation(() => undefined)
  })

  it<Context>('returns sprint when found', async () => {
    const client = createClient()
    vi.spyOn(client.board, 'getAllSprints').mockResolvedValue({
      values: [ createSprint(10, 'Alpha') ],
      isLast: true,
    })

    const sprint = await getSprintByName(client, 1, 'Alpha')

    expect(sprint?.id).toBe(10)
  })

  it<Context>('returns null when not found', async () => {
    const client = createClient()
    vi.spyOn(client.board, 'getAllSprints').mockResolvedValue({
      values: [ createSprint(10, 'Alpha') ],
      isLast: true,
    })

    const sprint = await getSprintByName(client, 1, 'Beta')

    expect(sprint).toBeNull()
  })
})

describe('getSprintIssues', () => {
  it('returns normalized issues across pages', async () => {
    const firstPage: AgileModels.SearchResults = {
      issues: [],
      maxResults: 50,
      startAt: 0,
      total: 75,
    }

    const secondPage: AgileModels.SearchResults = {
      issues: [],
      maxResults: 50,
      startAt: 50,
      total: 75,
    }

    const client = createClient()
    const getIssuesSpy = vi.spyOn(client.sprint, 'getIssuesForSprint')
      .mockResolvedValueOnce(firstPage)
      .mockResolvedValueOnce(secondPage)

    const issues = await getSprintIssues(client, 10)

    expect(issues).toHaveLength(0)
    expect(getIssuesSpy).toHaveBeenCalledTimes(2)
    expect(getIssuesSpy).toHaveBeenCalledWith({
      sprintId: 10,
      startAt: 0,
      maxResults: 50,
      fields: [ 'assignee', 'priority', 'status' ],
    })
    expect(getIssuesSpy).toHaveBeenCalledWith({
      sprintId: 10,
      startAt: 50,
      maxResults: 50,
      fields: [ 'assignee', 'priority', 'status' ],
    })
  })
})

describe('applyIssueRanking', () => {
  it('skips when fewer than two issues', async () => {
    const client = createClient()
    const rankIssuesSpy = vi.spyOn(client.issue, 'rankIssues').mockResolvedValue(undefined)

    await applyIssueRanking(client, [ createIssue('LABS-1') ])

    expect(rankIssuesSpy).not.toHaveBeenCalled()
  })

  it('ranks issues in batches', async () => {
    const client = createClient()
    const rankIssuesSpy = vi.spyOn(client.issue, 'rankIssues').mockResolvedValue(undefined)

    const issues = Array.from({ length: 52 }, (_, index) =>
      createIssue(`LABS-${index + 1}`),
    )

    await applyIssueRanking(client, issues)

    expect(rankIssuesSpy).toHaveBeenCalledTimes(2)
    expect(rankIssuesSpy).toHaveBeenCalledWith({
      issues: issues.slice(1, 51).map((issue) => issue.key),
      rankAfterIssue: issues[0].key,
    })
    expect(rankIssuesSpy).toHaveBeenCalledWith({
      issues: [ issues[51].key ],
      rankAfterIssue: issues[50].key,
    })
  })
})
