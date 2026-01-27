// Copyright © 2026 Jalapeno Labs

import type { JiraEnvConfig } from './types.js'

// Core
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Utility
import { loadJiraConfig } from './config.js'

type Context = {
  environmentSnapshot: NodeJS.ProcessEnv
  debugSpy: ReturnType<typeof vi.spyOn>
}

function setBaseEnv(): void {
  process.env.JIRA_BASE_URL = 'https://example.atlassian.net'
  process.env.JIRA_EMAIL = 'alex@example.com'
  process.env.JIRA_API_TOKEN = 'token-value'
  process.env.JIRA_BOARD_ID = ''
  process.env.JIRA_PROJECT_KEY = ''
}

describe('loadJiraConfig', () => {
  beforeEach<Context>((context) => {
    context.environmentSnapshot = { ...process.env }
    context.debugSpy = vi.spyOn(console, 'debug').mockImplementation(() => undefined)
    process.env.DOTENV_CONFIG_QUIET = 'true'
  })

  afterEach<Context>((context) => {
    process.env = context.environmentSnapshot
    context.debugSpy.mockRestore()
  })

  it('loads config with board id', () => {
    setBaseEnv()
    process.env.JIRA_BOARD_ID = '123'

    const config = loadJiraConfig()

    const expected: JiraEnvConfig = {
      baseUrl: 'https://example.atlassian.net',
      email: 'alex@example.com',
      apiToken: 'token-value',
      boardId: 123,
      projectKey: undefined,
    }

    expect(config).toEqual(expected)
  })

  it('loads config with project key', () => {
    setBaseEnv()
    process.env.JIRA_PROJECT_KEY = 'LABS'

    const config = loadJiraConfig()

    expect(config.projectKey).toBe('LABS')
    expect(config.boardId).toBeUndefined()
  })

  it('throws when missing board id and project key', () => {
    setBaseEnv()

    expect(() => loadJiraConfig()).toThrow('Missing JIRA_BOARD_ID or JIRA_PROJECT_KEY')
  })

  it('throws on invalid board id', () => {
    setBaseEnv()
    process.env.JIRA_BOARD_ID = 'not-a-number'

    expect(() => loadJiraConfig()).toThrow('JIRA_BOARD_ID must be a number')
  })
})
