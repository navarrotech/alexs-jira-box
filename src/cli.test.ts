// Copyright © 2026 Jalapeno Labs

import type { CliArguments } from './types.js'

// Core
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

// Utility
import { parseArguments } from './cli.js'

type Context = {
  originalArgv: string[]
}

function setProcessArgs(argumentsList: string[]): void {
  process.argv = [ 'node', 'script', ...argumentsList ]
}

describe('parseArguments', () => {
  beforeEach<Context>((context) => {
    context.originalArgv = [ ...process.argv ]
  })

  afterEach<Context>((context) => {
    process.argv = context.originalArgv
  })

  it<Context>('defaults dryRun to false', () => {
    setProcessArgs([])

    const parsedArguments = parseArguments()

    const expected: CliArguments = {
      dryRun: false,
      all: false,
      sprint: undefined,
    }

    expect(parsedArguments).toEqual(expected)
  })

  it<Context>('supports --dry-run and --sprint', () => {
    setProcessArgs([ '--dry-run', '--sprint', 'Sprint A' ])

    const parsedArguments = parseArguments()

    expect(parsedArguments.dryRun).toBe(true)
    expect(parsedArguments.all).toBe(false)
    expect(parsedArguments.sprint).toBe('Sprint A')
  })

  it<Context>('supports -s shorthand', () => {
    setProcessArgs([ '-s', 'Sprint B' ])

    const parsedArguments = parseArguments()

    expect(parsedArguments.sprint).toBe('Sprint B')
  })

  it<Context>('supports --all', () => {
    setProcessArgs([ '--all' ])

    const parsedArguments = parseArguments()

    expect(parsedArguments.all).toBe(true)
  })
})
