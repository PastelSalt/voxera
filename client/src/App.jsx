import { lazy, Suspense } from 'react'
import { Box, CircularProgress, Stack, Typography } from '@mui/material'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
const LandingPage = lazy(() => import('./pages/LandingPage'))
const ParticipatePage = lazy(() => import('./pages/ParticipatePage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const RegisterPage = lazy(() => import('./pages/RegisterPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))
const ForbiddenPage = lazy(() => import('./pages/ForbiddenPage'))
const MaintenancePage = lazy(() => import('./pages/MaintenancePage'))
import ErrorBoundary from './components/ErrorBoundary'
import OfflineBanner from './components/OfflineBanner'
import ToastProvider from './providers/ToastProvider'
import SessionExpiredModal from './components/SessionExpiredModal'
const PrivacyArchitecturePage = lazy(() => import('./pages/PrivacyArchitecturePage'))
const HelpPage = lazy(() => import('./pages/HelpPage'))
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage'))
const TermsPage = lazy(() => import('./pages/TermsPage'))
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import GuestOnlyRoute from './components/GuestOnlyRoute'
const VerifyEmailPage = lazy(() => import('./pages/VerifyEmailPage'))
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'))
const SecurityOnboardingPage = lazy(() => import('./pages/SecurityOnboardingPage'))
const AssessmentsPage = lazy(() => import('./pages/AssessmentsPage'))
const AssessmentControlPage = lazy(() => import('./pages/AssessmentControlPage'))
const AssessmentSharePage = lazy(() => import('./pages/AssessmentSharePage'))
const AssessmentParticipantsPage = lazy(() => import('./pages/AssessmentParticipantsPage'))
const NewAssessmentPage = lazy(() => import('./pages/NewAssessmentPage'))
const AssessmentBuilderPage = lazy(() => import('./pages/AssessmentBuilderPage'))
const AssessmentPreviewPage = lazy(() => import('./pages/AssessmentPreviewPage'))
const AssessmentIntroPage = lazy(() => import('./pages/AssessmentIntroPage'))
const AssessmentVerifyPage = lazy(() => import('./pages/AssessmentVerifyPage'))
const AssessmentTakePage = lazy(() => import('./pages/AssessmentTakePage'))
const AssessmentReviewPage = lazy(() => import('./pages/AssessmentReviewPage'))
const AssessmentDonePage = lazy(() => import('./pages/AssessmentDonePage'))
const TemplatesPage = lazy(() => import('./pages/TemplatesPage'))
const TemplateDetailPage = lazy(() => import('./pages/TemplateDetailPage'))
const TemplateEditorPage = lazy(() => import('./pages/TemplateEditorPage'))
const QuestionBankPage = lazy(() => import('./pages/QuestionBankPage'))
const AssessmentResultsPage = lazy(() => import('./pages/AssessmentResultsPage'))
const AssessmentComparePage = lazy(() => import('./pages/AssessmentComparePage'))
const ReportsExportsPage = lazy(() => import('./pages/ReportsExportsPage'))
const LiveSessionsPage = lazy(() => import('./pages/LiveSessionsPage'))
const LiveHostControlPage = lazy(() => import('./pages/LiveHostControlPage'))
const LivePresentPage = lazy(() => import('./pages/LivePresentPage'))
const EventsListPage = lazy(() => import('./pages/EventsListPage'))
const EventControlPage = lazy(() => import('./pages/EventControlPage'))
const PublicEventHubPage = lazy(() => import('./pages/PublicEventHubPage'))
const LiveParticipantPage = lazy(() => import('./pages/LiveParticipantPage'))
import RoleProtectedRoute from './components/RoleProtectedRoute'
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const OrganizationPage = lazy(() => import('./pages/OrganizationPage'))
const FrameworksPage = lazy(() => import('./pages/FrameworksPage'))
const AdminPage = lazy(() => import('./pages/AdminPage'))

function PageLoading() {
  return <Box role="status" minHeight="100vh" display="grid" sx={{ placeItems: 'center' }}><Stack alignItems="center" spacing={2}>
    <CircularProgress aria-hidden="true" /><Typography color="text.secondary">Loading page…</Typography>
  </Stack></Box>
}

