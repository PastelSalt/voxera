import { lazy, Suspense } from 'react'
import { Box, CircularProgress, Stack, Typography } from '@mui/material'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import TopProgress from './components/TopProgress'
import { trackPageLoad } from './services/pageLoads'

// Each page is fetched when first needed, and the progress line is told while it is on its way.
const page = (load) => lazy(() => trackPageLoad(load()))
const CreatorLayout = page(() => import('./components/CreatorLayout'))
const LandingPage = page(() => import('./pages/LandingPage'))
const ParticipatePage = page(() => import('./pages/ParticipatePage'))
const DemoPage = page(() => import('./pages/DemoPage'))
const LoginPage = page(() => import('./pages/LoginPage'))
const RegisterPage = page(() => import('./pages/RegisterPage'))
const DashboardPage = page(() => import('./pages/DashboardPage'))
const NotFoundPage = page(() => import('./pages/NotFoundPage'))
const ForbiddenPage = page(() => import('./pages/ForbiddenPage'))
const MaintenancePage = page(() => import('./pages/MaintenancePage'))
import ErrorBoundary from './components/ErrorBoundary'
import OfflineBanner from './components/OfflineBanner'
import ToastProvider from './providers/ToastProvider'
import SessionExpiredModal from './components/SessionExpiredModal'
const PrivacyArchitecturePage = page(() => import('./pages/PrivacyArchitecturePage'))
const HelpPage = page(() => import('./pages/HelpPage'))
const PrivacyPolicyPage = page(() => import('./pages/PrivacyPolicyPage'))
const TermsPage = page(() => import('./pages/TermsPage'))
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import GuestOnlyRoute from './components/GuestOnlyRoute'
const VerifyEmailPage = page(() => import('./pages/VerifyEmailPage'))
const ForgotPasswordPage = page(() => import('./pages/ForgotPasswordPage'))
const ResetPasswordPage = page(() => import('./pages/ResetPasswordPage'))
const SecurityOnboardingPage = page(() => import('./pages/SecurityOnboardingPage'))
const AssessmentsPage = page(() => import('./pages/AssessmentsPage'))
const AssessmentControlPage = page(() => import('./pages/AssessmentControlPage'))
const AssessmentSharePage = page(() => import('./pages/AssessmentSharePage'))
const AssessmentParticipantsPage = page(() => import('./pages/AssessmentParticipantsPage'))
const NewAssessmentPage = page(() => import('./pages/NewAssessmentPage'))
const AssessmentBuilderPage = page(() => import('./pages/AssessmentBuilderPage'))
const AssessmentPreviewPage = page(() => import('./pages/AssessmentPreviewPage'))
const AssessmentIntroPage = page(() => import('./pages/AssessmentIntroPage'))
const AssessmentVerifyPage = page(() => import('./pages/AssessmentVerifyPage'))
const AssessmentTakePage = page(() => import('./pages/AssessmentTakePage'))
const AssessmentReviewPage = page(() => import('./pages/AssessmentReviewPage'))
const AssessmentDonePage = page(() => import('./pages/AssessmentDonePage'))
const TemplatesPage = page(() => import('./pages/TemplatesPage'))
const TemplateDetailPage = page(() => import('./pages/TemplateDetailPage'))
const TemplateEditorPage = page(() => import('./pages/TemplateEditorPage'))
const QuestionBankPage = page(() => import('./pages/QuestionBankPage'))
const AssessmentResultsPage = page(() => import('./pages/AssessmentResultsPage'))
const AssessmentComparePage = page(() => import('./pages/AssessmentComparePage'))
const ReportsExportsPage = page(() => import('./pages/ReportsExportsPage'))
const LiveSessionsPage = page(() => import('./pages/LiveSessionsPage'))
const LiveHostControlPage = page(() => import('./pages/LiveHostControlPage'))
const LivePresentPage = page(() => import('./pages/LivePresentPage'))
const EventsListPage = page(() => import('./pages/EventsListPage'))
const EventControlPage = page(() => import('./pages/EventControlPage'))
const PublicEventHubPage = page(() => import('./pages/PublicEventHubPage'))
const LiveParticipantPage = page(() => import('./pages/LiveParticipantPage'))
import RoleProtectedRoute from './components/RoleProtectedRoute'
const SettingsPage = page(() => import('./pages/SettingsPage'))
const OrganizationPage = page(() => import('./pages/OrganizationPage'))
const FrameworksPage = page(() => import('./pages/FrameworksPage'))
const AdminPage = page(() => import('./pages/AdminPage'))

function PageLoading() {
  return <Box role="status" minHeight="100vh" display="grid" sx={{ placeItems: 'center' }}><Stack alignItems="center" spacing={2}>
    <CircularProgress aria-hidden="true" /><Typography color="text.secondary">Loading page…</Typography>
  </Stack></Box>
}

