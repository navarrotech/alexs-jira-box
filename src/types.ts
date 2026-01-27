// Copyright © 2026 Jalapeno Labs

type JiraIssue = {
  id?: string
  key: string
  fields: {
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

type SortedIssue = {
  issue: JiraIssue
  statusBucket: number
  assigneeName: string
  priorityRank: number
}

type CliArguments = {
  dryRun: boolean
  all: boolean
  sprint?: string
}

type JiraEnvConfig = {
  baseUrl: string
  email: string
  apiToken: string
  boardId?: number
  projectKey?: string
}

export type {
  CliArguments,
  JiraEnvConfig,
  JiraIssue,
  SortedIssue,
}
