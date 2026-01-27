// Copyright © 2026 Jalapeno Labs

import type { AgileModels } from 'jira.js'
import type { JiraEnvConfig } from './types.js'

// Core
import { AgileClient } from 'jira.js'

export function createAgileClient(config: JiraEnvConfig): AgileClient {
  return new AgileClient({
    host: config.baseUrl,
    authentication: {
      basic: {
        email: config.email,
        apiToken: config.apiToken,
      },
    },
  })
}

function isLastBoardPage(
  response: AgileModels.GetAllBoards,
  maxResults: number,
): boolean {
  if (typeof response.isLast === 'boolean') {
    return response.isLast
  }

  if (
    typeof response.startAt === 'number'
    && typeof response.maxResults === 'number'
    && typeof response.total === 'number'
  ) {
    return response.startAt + response.maxResults >= response.total
  }

  return response.values.length < maxResults
}

async function getBoardIdForProjectKey(
  client: AgileClient,
  projectKey: string,
): Promise<number> {
  const boards: AgileModels.Board[] = []
  let startAt = 0
  const maxResults = 50

  while (true) {
    const response = await client.board.getAllBoards({
      projectKeyOrId: projectKey,
      startAt,
      maxResults,
      orderBy: 'name',
    })

    if (response.values?.length) {
      boards.push(...response.values)
    }

    if (isLastBoardPage(response, maxResults)) {
      break
    }

    startAt += maxResults
  }

  const boardsWithId = boards.filter((board) => typeof board.id === 'number')

  if (!boardsWithId.length) {
    console.debug('No boards found for project key', { projectKey })
    throw new Error(`No boards found for project key: ${projectKey}`)
  }

  const sortedBoards = boardsWithId.sort((left, right) => {
    const leftName = left.name || ''
    const rightName = right.name || ''
    return leftName.localeCompare(rightName)
  })

  if (sortedBoards.length > 1) {
    console.debug('Multiple boards found, selecting the first by name', {
      projectKey,
      boardNames: sortedBoards.map((board) => board.name || 'Unnamed board'),
    })
  }

  const selectedBoardId = sortedBoards[0].id

  if (typeof selectedBoardId !== 'number') {
    console.debug('Selected board missing id', { projectKey, board: sortedBoards[0] })
    throw new Error(`Selected board missing id for project key: ${projectKey}`)
  }

  return selectedBoardId
}

export async function resolveBoardId(
  client: AgileClient,
  config: JiraEnvConfig,
): Promise<number> {
  if (typeof config.boardId === 'number') {
    return config.boardId
  }

  if (!config.projectKey) {
    console.debug('No project key provided to resolve board id')
    throw new Error('No project key provided to resolve board id')
  }

  const boardId = await getBoardIdForProjectKey(client, config.projectKey)

  console.log(`Using board from project key ${config.projectKey}: ${boardId}`)

  return boardId
}