export function App() {
  return (
    <ErrorBoundary><BrowserRouter><AuthProvider><ToastProvider><TopProgress /><OfflineBanner /><SessionExpiredModal />
      <Suspense fallback={<PageLoading />}><Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/privacy-architecture" element={<PrivacyArchitecturePage />} />
        <Route path="/help" element={<HelpPage />} />
        <Route path="/privacy" element={<PrivacyPolicyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/participate" element={<ParticipatePage />} />
        <Route path="/demo" element={<DemoPage />} />
        <Route path="/a/:slug" element={<AssessmentIntroPage />} />
        <Route path="/a/:slug/verify" element={<AssessmentVerifyPage />} />
        <Route path="/a/:slug/take" element={<AssessmentTakePage />} />
        <Route path="/a/:slug/review" element={<AssessmentReviewPage />} />
        <Route path="/a/:slug/done" element={<AssessmentDonePage />} />
        <Route path="/login" element={<GuestOnlyRoute><LoginPage /></GuestOnlyRoute>} />
        <Route path="/register" element={<GuestOnlyRoute><RegisterPage /></GuestOnlyRoute>} />
        <Route path="/verify-email" element={<ProtectedRoute><VerifyEmailPage /></ProtectedRoute>} />
        <Route path="/verify-email/:token" element={<VerifyEmailPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
        <Route element={<ProtectedRoute><CreatorLayout /></ProtectedRoute>}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/assessments" element={<AssessmentsPage />} />
          <Route path="/assessments/new" element={<NewAssessmentPage />} />
          <Route path="/assessments/:id/builder" element={<AssessmentBuilderPage />} />
          <Route path="/assessments/:id/preview" element={<AssessmentPreviewPage />} />
          <Route path="/assessments/:id" element={<AssessmentControlPage />} />
          <Route path="/assessments/:id/share" element={<AssessmentSharePage />} />
          <Route path="/assessments/:id/participants" element={<AssessmentParticipantsPage />} />
          <Route path="/templates" element={<TemplatesPage />} />
          <Route path="/templates/:id" element={<TemplateDetailPage />} />
          <Route path="/templates/:id/edit" element={<TemplateEditorPage />} />
          <Route path="/question-bank" element={<QuestionBankPage />} />
          <Route path="/assessments/:id/results" element={<AssessmentResultsPage />} />
          <Route path="/assessments/:id/compare" element={<AssessmentComparePage />} />
          <Route path="/assessments/:id/exports" element={<ReportsExportsPage />} />
          <Route path="/reports" element={<ReportsExportsPage />} />
          <Route path="/live" element={<LiveSessionsPage />} />
          <Route path="/live/:sessionId" element={<LiveHostControlPage />} />
          <Route path="/events" element={<EventsListPage />} />
          <Route path="/events/:eventId" element={<EventControlPage />} />
          <Route path="/settings/profile" element={<SettingsPage section="profile" />} />
          <Route path="/settings/keys" element={<SettingsPage section="keys" />} />
          <Route path="/settings/sessions" element={<SettingsPage section="sessions" />} />
          <Route path="/organization" element={<OrganizationPage />} />
          <Route path="/frameworks" element={<FrameworksPage />} />
          <Route path="/admin/overview" element={<RoleProtectedRoute><AdminPage section="overview" /></RoleProtectedRoute>} />
          <Route path="/admin/users" element={<RoleProtectedRoute><AdminPage section="users" /></RoleProtectedRoute>} />
          <Route path="/admin/abuse" element={<RoleProtectedRoute><AdminPage section="abuse" /></RoleProtectedRoute>} />
          <Route path="/admin/catalog" element={<RoleProtectedRoute><AdminPage section="catalog" /></RoleProtectedRoute>} />
          <Route path="/admin/audit-logs" element={<RoleProtectedRoute><AdminPage section="audit-logs" /></RoleProtectedRoute>} />
        </Route>
        <Route path="/onboarding/security" element={<ProtectedRoute><SecurityOnboardingPage /></ProtectedRoute>} />
        <Route path="/live/join" element={<LiveParticipantPage />} />
        <Route path="/live/:sessionId/present" element={<ProtectedRoute><LivePresentPage /></ProtectedRoute>} />
        <Route path="/e/:eventSlug" element={<PublicEventHubPage />} />
        <Route path="/l/:code" element={<LiveParticipantPage />} />
        <Route path="/forbidden" element={<ForbiddenPage />} />
        <Route path="/maintenance" element={<MaintenancePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes></Suspense>
    </ToastProvider></AuthProvider></BrowserRouter></ErrorBoundary>
  )
}

export default App
