# Daymark · Todo List Application

[Open the live app](https://adityaraj142.github.io/daymark-todo/) · [Manual QA report](./TESTING.md) · [Automated tests](./tasks.test.js)

Daymark is a responsive, single-page task manager built with HTML, CSS and vanilla JavaScript. Create a task, set an optional due date or category, and check it off. Refresh the page to see the same list.

## Try it in one minute

1. Enter **Test the checkout flow**, choose **Study**, pick a date and press **Enter**.
2. Use the pencil to change the title. Select the circle to complete it and check the progress bar.
3. Open **Completed** and delete the task. Use **Undo** within ten seconds to recover it.
4. Reload the page. The edited task and its completion state should still be there.

New visitors see five example tasks. Open **About Daymark** using the question mark and choose **Remove example tasks** for a clean list. Editing an example turns it into a personal task.

## Features

- Create, edit, delete, complete and reopen tasks in place.
- Filter by status, search by title or category, and sort by date, name or newest first.
- Review progress, clear completed items and undo the most recent deletion.
- Switch between light and dark modes. Use `/` for search and `Esc` to dismiss dialogs.
- Access the same browser's saved tasks after closing and reopening the page.

## Design and storage

The responsive interface uses CSS Grid and Flexbox, native form fields and dialogs, and original SVG artwork. The app uses no package dependencies, trackers, credentials or backend. It stores tasks under `daymark.tasks.v1` and the theme under `daymark.theme.v1` in browser localStorage. Storage is specific to the browser profile and origin. Clearing site data removes the list. Tasks do not sync between devices.

| File | Responsibility |
| --- | --- |
| [index.html](./index.html) | Semantic structure, forms and accessible controls |
| [styles.css](./styles.css) | Responsive layout and colour themes |
| [app.js](./app.js) | UI events, storage, editing and undo |
| [tasks.js](./tasks.js) | Validation, filtering, date labels and counts |
| [tasks.test.js](./tasks.test.js) | Regression checks using the Node.js test runner |

## Run locally

Clone the project and serve it on a loopback address. The app uses browser APIs available on HTTPS and localhost.

```sh
git clone https://github.com/adityaraj142/daymark-todo.git
cd daymark-todo
python -m http.server 8265 --bind 127.0.0.1
```

Open [the local app](http://127.0.0.1:8265/). With Node.js 20 or newer, run the model tests from the project directory.

```sh
node --test tasks.test.js
```

## Quality assurance

The [test report](./TESTING.md) covers the main user flows, boundary cases and persistence checks. Browser testing and model tests are documented separately so each result can be reproduced.
