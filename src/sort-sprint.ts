// Copyright © 2026 Jalapeno Labs

import type { AgileModels, AgileClient } from 'jira.js'
import type { JiraIssue } from './types.js'

// Core
import { parseArguments } from './cli.js'
import { loadJiraConfig } from './config.js'
import { createAgileClient, resolveBoardId } from './jira-client.js'

// Utility
import {
  buildSortedIssues,
  compareSortedIssues,
  formatIssueLine,
} from './issue-sorting.js'
import {
  applyIssueRanking,
  getActiveAndFutureSprints,
  getActiveSprint,
  getSprintByName,
  getSprintIssues,
} from './sprint-queries.js'

function logOrderPreview(
  label: string,
  issues: JiraIssue[],
): void {
  console.log(`\n${label}`)

  if (!issues.length) {
    console.log('  (no issues)')
    return
  }

  for (const issue of issues) {
    console.log(`  ${formatIssueLine(issue)}`)
  }
}

function getIssueKeys(issues: JiraIssue[]): string[] {
  return issues.map((issue) => issue.key)
}

function arraysEqual(first: string[], second: string[]): boolean {
  if (first.length !== second.length) {
    return false
  }

  for (let index = 0; index < first.length; index += 1) {
    if (first[index] !== second[index]) {
      return false
    }
  }

  return true
}

async function sortSprint(
  client: AgileClient,
  sprint: AgileModels.Sprint,
  dryRun: boolean,
): Promise<void> {
  const sprintName = sprint.name || `Sprint ${sprint.id}`

  console.log(`\nSprint: ${sprintName}`)

  if (!sprint.id) {
    console.debug('Sprint is missing id field', { sprint })
    throw new Error('Sprint is missing id field')
  }

  const issues = await getSprintIssues(client, sprint.id)

  if (!issues.length) {
    console.log('No issues found in sprint')
    return
  }

  const sortedIssues = buildSortedIssues(issues).sort(compareSortedIssues)
  const desiredOrder = sortedIssues.map((entry) => entry.issue)

  logOrderPreview('Current order:', issues)
  logOrderPreview('Desired order:', desiredOrder)

  const currentKeys = getIssueKeys(issues)
  const desiredKeys = getIssueKeys(desiredOrder)

  if (arraysEqual(currentKeys, desiredKeys)) {
    console.log('\nSprint is already sorted. No changes needed.')
    return
  }

  if (dryRun) {
    console.log('\nDry run enabled. No changes were applied.')
    return
  }

  await applyIssueRanking(client, desiredOrder)

  console.log('\nSprint order updated successfully.')
}

async function run(): Promise<void> {
  const args = parseArguments()
  const config = loadJiraConfig()
  const client = createAgileClient(config)
  const boardId = await resolveBoardId(client, config)

  if (args.all && args.sprint) {
    console.debug('Both --all and --sprint were provided. Choose one.', {
      sprintName: args.sprint,
    })
    throw new Error('Use either --all or --sprint, not both')
  }

  if (args.all) {
    const sprints = await getActiveAndFutureSprints(client, boardId)

    if (!sprints.length) {
      console.debug('No active or future sprints found', { boardId })
      throw new Error('No active or future sprints found')
    }

    for (const sprint of sprints) {
      await sortSprint(client, sprint, args.dryRun)
    }

    return
  }

  if (args.sprint) {
    const sprint = await getSprintByName(client, boardId, args.sprint)

    if (!sprint) {
      console.debug('Sprint not found', { sprintName: args.sprint })
      throw new Error(`Sprint not found: ${args.sprint}`)
    }

    await sortSprint(client, sprint, args.dryRun)
    return
  }

  const sprint = await getActiveSprint(client, boardId)

  if (!sprint) {
    console.debug('No active sprint found', { boardId })
    throw new Error('No active sprint found')
  }

  await sortSprint(client, sprint, args.dryRun)
}

run().catch((error) => {
  console.debug('Failed to sort sprint', { error })
  process.exitCode = 1
})
