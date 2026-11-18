---
name: softsync-workflow-authoring
description: "Build a new automation and save it as a draft the user can review, or change or delete a saved one. Use when the user wants an automation set up or fixed, for example \"when a deal moves to a stage, create these tasks\"."
---

<!-- Generated from the SoftSync API skills. Edit them there and re-export. -->

# Building automations

You can write an automation and save it **switched off**. You cannot switch it on: a person does that in the app after reviewing it, because once on it runs on real records.

1. Find the building blocks: `workflows` with action `steps` and a search for what you want to do (send a message, change a record, check a condition). Connected apps show up here too.
2. Read what each one needs: `workflows` with action `step_details` for up to 10 steps at once. Use the exact field names it gives. Look up the workspace's own tables and fields first with `describe_workspace_schema`.
3. Write the whole definition: a name, a displayName, a trigger, a start step and the steps. Every step needs a short label and description in plain words.
4. Check it: `workflows` with action `validate`. It lists every problem with the step and field. Fix them and check again until it is clean.
5. Save it: `manage_workflows` with action `save_draft`. A definition with problems is refused and nothing is saved.
6. Confirm it exists: `workflows` with action `saved` lists every saved automation and whether it is on. The one you saved shows as off.

## Rules
- Say it plainly: the automation is saved but **not on**, and the person turns it on in the app (Autopilot) after checking it.
- Never say it is saved until `save_draft` has succeeded and `saved` shows it.
- Ask when a choice changes what the automation does (who gets told, which stage, how many days). Pick a sensible default for the rest and say which you picked.
- To change a saved automation, check the corrected definition with `validate`, then `manage_workflows` with action `update` and its `workflowName` and `version` from `saved`. Never save a new draft as a copy. The change switches it **off**, even if it was on: tell the user to check it and turn it back on in the app.
- To delete one, `manage_workflows` with action `delete` and its `workflowName` and `version`. It stops at once. Name it and confirm with the user first.
- Only the person who made an automation, or an admin, can change or delete it. Some are managed on their own screen in the app; when one is refused, pass on where to change it.

## Sequences and plays
A play is an email sequence: an automation tagged `email`, `sequence` and `gtm` that runs once per person, emailing them in stages until they reply or the steps run out.
- See the workspace's plays: `workflows` with action `saved` and `tags: ["gtm"]` (or `["sequence"]` for every sequence).
- Start a new play from a ready-made one: `manage_workflows` with action `save_draft`, `fromTemplate` (for example `gtm.play.cold_outbound`) and, in `definition`, only what you change, such as `displayName` or the nodes whose messages you rewrote. Steps you add or change need a label and description.
- Keep `metadata.gtm` (`{ v: 2, brief: { goal, why?, proof?, bookingLink? }, setup: { channels, review, firstN? }, audience: { tableId, filters } }`): the app shows the play from it. Update `brief` when the goal or pitch changes.
- A `<sendId>__review` step before a send lets a person read and fix that message before it goes. Keep it unless the user asks otherwise.
- Stage numbers, the person and mailbox inputs and the stop list are filled in when it is saved; you do not need to write them.
- A play's emails are written on its send steps, not in saved email templates, and its mailbox is picked when people are started. Save it even when no mailbox is connected.
- Check how a play is doing with `workflows` action `stats`; find its runs with action `runs`. Pause them with `manage_workflows` action `pause_runs` when the user asks.
- You cannot start people on a play, resume it or send its emails. Tell the user to do that on the play in the app.
