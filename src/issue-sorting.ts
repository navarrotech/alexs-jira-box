// Copyright © 2026 Jalapeno Labs

import type { JiraIssue, SortedIssue } from './types.js'

type IssueLike = {
  id?: string
  key?: string
  fields?: {
    assignee?: {
      displayName?: string | null
    } | null
    priority?: {
      name?: string | null
    } | null
    status?: {
      name?: string | null
    } | null
  }
}

const PRIORITY_NAME_ORDER = [
  'highest',
  'high',
  'medium',
  'low',
  'lowest',
  'p1',
  'p2',
  'p3',
  'p4',
  'p5',
  'blocker',
  'critical',
  'major',
  'minor',
  'trivial',
] as const

function normalizeValue(value?: string | null): string {
  if (!value) {
    return ''
  }

  return value.trim().toLowerCase()
}

export function normalizeIssues(issues: IssueLike[]): JiraIssue[] {
  const normalizedIssues: JiraIssue[] = []

  for (const issue of issues) {
    if (!issue.key || !issue.fields) {
      console.debug('Skipping issue missing key or fields', {
        issueId: issue.id,
        issueKey: issue.key,
      })
      continue
    }

    normalizedIssues.push({
      id: issue.id,
      key: issue.key,
      fields: {
        assignee: issue.fields.assignee ?? null,
        priority: issue.fields.priority ?? null,
        status: issue.fields.status ?? null,
      },
    })
  }

  return normalizedIssues
}

export function getAssigneeName(issue: JiraIssue): string {
  const displayName = issue.fields.assignee?.displayName
  const normalized = displayName?.trim()

  if (normalized) {
    return normalized
  }

  return 'Unassigned'
}

export function getStatusBucket(statusName?: string | null): number {
  const normalized = normalizeValue(statusName)

  if (!normalized) {
    return 4
  }

  if (normalized.includes('blocked')) {
    return 5
  }

  if (normalized === 'closed') {
    return 0
  }

  if (normalized === 'done') {
    return 1
  }

  if (normalized.includes('review')) {
    return 2
  }

  if (normalized.includes('progress')) {
    return 3
  }

  return 4
}

export function getPriorityRank(priorityName?: string | null): number {
  const normalized = normalizeValue(priorityName)

  if (!normalized) {
    return PRIORITY_NAME_ORDER.length + 1
  }

  const index = PRIORITY_NAME_ORDER.findIndex((name) => name === normalized)

  if (index === -1) {
    return PRIORITY_NAME_ORDER.length + 1
  }

  return index
}

export function buildSortedIssues(issues: JiraIssue[]): SortedIssue[] {
  return issues.map((issue) => ({
    issue,
    statusBucket: getStatusBucket(issue.fields.status?.name || undefined),
    assigneeName: getAssigneeName(issue),
    priorityRank: getPriorityRank(issue.fields.priority?.name || undefined),
  }))
}

export function compareSortedIssues(left: SortedIssue, right: SortedIssue): number {
  const assigneeComparison = left.assigneeName.localeCompare(right.assigneeName)

  if (assigneeComparison !== 0) {
    return assigneeComparison
  }

  if (left.statusBucket !== right.statusBucket) {
    return left.statusBucket - right.statusBucket
  }

  if (left.priorityRank !== right.priorityRank) {
    return left.priorityRank - right.priorityRank
  }

  return left.issue.key.localeCompare(right.issue.key)
}

export function getPriorityLabel(issue: JiraIssue): string {
  return issue.fields.priority?.name || 'No Priority'
}

export function getStatusLabel(issue: JiraIssue): string {
  return issue.fields.status?.name || 'Unknown'
}

export function formatIssueLine(issue: JiraIssue): string {
  const assignee = getAssigneeName(issue)
  const priority = getPriorityLabel(issue)
  const status = getStatusLabel(issue)

  return `${issue.key} | ${assignee} | ${status} | ${priority}`
}
