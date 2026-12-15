# Campus Xerox — Final Integrated Application (Parts A + B + C + D)

Campus Xerox is one responsive React application for a college Xerox shop. Students can register, prepare print jobs, place demonstration orders and track queue tokens. Shop administrators can manage the shared order queue, catalogue and demonstration prices.

## Technology stack

- React 19 + Vite 5 + JavaScript
- Tailwind CSS 3
- React Router DOM 7
- Lucide React icons
- Progressive Web App via `vite-plugin-pwa`
- Browser `localStorage` mock persistence for the current frontend-only stage
- Planned backend: Supabase; planned deployment: Vercel

## Features

### Student features (Parts A–C)
- Student registration with validation and generated student IDs.
- Demo student login by registered phone number or USN.
- Student dashboard, profile and navigation.
- Upload PDF/image document metadata in the browser.
- Browse the shared shop file library and select catalogue files to print.
- Configure normal or poster printing, paper size, colour, sides, binding, copies, page ranges and notes.
- Cart management, edit print settings and centralized live price calculation.
- Checkout with pay-at-shop (COD) or simulated online payment.
- Order confirmation, unique queue token, order history and status tracking.
- In-app notification list derived from order status history.

### Shop admin features (Part D)
- Separate admin entry point at `/admin/login`.
- Admin dashboard with order counts, today's orders and a demonstration revenue summary.
- Shared order queue with search, order-status updates and payment method/status filters.
- COD payment can be recorded as paid at the counter in demo data. Online demo payments cannot be marked as verified.
- Completed-order search and read-only print detail view.
- Add/delete shop library catalogue records used by the student-side library.
- Edit the same centralized printing configuration used by student price calculations, including single-/double-sided price multipliers.
- Student notification entries are derived from admin order status updates in the shared order service.

## Demo login details

**Student:** register a student account in the app, then log in with the registered phone number or USN.

**Admin:**
- Username: `admin@campusxerox.demo`
- Password: `Admin@123`
- Entry: select **Shop admin? Admin login** on the student login page, or open `/admin/login`.

These credentials and role checks are frontend demonstration access only. They are not secure authentication.

## Install and run

Requires Node.js 18 or later.

```bash
npm install
npm run dev
```

Open `http://localhost:5174` after starting the dev server.

Other commands:

```bash
npm test           # Vitest unit tests for Parts A, B, C and D
npm run build      # Production build and PWA assets
npm run preview    # Preview the production build
```

## Project structure

```text
src/
  components/       Shared student/admin UI components and order summaries
  config/           Shared app, print, payment, order and navigation configuration
  context/          Student authentication context
  layouts/          Shared auth, student and admin layouts
  pages/
    auth/           Student login and registration
    student/        Student dashboard, upload, library, print, cart, checkout and tracking
    admin/          Admin login, dashboard, queue, completed orders, files and pricing
  routes/           Central route configuration and student/admin route guards
  services/         Shared localStorage, student, file, cart, order, pricing and admin demo services
  styles/           Tailwind entry styles
  tests/            Unit tests for Parts A, B, C and D
public/             PWA icons and offline shell
README.md           Project overview and setup
PROJECT_DOCUMENTATION.md  Final project documentation
HANDOFF.md          Final integration and backend handoff notes
```

## Shared data and integration contracts

- All orders are read and updated through `src/services/orderService.js` under `cx_demo_orders`.
- Student and admin queue pages use the same order record and status functions.
- All print price calculations remain in `src/services/pricingService.js`.
- Admin price edits are persisted under `cx_demo_pricing_settings` and hydrate the existing `PRINT_CONFIG` / `ORDER_PRICING` objects. Student cart estimates continue to use the central pricing functions.
- Student and admin shop file views use `src/services/shopLibraryService.js`; admin edits persist under `cx_demo_shop_files`.
- Student order notifications are derived from shared order status history. They are in-app demonstration entries, not push notifications.

## Frontend-only limitations

- Student registration, student/admin sessions, orders, carts, uploads metadata, shop catalogue and pricing settings use this browser's localStorage. Clearing browser data removes them.
- Admin demo credentials are visible in the frontend source and must never be treated as secure authentication.
- There is no real OTP verification, server-side authorization, file storage, SMS, WhatsApp, web push or live synchronization across devices.
- Uploaded document contents are not sent to a server. The app stores upload metadata in the browser.
- Admin-added shop files create catalogue/demo reference records; they do not upload actual files to cloud storage.
- Online payment is simulated and does not connect to a gateway or charge money. COD payment status is a manual demo record, not verified accounting.
- Revenue figures are calculated from demonstration orders marked paid or demo-paid.
- Data is local to the browser profile. For the student to see an admin change, both roles must use the same browser storage; refresh or revisit the student page to reload the latest state.

## Future Supabase integration

1. Replace student/admin demo authentication with Supabase Auth and server-enforced role/permission policies.
2. Create shared tables for students/profiles, shop files, pricing settings, orders, order items, payment records and notifications.
3. Move uploaded files to a private Supabase Storage bucket with authorization and signed access where needed.
4. Replace service internals while preserving the shared service contracts and data models.
5. Use database transactions or server functions for order IDs, unique queue tokens, payment transitions and order status updates.
6. Use Row Level Security so students can access only their records and admins can access shop-wide records.
7. Integrate a real payment provider only through trusted backend functions; verify provider webhooks server-side.
8. Add Supabase Realtime or a server notification service for cross-device queue updates and notifications.
9. Store secrets only in server-side environment variables; never expose service-role keys in frontend code.
10. Configure production environment variables and deploy the built app to Vercel.

See `HANDOFF.md` for the Part D implementation details, verification notes and backend migration guidance.
