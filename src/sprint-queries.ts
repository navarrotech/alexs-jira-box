// Copyright © 2026 Jalapeno Labs

import type { AgileModels } from 'jira.js'
import type { JiraIssue } from './types.js'

// Core
import { AgileClient } from 'jira.js'

// Utility
import { normalizeIssues } from './issue-sorting.js'

function isLastSprintPage(response: AgileModels.SearchResults): boolean {
  return response.startAt + response.maxResults >= response.total
}

export async function getActiveSprint(
  client: AgileClient,
  boardId: number,
): Promise<AgileModels.Sprint | null> {
  const response = await client.board.getAllSprints({
    boardId,
    state: 'active',
    maxResults: 50,
  })

  if (!response.values?.length) {
    console.debug('No active sprints found on board', { boardId })
    return null
  }

  return response.values[0]
}

export async function getActiveAndFutureSprints(
  client: AgileClient,
  boardId: number,
): Promise<AgileModels.Sprint[]> {
  const sprints: AgileModels.Sprint[] = []
  let startAt = 0
  const maxResults = 50

  while (true) {
    const response = await client.board.getAllSprints({
      boardId,
      startAt,
      maxResults,
      state: 'active,future',
    })

    if (response.values?.length) {
      sprints.push(...response.values)
    }

    if (response.isLast) {
      break
    }

    startAt += maxResults
  }

  return sprints
}

export async function getSprintByName(
  client: AgileClient,
  boardId: number,
  sprintName: string,
): Promise<AgileModels.Sprint | null> {
  let startAt = 0
  const maxResults = 50

  while (true) {
    const response = await client.board.getAllSprints({
      boardId,
      startAt,
      maxResults,
      state: 'active,closed,future',
    })

    const match = response.values?.find((sprint) => sprint.name === sprintName)

    if (match) {
      return match
    }

    if (!response.isLast) {
      startAt += maxResults
      continue
    }

    console.debug('Sprint not found while scanning all sprints', { sprintName })
    return null
  }
}

export async function getSprintIssues(
  client: AgileClient,
  sprintId: number,
): Promise<JiraIssue[]> {
  const issues: JiraIssue[] = []
  let startAt = 0
  const maxResults = 50

  while (true) {
    const response = await client.sprint.getIssuesForSprint({
      sprintId,
      startAt,
      maxResults,
      fields: [ 'assignee', 'priority', 'status' ],
    })

    const normalized = normalizeIssues(response.issues || [])

    if (normalized.length) {
      issues.push(...normalized)
    }

    if (isLastSprintPage(response)) {
      break
    }

    startAt += maxResults
  }

  return issues
}

export async function applyIssueRanking(
  client: AgileClient,
  orderedIssues: JiraIssue[],
): Promise<void> {
  if (orderedIssues.length < 2) {
    console.debug('Not enough issues to rank, skipping ranking call')
    return
  }

  let anchorKey = orderedIssues[0].key
  let index = 1

  while (index < orderedIssues.length) {
    const batch = orderedIssues.slice(index, index + 50)

    await client.issue.rankIssues({
      issues: batch.map((issue) => issue.key),
      rankAfterIssue: anchorKey,
    })

    anchorKey = batch[batch.length - 1].key
    index += batch.length
  }
}