export function App() {
  return (
    <ErrorBoundary><BrowserRouter><AuthProvider><ToastProvider><OfflineBanner /><SessionExpiredModal />
      <Suspense fallback={<PageLoading />}><Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/privacy-architecture" element={<PrivacyArchitecturePage />} />
        <Route path="/help" element={<HelpPage />} />
        <Route path="/privacy" element={<PrivacyPolicyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/participate" element={<ParticipatePage />} />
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
        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/assessments" element={<ProtectedRoute><AssessmentsPage /></ProtectedRoute>} />
        <Route path="/assessments/new" element={<ProtectedRoute><NewAssessmentPage /></ProtectedRoute>} />
        <Route path="/assessments/:id/builder" element={<ProtectedRoute><AssessmentBuilderPage /></ProtectedRoute>} />
        <Route path="/assessments/:id/preview" element={<ProtectedRoute><AssessmentPreviewPage /></ProtectedRoute>} />
        <Route path="/assessments/:id" element={<ProtectedRoute><AssessmentControlPage /></ProtectedRoute>} />
        <Route path="/assessments/:id/share" element={<ProtectedRoute><AssessmentSharePage /></ProtectedRoute>} />
        <Route path="/assessments/:id/participants" element={<ProtectedRoute><AssessmentParticipantsPage /></ProtectedRoute>} />
        <Route path="/onboarding/security" element={<ProtectedRoute><SecurityOnboardingPage /></ProtectedRoute>} />
        <Route path="/templates" element={<ProtectedRoute><TemplatesPage /></ProtectedRoute>} />
        <Route path="/templates/:id" element={<ProtectedRoute><TemplateDetailPage /></ProtectedRoute>} />
        <Route path="/templates/:id/edit" element={<ProtectedRoute><TemplateEditorPage /></ProtectedRoute>} />
        <Route path="/question-bank" element={<ProtectedRoute><QuestionBankPage /></ProtectedRoute>} />
        <Route path="/assessments/:id/results" element={<ProtectedRoute><AssessmentResultsPage /></ProtectedRoute>} />
        <Route path="/assessments/:id/compare" element={<ProtectedRoute><AssessmentComparePage /></ProtectedRoute>} />
        <Route path="/assessments/:id/exports" element={<ProtectedRoute><ReportsExportsPage /></ProtectedRoute>} />
        <Route path="/reports" element={<ProtectedRoute><ReportsExportsPage /></ProtectedRoute>} />
        <Route path="/live" element={<ProtectedRoute><LiveSessionsPage /></ProtectedRoute>} />
        <Route path="/live/join" element={<LiveParticipantPage />} />
        <Route path="/live/:sessionId/present" element={<ProtectedRoute><LivePresentPage /></ProtectedRoute>} />
        <Route path="/live/:sessionId" element={<ProtectedRoute><LiveHostControlPage /></ProtectedRoute>} />
        <Route path="/events" element={<ProtectedRoute><EventsListPage /></ProtectedRoute>} />
        <Route path="/events/:eventId" element={<ProtectedRoute><EventControlPage /></ProtectedRoute>} />
        <Route path="/e/:eventSlug" element={<PublicEventHubPage />} />
        <Route path="/l/:code" element={<LiveParticipantPage />} />
        <Route path="/settings/profile" element={<ProtectedRoute><SettingsPage section="profile" /></ProtectedRoute>} />
        <Route path="/settings/keys" element={<ProtectedRoute><SettingsPage section="keys" /></ProtectedRoute>} />
        <Route path="/settings/sessions" element={<ProtectedRoute><SettingsPage section="sessions" /></ProtectedRoute>} />
        <Route path="/organization" element={<ProtectedRoute><OrganizationPage /></ProtectedRoute>} />
        <Route path="/frameworks" element={<ProtectedRoute><FrameworksPage /></ProtectedRoute>} />
        <Route path="/admin/overview" element={<RoleProtectedRoute><AdminPage section="overview" /></RoleProtectedRoute>} />
        <Route path="/admin/users" element={<RoleProtectedRoute><AdminPage section="users" /></RoleProtectedRoute>} />
        <Route path="/admin/abuse" element={<RoleProtectedRoute><AdminPage section="abuse" /></RoleProtectedRoute>} />
        <Route path="/admin/catalog" element={<RoleProtectedRoute><AdminPage section="catalog" /></RoleProtectedRoute>} />
        <Route path="/admin/audit-logs" element={<RoleProtectedRoute><AdminPage section="audit-logs" /></RoleProtectedRoute>} />
        <Route path="/forbidden" element={<ForbiddenPage />} />
        <Route path="/maintenance" element={<MaintenancePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes></Suspense>
    </ToastProvider></AuthProvider></BrowserRouter></ErrorBoundary>
  )
}

export default App
