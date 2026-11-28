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

## Campaigns
Campaigns (automations tagged `gtm`) have their own tools and order of work: follow the campaigns skill. Make and change them with `manage_campaigns`, not `save_draft`.
