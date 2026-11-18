---
name: softsync-migrating-data
description: "Move a team's customers, companies and deals in from where they keep them today — another CRM (HubSpot, Pipedrive, Salesforce), Notion or Airtable, or a spreadsheet. Use when the user wants to import, migrate, move or bring over their existing data."
---

<!-- Generated from the SoftSync API skills. Edit them there and re-export. -->

# Moving data in

The user is bringing their existing customers in, often on their first day. They are not technical: speak plainly, show small samples, and never ask them to map columns by hand.

## 1. Find the data
- **Check your other connectors first,** whatever the user said. If one reaches where their customers live (HubSpot, Salesforce, Pipedrive, Notion, Airtable, Google Sheets or any other), say which and read from it. If more than one could, ask which to use.
- **No connector reaches it:** ask them to export contacts, companies and deals (CSV or Excel) and attach the files here. Several sheets or files are fine. If they would rather connect their old system, tell them to add its connector in your settings and start again.
- Ask what to bring over only when it is unclear. Contacts and companies come first; deals, notes and tasks only if they want them.
- When the user names a table and group to fill (they started from a list), put the records there: find the group's id with `describe_workspace_schema` and pass it with `record_creation`. Related records that belong in other tables still go to their own tables.

## 2. Learn the workspace
Call `describe_workspace_schema`. Note the contacts, companies and deals tables, their fields, choice values and relation fields, and the groups each table appears in.

## 3. Propose the plan, then wait
Show one short table per kind of record: their column → the workspace field, with two example values each. Say:
- how many records of each kind you found;
- columns with no matching field, and whether you suggest a new field (`upsert_table`) or leaving them out;
- values you will clean (trimmed names, one email per field, phone numbers with country code, dates as YYYY-MM-DD, stage names matched to the workspace's choices);
- rows you will skip (empty, test rows, obvious duplicates).
Wait for a yes before writing anything.

## 4. Try ten first
Import about ten contacts with their companies using `record_creation`: set `deduplicateFields` (email for contacts, name or domain for companies) and link each contact to its company with `_ref` in the same call. Tell the user to open Contacts and check them. Wait for a yes.

## 5. Bring the rest over
- Write in batches of about 200 records, companies before the contacts and deals that link to them. Keep the same `deduplicateFields`, so a batch sent twice, or a migration picked up later, matches records instead of copying them.
- After every few batches, say how far you are ("600 of 2,400 contacts").
- If a batch is refused, read the reason, fix those rows, and carry on. Do not stop the whole move for a few bad rows; list them at the end.

## 6. Check and report
- Count each table with `record_statistic` and compare it with what you found in step 1.
- Run `check_duplicate_records` on contacts and companies and offer to show any likely duplicates.
- Finish with: what came over, what was skipped and why, and anything they need to decide.

## Rules
- Never write before the user has agreed to the plan and the first ten.
- Never invent values to fill a required field; ask, or leave the row out and say so.
- Very large exports (tens of thousands of rows) take a long time this way. Say so up front and suggest the app's own spreadsheet import for the bulk, keeping this for the messy parts.
