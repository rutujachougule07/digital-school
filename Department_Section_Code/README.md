# Department section

This bundle contains the Department Management page and its stylesheet.
The page lets an authorized school user create, rename, and delete departments,
then assign classes to each department.

## Integration

- Copy `src/pages/Department.js` and `src/pages/Department.css` into the same
  paths in the target React app.
- Add the `/department` route to the target router and a sidebar link to that
  route. The source app already uses `/department`.
- The page expects `udiseNumber` and `language` in `localStorage`.
- It currently reads/writes Firebase Realtime Database at
  `schoolRegister/{udiseNumber}/department/{departmentName}`. Department class
  assignments are stored as `{ "Class I": true, ... }`. The database URL is
  hard-coded in `Department.js`; update it for the target project or replace the
  REST calls with the target project's Firebase service.
- Configure Firebase Realtime Database security rules and authenticated access
  for the target project. Do not make school data publicly writable.
- The edit/delete icons use Font Awesome classes, so load Font Awesome CSS in the
  target app.

No Firebase credentials or project configuration are included in this bundle.
