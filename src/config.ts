// Copyright © 2026 Jalapeno Labs

import type { JiraEnvConfig } from './types.js'

// Lib
import { config as loadEnv } from 'dotenv'

function getRequiredEnvValue(name: string): string {
  const value = process.env[name]

  if (!value) {
    console.debug(`Missing required env var: ${name}`)
    throw new Error(`Missing required env var: ${name}`)
  }

  return value
}

export function loadJiraConfig(): JiraEnvConfig {
  loadEnv()

  const baseUrl = getRequiredEnvValue('JIRA_BASE_URL')
  const email = getRequiredEnvValue('JIRA_EMAIL')
  const apiToken = getRequiredEnvValue('JIRA_API_TOKEN')
  const boardIdRaw = process.env.JIRA_BOARD_ID
  const projectKey = process.env.JIRA_PROJECT_KEY?.trim() || undefined
  let boardId: number | undefined

  if (boardIdRaw) {
    boardId = Number(boardIdRaw)

    if (Number.isNaN(boardId)) {
      console.debug('JIRA_BOARD_ID must be a number', { boardIdRaw })
      throw new Error('JIRA_BOARD_ID must be a number')
    }
  }

  if (!boardId && !projectKey) {
    console.debug('Missing JIRA_BOARD_ID or JIRA_PROJECT_KEY')
    throw new Error('Missing JIRA_BOARD_ID or JIRA_PROJECT_KEY')
  }

  return {
    baseUrl,
    email,
    apiToken,
    boardId,
    projectKey,
  }
}
