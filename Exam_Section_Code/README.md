# Exam section code

This bundle covers the Exam submenu currently wired into Digital School:

- Create Test (`/teacherandqueform`)
- Enter Student Results (`/studentresult`)
- Create Aptitude Test (`/aptitude-test`)
- Aptitude Test Report (`/aptitude-test-report`)

The complete `src/pages/Exam` folder is included, along with its attendance
lookup helpers, Firebase compatibility adapter, and related tests. `Test.js` and
`TakeTest.js` are included as existing source files, but are not registered as
routes in the current app.

## Flow and data storage

1. A teacher creates a class/division test and questions, or creates an aptitude
   assessment.
2. Test definitions and entered marks are stored in browser `localStorage`,
   namespaced by UDISE number. Aptitude tests and reports are stored there too.
3. Student names and class/division options are obtained through the shared
   Attendance service and the project's Firebase setup.
4. The aptitude report calculates category scores/insights, displays a radar
   chart, and can download a PDF report.

Because the test/result records are in `localStorage`, they are specific to that
browser and are not automatically synchronized between users or devices. For a
multi-user deployment, replace the storage helpers with the target project's
authenticated server/database service.

## Integrating into another project

- Copy `src/pages/Exam` into the same path. Copy
  `src/pages/Attendance/attendanceService.js`,
  `src/services/firestoreService.js`, and `src/pages/firebase.js` if the target
  project uses these same shared helpers.
- `src/pages/firebase.js` imports the target app's `src/firebase.js`; provide
  your own Firebase configuration there. No Firebase configuration or secrets
  are included in this ZIP.
- Add the four route paths above to the target router and add the matching menu
  links to its sidebar. The current page-permission paths are
  `/teacherandqueform`, `/studentresult`, `/aptitude-test`, and
  `/aptitude-test-report`.
- Required frontend packages include React, `react-icons`, `jspdf`,
  `chart.js`, `react-chartjs-2`, and Firebase SDK packages used by the target
  project's shared data services.
- Keep existing project files and merge only the routes/sidebar/permission
  entries needed; do not replace the target app's complete router or sidebar
  with unrelated Digital School code.
- Run the included `*.test.js` files with the target project's test runner.
