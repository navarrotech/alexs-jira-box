// Copyright © 2026 Jalapeno Labs

import type { AgileModels } from 'jira.js'
import type { JiraEnvConfig } from './types.js'

// Core
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AgileClient } from 'jira.js'

// Utility
import { resolveBoardId } from './jira-client.js'

type Context = {
  debugSpy: ReturnType<typeof vi.spyOn>
}

function createConfig(overrides: Partial<JiraEnvConfig> = {}): JiraEnvConfig {
  return {
    baseUrl: 'https://example.atlassian.net',
    email: 'alex@example.com',
    apiToken: 'token-value',
    boardId: undefined,
    projectKey: 'LABS',
    ...overrides,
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

describe('resolveBoardId', () => {
  beforeEach<Context>((context) => {
    context.debugSpy = vi.spyOn(console, 'debug').mockImplementation(() => undefined)
  })

  it<Context>('returns configured board id when provided', async () => {
    const config = createConfig({ boardId: 123, projectKey: undefined })
    const client = createClient()

    const boardId = await resolveBoardId(client, config)

    expect(boardId).toBe(123)
  })

  it<Context>('resolves board id from project key', async () => {
    const config = createConfig()
    const response = {
      isLast: true,
      values: [
        { id: 5, name: 'Bravo' },
        { id: 2, name: 'Alpha' },
      ],
    } satisfies AgileModels.GetAllBoards

    const client = createClient()
    const getAllBoardsSpy = vi.spyOn(client.board, 'getAllBoards').mockResolvedValue(response)

    const boardId = await resolveBoardId(client, config)

    expect(boardId).toBe(2)
    expect(getAllBoardsSpy).toHaveBeenCalled()
  })

  it<Context>('throws when project key has no boards', async () => {
    const config = createConfig()
    const response = {
      isLast: true,
      values: [],
    } satisfies AgileModels.GetAllBoards

    const client = createClient()
    vi.spyOn(client.board, 'getAllBoards').mockResolvedValue(response)

    await expect(resolveBoardId(client, config)).rejects.toThrow('No boards found')
  })
})
