# Final handoff — Campus Xerox Parts A + B + C + D

## Project status

The final integrated application continues the existing A+B+C Vite project. Part D adds a separate frontend admin experience and connects it to the existing shared services. No second React app, router, order store, pricing engine or student login was created.

## Part D changes

### Admin access and navigation
- Added `/admin/login` and an admin entry link on the student login page.
- Demo credentials: `admin@campusxerox.demo` / `Admin@123`.
- Added `adminAuthService.js` with its own `cx_demo_admin_session` key and a frontend-only `AdminRoute` guard.
- Added `AdminLayout` with responsive desktop sidebar and mobile drawer.
- Student login/context remains unchanged and separate from the admin demo session.

### Admin pages
- `AdminDashboardPage.jsx`: total, pending, printing, ready, completed and today's order counts plus demo revenue.
- `AdminQueuePage.jsx`: reads `getAllOrders()`, searches token/order/student, filters order status, COD/online demo and payment status, updates order status through `updateOrderStatus()`, and records COD counter payment through `updateOrderPaymentStatus()`.
- `AdminCompletedPage.jsx`: completed-order search and detail view.
- `AdminFilesPage.jsx`: add and delete catalogue records through the shared `shopLibraryService.js`.
- `AdminPricingPage.jsx`: edit B&W/colour rates, paper multipliers, binding fees, poster finish fees and order-level settings through the existing centralized price configuration.

### Shared service integration
- `orderService.js`: added `updateOrderPaymentStatus()` for demo COD payment recording. Online demo payments cannot be converted to verified `paid` records. Payment history is separate from order status history.
- `adminSettingsService.js`: persists and hydrates admin price edits from `cx_demo_pricing_settings`; it mutates the existing `PRINT_CONFIG` / `ORDER_PRICING` objects so the existing `pricingService.js` calculations remain the only price maths.
- `pricingService.js`: hydrates saved admin price settings before calculations.
- `shopLibraryService.js`: the student library now reads the default catalogue or shared `cx_demo_shop_files` storage; added `addShopFile()` and `deleteShopFile()`.
- Student `OrdersPage.jsx`: removed the old student-side “Demo: advance status” control. Students can still cancel eligible orders. Admin changes create status-history entries consumed by student notification derivation.
- Existing student routes, pages, cart, checkout, order records, queue token generation and status tracking are preserved.

## Routes

| Route | Purpose |
|---|---|
| `/login`, `/register` | Student authentication demo |
| `/dashboard`, `/profile`, `/notifications` | Student account pages |
| `/upload`, `/shop-files`, `/configure-print` | Student print preparation |
| `/cart`, `/checkout`, `/queue` | Student cart, checkout and order tracking |
| `/order-confirmation/:orderId` | Student confirmation/token page |
| `/admin/login` | Admin demo login |
| `/admin` | Admin dashboard |
| `/admin/queue` | Queue and payment management |
| `/admin/completed` | Completed orders |
| `/admin/files` | Shared shop file catalogue management |
| `/admin/pricing` | Shared demonstration price settings |

## Shared localStorage keys

| Key | Purpose |
|---|---|
| `cx_demo_session` | Student demo session |
| `cx_demo_admin_session` | Separate admin demo session |
| `cx_demo_orders` | Shared order records for all students and admin |
| `cx_demo_order_counters` | Daily order ID counter |
| `cx_demo_pricing_settings` | Admin-edited pricing settings |
| `cx_demo_shop_files` | Admin-managed shop file catalogue |
| `cx_demo_cart_<studentId>` | Student cart per student |

## How to test

1. Run `npm install`.
2. Run `npm test` for unit tests.
3. Run `npm run build` to check Vite/PWA production build.
4. Run `npm run dev` and open the app.
5. Register a student and log in.
6. Upload a PDF/image or select a shop library item.
7. Configure printing and add one or more items to cart.
8. Confirm the central price calculation, edit copies/settings, then checkout.
9. Place one COD order and one successful online-demo order. Try failed online demo payment and confirm no order is created and cart remains.
10. Open the order confirmation and student queue tracking pages.
11. Log out of the student area if desired; open `/admin/login` and use the demo credentials.
12. Confirm dashboard metrics and both test orders appear in the admin queue.
13. Search by queue token/order ID/student, filter COD/online demo and pending/paid/demo-paid, then change an order through accepted, printing, ready and completed.
14. Mark a COD order paid at the counter and confirm it is reflected in the shared order record. Online demo payment must remain labelled demo-paid.
15. Open Completed Orders and search the completed token/order.
16. Add a catalogue entry in Shop File Management; return to the student Shop Files page and confirm it appears. Delete it in admin and confirm it disappears from the student library.
17. Change a B&W or colour rate in Pricing Settings, save, then return to student cart/print configuration and confirm the centralized estimate uses the new rate. Placed order totals remain snapshots.
18. Return to the student's Orders and Notifications pages and confirm admin status updates appear after revisiting/refreshing.
19. Repeat key pages at desktop and mobile widths. Check the mobile navigation drawer and tables/cards for horizontal overflow.
20. Run `npm run build` and `npm run preview` to inspect the production/PWA shell.

## Verification performed in this handoff environment

- The uploaded archive was extracted and its project tree, README, handoff, routes, shared order service, pricing service, shop library service, auth context, layouts and relevant student pages were inspected.
- The ZIP's existing `node_modules` was not included. `npm install` timed out in this environment. An offline install was attempted but the npm cache lacked the `yallist@3.1.1` tarball, so `npm ci --offline` could not complete.
- Consequently `npm test` could not start (`vitest: not found`) and `npm run build` could not be executed because dependencies were unavailable. Do not interpret this as a successful test/build.
- Part D unit tests were added in `src/tests/partD.test.js`; they should be run with `npm install && npm test` in a network-enabled development environment.
- Browser-driven end-to-end testing and responsive visual inspection remain to be completed after dependencies are installed.

## Important limitations

This is a frontend-only demonstration. Admin login is not secure; localStorage is editable by the browser user; there is no backend role enforcement, real payment verification, real file upload/storage, cross-device synchronization or external notifications. Do not deploy with these demo credentials or localStorage authorization as a production security boundary.

## Recommended Supabase migration order

1. Add Supabase Auth and secure student/admin role metadata; enforce all access with RLS.
2. Add tables for student profiles, shop files, pricing settings, orders, order items, payment events and notifications.
3. Add private Storage buckets for student uploads and shop library files with server-validated access.
4. Replace internals of `studentService`, `shopLibraryService`, `pricingService` settings persistence and `orderService` while retaining the frontend service contracts.
5. Generate order IDs/tokens and update status/payment transitions using database transactions or trusted server functions.
6. Integrate a payment gateway using backend-only secrets and verified webhooks.
7. Add Realtime subscriptions or a notification service for student queue updates.
8. Configure Vercel deployment and production environment variables; never expose Supabase service-role keys in client code.
