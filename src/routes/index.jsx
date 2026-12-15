
import { Navigate, Route, Routes } from 'react-router-dom'
import { ROUTES } from './routeConfig'
import { ProtectedRoute, PublicOnlyRoute } from './ProtectedRoute'
import StudentLayout from '../layouts/StudentLayout'
import LoginPage from '../pages/auth/LoginPage'
import RegisterPage from '../pages/auth/RegisterPage'
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage'
import ResetPasswordPage from '../pages/auth/ResetPasswordPage'
import DashboardPage from '../pages/student/DashboardPage'
import ProfilePage from '../pages/student/ProfilePage'
import NotificationsPage from '../pages/student/NotificationsPage'
import UploadDocumentsPage from '../pages/student/UploadDocumentsPage'
import ShopFilesPage from '../pages/student/ShopFilesPage'
import ConfigurePrintPage from '../pages/student/ConfigurePrintPage'
import CartPage from '../pages/student/CartPage'
import CheckoutPage from '../pages/student/CheckoutPage'
import OrderConfirmationPage from '../pages/student/OrderConfirmationPage'
import OrdersPage from '../pages/student/OrdersPage'
import NotFoundPage from '../pages/NotFoundPage'
import AdminRoute from './AdminRoute'
import AdminLayout from '../layouts/AdminLayout'
import AdminLoginPage from '../pages/admin/AdminLoginPage'
import AdminDashboardPage from '../pages/admin/AdminDashboardPage'
import AdminQueuePage from '../pages/admin/AdminQueuePage'
import AdminCompletedPage from '../pages/admin/AdminCompletedPage'
import AdminFilesPage from '../pages/admin/AdminFilesPage'
import AdminPricingPage from '../pages/admin/AdminPricingPage'

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to={ROUTES.dashboard} replace />} />

      {/* Password recovery routes */}
      <Route
        path="/forgot-password"
        element={<ForgotPasswordPage />}
      />
      <Route
        path="/reset-password"
        element={<ResetPasswordPage />}
      />

      <Route element={<PublicOnlyRoute />}>
        <Route path={ROUTES.login} element={<LoginPage />} />
        <Route path={ROUTES.register} element={<RegisterPage />} />
      </Route>

      <Route path={ROUTES.adminLogin} element={<AdminLoginPage />} />

      <Route element={<ProtectedRoute role="student" />}>
        <Route element={<StudentLayout />}>
          <Route path={ROUTES.dashboard} element={<DashboardPage />} />
          <Route path={ROUTES.profile} element={<ProfilePage />} />
          <Route path={ROUTES.notifications} element={<NotificationsPage />} />

          <Route path={ROUTES.upload} element={<UploadDocumentsPage />} />
          <Route path={ROUTES.shopFiles} element={<ShopFilesPage />} />
          <Route path={ROUTES.configurePrint} element={<ConfigurePrintPage />} />

          <Route path={ROUTES.cart} element={<CartPage />} />
          <Route path={ROUTES.checkout} element={<CheckoutPage />} />
          <Route
            path={ROUTES.payments}
            element={<Navigate to={ROUTES.checkout} replace />}
          />
          <Route
            path={ROUTES.orderConfirmation}
            element={<OrderConfirmationPage />}
          />
          <Route path={ROUTES.queue} element={<OrdersPage />} />
        </Route>
      </Route>

      <Route element={<AdminRoute />}>
        <Route element={<AdminLayout />}>
          <Route path={ROUTES.adminDashboard} element={<AdminDashboardPage />} />
          <Route path={ROUTES.adminQueue} element={<AdminQueuePage />} />
          <Route path={ROUTES.adminCompleted} element={<AdminCompletedPage />} />
          <Route path={ROUTES.adminFiles} element={<AdminFilesPage />} />
          <Route path={ROUTES.adminPricing} element={<AdminPricingPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
