---
title: A failed upload call was reported as "failed" when it was really "unknown"
date: 2026-12-18
category: logic-errors
module: sentral/klippemaskin.py
problem_type: logic_error
component: background_job
symptoms:
  - "A YouTube send that lost its connection showed 'Could not post' with a 'Try again' button"
  - "Pressing 'Try again' could post the same video twice"
root_cause: logic_error
resolution_type: code_fix
severity: high
tags: [posting, youtube, composio, double-post, idempotency]
---

# A failed upload call was reported as "failed" when it was really "unknown"

## Problem
The Mac script posts a video to YouTube with one Composio call, and that call is the upload itself. When the call ended with an error, the script reported `feil` (failed), so the card offered "Try again". After a dropped connection nobody knows whether the video went up, so a second press could post it twice.

## Symptoms
- An error on stderr that looked like "connection expired" was reported as `feil`, even when the reply could not be read.
- A readable reply with `successful: false` and a broad word such as "invalid" or "403" was also reported as `feil`.

## What Didn't Work
- The tests. All of them passed, because they checked that each reply was sorted into the expected bucket, and the expected bucket was wrong. An independent reviewer reading the code found it.

## Solution
`avvisning_youtube` in `sentral/klippemaskin.py` now returns `feil` only when all three hold:

1. the reply is readable JSON,
2. `successful` is false,
3. the reply's own `error` field (never stderr) matches a narrow list: expired or disconnected connection, `quotaExceeded`, `uploadLimitExceeded`.

Everything else returns `uklar` (unclear). The hub shows that as "Might have posted" and does not offer a new send. Instagram keeps the older rule for the steps before publishing, because a failure there means nothing was published yet.

## Why This Works
"Failed" is a promise that nothing went out. For a call that both sends and confirms, that promise can only be made when the channel itself says it refused. A timeout, a crash or an unreadable reply says nothing about what happened on the other side.

## Prevention
- When one call both sends and confirms, treat any unclear answer as "unknown", never as "failed".
- Offer "try again" only when it is certain nothing went out.
- Before the first real send in any posting flow, have a separate reader look for ways to post twice. Tests will not find a wrong expectation.

## Related Issues
- Plan: `docs/plans/2026-12-18-006-feat-videoagent-paa-nett-plan.md` (U5)
