// Copyright © 2026 Jalapeno Labs

import type { CliArguments } from './types.js'

// Core
import yargs from 'yargs'
import { hideBin } from 'yargs/helpers'

export function parseArguments(): CliArguments {
  const parser = yargs(hideBin(process.argv))
    .scriptName('sort')
    .option('dry-run', {
      type: 'boolean',
      default: false,
      describe: 'Preview changes without updating Jira',
    })
    .option('sprint', {
      alias: 's',
      type: 'string',
      describe: 'Sprint name (defaults to active sprint)',
    })
    .option('all', {
      type: 'boolean',
      default: false,
      describe: 'Sort all active and future sprints for the board',
    })
    .help()

  const args = parser.parseSync()

  return {
    dryRun: Boolean(args['dry-run']),
    all: Boolean(args.all),
    sprint: args.sprint || undefined,
  }
}
