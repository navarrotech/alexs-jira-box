# alexs-jira-box

Small CLI toolkit for Jira Cloud, built with TypeScript + tsx.

## Requirements

- Node 23.11+
- Yarn Berry (node-modules linker)

## Setup

1) Install deps

```bash
npm --global install corepack
corepack enable
yarn
```

2) Create `.env` from `.env.example`

```bash
cp .env.example .env
```

3) Fill in Jira credentials and board/project settings into your .env file.

## Scripts

Sort sprint issues by assignee, status bucket, then priority:

```bash
yarn sort
```

Target a specific sprint:

```bash
yarn sort --sprint "Sprint Name"
```

Sort all active + future sprints on the board:

```bash
yarn sort --all
```

Dry run preview:

```bash
yarn sort --dry-run
```

Typecheck:

```bash
yarn typecheck
```

Run unit tests:

```bash
yarn test
```

## Sorting rules

Ordering is grouped by assignee (alphabetical), then by status bucket, then by priority:

1) Closed
2) Done
3) In Review
4) In Progress
5) Other statuses (On Deck, Backlog, etc.)
6) Blocked

Priority is applied last, highest-to-lowest by common names (Highest, High, Medium, Low, Lowest, P1–P5, etc.).

## Environment

See `.env.example` for the supported variables. You can provide either `JIRA_BOARD_ID` or `JIRA_PROJECT_KEY`.
