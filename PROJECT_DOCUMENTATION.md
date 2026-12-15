# Campus Xerox — Final Project Documentation

## 1. Project overview

Campus Xerox is a single integrated college Xerox shop queue-management application. It provides a student-facing print ordering workflow and a separate shop-admin demonstration area. The current release is a frontend prototype using browser-local mock data; it is structured for later Supabase integration.

## 2. Features

### Student module
- Register and sign in with a local demonstration student account.
- View dashboard, profile and order notifications.
- Upload PDF/image metadata for print jobs.
- Browse the shared shop file catalogue.
- Configure normal or poster printing, paper size, B&W/colour, single/double-sided, copies, pages per sheet, page range, binding, finish and notes.
- Add jobs to cart, edit print configuration and remove jobs.
- View centralized price estimates and proceed to checkout.
- Choose pay at shop (COD) or simulated online payment.
- Receive an order ID and queue token; view order history and status progress.
- Cancel eligible orders before printing begins.

### Admin module
- Use the separate admin demo login.
- View total, pending, printing, ready, completed and today's order counts.
- View a demonstration revenue summary based on non-cancelled paid/demo-paid order records.
- Search the shared queue by token, order ID or student; filter order status, payment method and payment status.
- Update orders through placed, accepted, printing, ready for collection, completed or cancelled.
- Record COD as paid at the shop in the demo record. Online demo payment remains explicitly unverified.
- Search and inspect completed orders.
- Add and delete shop library catalogue records used by students.
- Edit shared B&W/colour rates, paper size multipliers, sided-printing multipliers, binding fees, poster rates/finishes and order-level fees/limits.
- Generate student-visible in-app order update entries from order status history.

## 3. Technology stack

| Layer | Technology |
|---|---|
| UI | React 19, JavaScript |
| Build/dev server | Vite 5 |
| Styling | Tailwind CSS 3 |
| Routing | React Router DOM 7 |
| Icons | Lucide React |
| PWA | vite-plugin-pwa |
| Demo persistence | Browser localStorage |
| Planned backend | Supabase Auth, Database, Storage, Realtime |
| Planned deployment | Vercel |

## 4. Project structure

```text
campus-xerox/
├── public/                 PWA icons and offline page
├── src/
│   ├── components/         Shared visual components and order summaries
│   ├── config/             Shared app, route navigation and pricing config
│   ├── context/            Student auth context
│   ├── layouts/            Auth, student and admin layouts
│   ├── pages/
│   │   ├── auth/           Student login and registration
│   │   ├── student/        Student ordering and tracking pages
│   │   └── admin/          Admin login, dashboard, queue, files and prices
│   ├── routes/             Central router and access guards
│   ├── services/           Shared data access and business logic
│   ├── styles/             Tailwind entry stylesheet
│   ├── tests/              Part A, B, C and D unit tests
│   └── utils/               Validation and ID helpers
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
├── tailwind.config.js
├── README.md
├── HANDOFF.md
└── PROJECT_DOCUMENTATION.md
```

## 5. Installation and running

**Prerequisite:** Node.js 18 or later and npm.

```bash
npm install
npm run dev
```

Open `http://localhost:5174` after starting the dev server.

Useful commands:

```bash
npm test       # Run Vitest unit tests
npm run build  # Create production and PWA build
npm run preview
```

## 6. Demo login

**Student:** create an account through the student registration page. Use the registered phone number or USN to sign in.

**Admin demo account:**

- Username: `admin@campusxerox.demo`
- Password: `Admin@123`
- Login route: `/admin/login`

The student login page also provides a Shop Admin login link. Admin demo credentials are public frontend values and do not provide production security.

## 7. Shared data integration

- `orderService.js` owns the shared `cx_demo_orders` collection. Student and admin views read and update the same order records.
- `pricingService.js` remains the only pricing calculation engine. Admin values are applied to the existing `PRINT_CONFIG` and `ORDER_PRICING` configuration objects and saved under `cx_demo_pricing_settings`.
- `shopLibraryService.js` is shared by the student catalogue and admin controls. Admin catalogue changes are saved under `cx_demo_shop_files`.
- Admin authentication uses a separate `cx_demo_admin_session` key and does not replace student authentication.
- Student in-app notifications are derived from the shared order status history. Storage events refresh relevant student views across browser tabs where supported.

## 8. Frontend-only limitations

- All data is stored locally in the current browser profile. It is not shared across different devices or browser profiles.
- Authentication and admin role checks are not secure. There is no backend authorization or Row Level Security.
- Student phone numbers are not OTP-verified.
- Uploaded file contents are not stored on a server; upload metadata is browser-local.
- Admin-added shop file entries are catalogue/demo references, not uploaded cloud documents.
- Online payment is simulated. No payment gateway is connected and no money is charged.
- COD paid status is a manual demonstration record, not verified accounting.
- There are no SMS, WhatsApp, push or backend-triggered notifications. Student order notifications are in-app records based on status history.
- Browser localStorage can be edited or cleared by the user.

## 9. Future backend integration requirements

1. Implement Supabase Auth for students and admins, with server-enforced role authorization.
2. Create database tables for student profiles, shop files, pricing settings, orders, order items, payment events and notifications.
3. Enable Row Level Security so students can read only their own orders and admins can manage shop-wide data.
4. Move uploaded student documents and shop library assets into private Supabase Storage buckets with validated access.
5. Replace localStorage service internals with Supabase queries while retaining shared service contracts.
6. Generate unique order IDs and queue tokens in trusted database functions/transactions.
7. Validate order status transitions and payment updates on the server.
8. Integrate a payment provider only through trusted backend endpoints and verified webhooks.
9. Add Supabase Realtime or another authenticated notification mechanism for cross-device status updates.
10. Keep API secrets and service-role keys in server-side environment variables only; never include them in frontend code.
11. Configure the production environment and deploy the frontend through Vercel.

## 10. Verification status

The project source was statically parsed and checked for relative import resolution. Service-level smoke tests passed for admin demo login, shared shop file CRUD, pricing persistence, student order creation, admin status updates, student notification derivation, COD payment recording and order completion.

The environment used to prepare this ZIP did not have the project's dependencies installed. Network installation timed out, offline installation could not find a required cached package, and therefore the Vitest suite and Vite production build could not be run here. Run `npm install`, `npm test` and `npm run build` in a network-enabled development environment before treating this as a fully verified release. Browser end-to-end and responsive visual testing also remain outstanding.
