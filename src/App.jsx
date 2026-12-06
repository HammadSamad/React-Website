import { lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import SiteLayout from './components/site/SiteLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import PublicOnlyRoute from './components/PublicOnlyRoute.jsx';
import DashboardLayout from './components/dash/DashboardLayout.jsx';
import Toast from './components/common/Toast.jsx';

/* ------------------------------ Public site ------------------------------ */
/* Each page is code-split so the first paint only ships the shell (layout,
   auth/data contexts) plus the landing route, instead of every route at once.
   Suspense boundaries live inside the layouts (see SiteLayout/DashboardLayout)
   so the navbar/footer/sidebar stay mounted while a page chunk downloads. */
const Home = lazy(() => import('./pages/site/Home.jsx'));
const Rooms = lazy(() => import('./pages/site/Rooms.jsx'));
const RoomDetail = lazy(() => import('./pages/site/RoomDetail.jsx'));
const Experiences = lazy(() => import('./pages/site/Experiences.jsx'));
const Gallery = lazy(() => import('./pages/site/Gallery.jsx'));
const About = lazy(() => import('./pages/site/About.jsx'));
const Contact = lazy(() => import('./pages/site/Contact.jsx'));
const Reviews = lazy(() => import('./pages/site/Reviews.jsx'));
const Booking = lazy(() => import('./pages/site/Booking.jsx'));
const Login = lazy(() => import('./pages/site/Login.jsx'));
const Signup = lazy(() => import('./pages/site/Signup.jsx'));
const Account = lazy(() => import('./pages/site/Account.jsx'));
const NotFound = lazy(() => import('./pages/site/NotFound.jsx'));
const Profile = lazy(() => import('./pages/site/Profile.jsx'));
const UserNotifications = lazy(() => import('./pages/site/UserNotifications.jsx'));
const SiteBilling = lazy(() => import('./pages/site/Billing.jsx'));
const VerifyEmail = lazy(() => import('./pages/site/VerifyEmail.jsx'));
const PrivacyPolicy = lazy(() => import('./pages/site/PrivacyPolicy.jsx'));
const TermsOfService = lazy(() => import('./pages/site/TermsOfService.jsx'));
const Accessibility = lazy(() => import('./pages/site/Accessibility.jsx'));

/* ------------------------------ Dashboard -------------------------------- */
const Overview = lazy(() => import('./pages/dash/Overview.jsx'));
const Reservations = lazy(() => import('./pages/dash/Reservations.jsx'));
const CheckInOut = lazy(() => import('./pages/dash/CheckInOut.jsx'));
const DashRooms = lazy(() => import('./pages/dash/DashRooms.jsx'));
const Guests = lazy(() => import('./pages/dash/Guests.jsx'));
const Housekeeping = lazy(() => import('./pages/dash/Housekeeping.jsx'));
const Services = lazy(() => import('./pages/dash/Services.jsx'));
const Billing = lazy(() => import('./pages/dash/Billing.jsx'));
const Payments = lazy(() => import('./pages/dash/Payments.jsx'));
const FeedbackPage = lazy(() => import('./pages/dash/Feedback.jsx'));
const ContactPage = lazy(() => import('./pages/dash/Contact.jsx'));
const Reports = lazy(() => import('./pages/dash/Reports.jsx'));
const Staff = lazy(() => import('./pages/dash/Staff.jsx'));
const Settings = lazy(() => import('./pages/dash/Settings.jsx'));
const Notifications = lazy(() => import('./pages/dash/Notifications.jsx'));
const Unauthorized = lazy(() => import('./pages/dash/Unauthorized.jsx'));

const FRONT_DESK = ['admin', 'manager', 'receptionist'];
const STAFF = ['admin', 'manager', 'receptionist', 'housekeeping', 'maintenance'];

export default function App() {
  return (
    <>
      <Routes>
        {/* Public website */}
        <Route element={<SiteLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/rooms" element={<Rooms />} />
          <Route path="/rooms/:id" element={<RoomDetail />} />
          <Route path="/experiences" element={<Experiences />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/reviews" element={<Reviews />} />
          <Route path="/booking" element={<ProtectedRoute roles={['guest']}><Booking /></ProtectedRoute>} />
          <Route path="/login" element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
          <Route path="/signup" element={<PublicOnlyRoute><Signup /></PublicOnlyRoute>} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<TermsOfService />} />
          <Route path="/accessibility" element={<Accessibility />} />
          <Route path="/account" element={<ProtectedRoute roles={['guest']}><Account /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute roles={['guest']}><Profile /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute roles={['guest']}><UserNotifications /></ProtectedRoute>} />
          <Route path="/billing" element={<ProtectedRoute roles={['guest']}><SiteBilling /></ProtectedRoute>} />
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Management console */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute roles={STAFF} redirectTo="/account">
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Overview />} />
          <Route path="reservations" element={<ProtectedRoute module="reservations" roles={FRONT_DESK}><Reservations /></ProtectedRoute>} />
          <Route path="checkinout" element={<ProtectedRoute module="checkinout" roles={FRONT_DESK}><CheckInOut /></ProtectedRoute>} />
          <Route path="rooms" element={<ProtectedRoute module="rooms" roles={STAFF}><DashRooms /></ProtectedRoute>} />
          <Route path="guests" element={<ProtectedRoute module="guests" roles={FRONT_DESK}><Guests /></ProtectedRoute>} />
          <Route path="housekeeping" element={<ProtectedRoute module="housekeeping" roles={['admin', 'manager', 'receptionist', 'housekeeping', 'maintenance']}><Housekeeping /></ProtectedRoute>} />
          <Route path="services" element={<ProtectedRoute module="services" roles={['admin', 'manager', 'receptionist', 'housekeeping']}><Services /></ProtectedRoute>} />
          <Route path="billing" element={<ProtectedRoute module="billing" roles={FRONT_DESK}><Billing /></ProtectedRoute>} />
          <Route path="payments" element={<ProtectedRoute module="payments" roles={FRONT_DESK}><Payments /></ProtectedRoute>} />
          <Route path="feedback" element={<ProtectedRoute module="feedback" roles={['admin', 'manager']}><FeedbackPage /></ProtectedRoute>} />
          <Route path="contact" element={<ProtectedRoute module="contact" roles={['admin', 'manager']}><ContactPage /></ProtectedRoute>} />
          <Route path="reports" element={<ProtectedRoute module="reports" roles={['admin', 'manager']}><Reports /></ProtectedRoute>} />
          <Route path="staff" element={<ProtectedRoute module="staff" roles={['admin', 'manager']}><Staff /></ProtectedRoute>} />
          <Route path="notifications" element={<ProtectedRoute module="notifications" roles={STAFF}><Notifications /></ProtectedRoute>} />
          <Route path="unauthorized" element={<ProtectedRoute roles={STAFF}><Unauthorized /></ProtectedRoute>} />
          <Route path="settings" element={<ProtectedRoute module="settings" roles={['admin']}><Settings /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
      <Toast />
    </>
  );
}
