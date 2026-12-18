# Daymark · QA report

Tested 18 December 2026 on Windows using the in-app browser with a local HTTP server. The web app source under test is [4332ec9](https://github.com/adityaraj142/daymark-todo/commit/4332ec9). These are browser checks carried out with coding-assistant support. No personal task data is required.

## Manual test cases

Begin with a fresh browser profile and the five initial examples. Run in sequence. The new task is **QA browser test** and the revised title is **Revised QA test**.

| ID | Steps | Expected result and observation | Result |
| --- | --- | --- | --- |
| TC01 | Open the app on a fresh origin. | Five examples with one complete. The progress indicator reads 20%. | Pass |
| TC02 | Enter only spaces and press Add task. | A validation message appears. The list stays at five items. | Pass |
| TC03 | Add the new task with category Study and date 15 Jan 2027. | The list grows to six. The task and date are visible. | Pass |
| TC04 | Open Edit, change the title and cancel. | The original title remains in the list. | Pass |
| TC05 | Edit the same task again and save the revised title. | The revised title replaces the original. | Pass |
| TC06 | Complete the revised task and reload. | Its title, date and checked state persist. The count is two of six, or 33%. | Pass |
| TC07 | Select Completed. | Only the two completed tasks appear. | Pass |
| TC08 | Delete the revised task, then choose Undo. | It disappears and returns with the same title. | Pass |
| TC09 | Clear completed tasks, then undo. | The empty completed view appears. Undo restores the revised task. | Pass |
| TC10 | Delete the revised task again and refresh. | The task stays deleted. The summary returns to one of five. | Pass |
| TC11 | Search for STUDY and then missing example. | The matching study task appears without the grocery task. The second search shows no matches. | Pass |
| TC12 | Close search, sort A to Z and restore the default. | Alphabetical order starts with Go for an evening walk and ends with Review the portfolio design. | Pass |
| TC13 | Inspect the full list at 375 × 812 and 320 × 680. | Task names wrap and row actions remain visible. No horizontal scroll is required. | Pass |
| TC14 | Switch to dark mode and refresh. | Dark mode persists and the theme control offers light mode. | Pass |
| TC15 | Return to light mode. Remove examples through About Daymark and reload. | The saved empty list stays empty. | Pass |
| TC16 | Add the title `Check <b>title</b> & ₹` and delete it. | Angle brackets and currency remain literal text. The empty state returns after deletion. | Pass |

## Automated model tests

Run `node --test tasks.test.js`. The recorded run on Node.js 26.14.0 passed 14 checks with zero failures. The checks cover JSON storage round trips, invalid or duplicate data, title and date boundaries, date labels across a year boundary, filtering, sorting, progress and special characters.

## Limits and next checks

Only one browser engine was exercised. Mobile checks used viewport simulation. Physical devices, storage quota exhaustion, assistive technology and simultaneous edits in multiple tabs remain untested. Browser data is local and the last saved write wins across tabs.
