import { BrowserRouter, Route, Routes } from 'react-router-dom'
import LandingPage from './pages/LandingPage'
import ParticipatePage from './pages/ParticipatePage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import DashboardPage from './pages/DashboardPage'
import NotFoundPage from './pages/NotFoundPage'
import ForbiddenPage from './pages/ForbiddenPage'
import MaintenancePage from './pages/MaintenancePage'
import ErrorBoundary from './components/ErrorBoundary'
import OfflineBanner from './components/OfflineBanner'
import ToastProvider from './providers/ToastProvider'
import SessionExpiredModal from './components/SessionExpiredModal'
import PrivacyArchitecturePage from './pages/PrivacyArchitecturePage'
import HelpPage from './pages/HelpPage'
import PrivacyPolicyPage from './pages/PrivacyPolicyPage'
import TermsPage from './pages/TermsPage'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import GuestOnlyRoute from './components/GuestOnlyRoute'
import VerifyEmailPage from './pages/VerifyEmailPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import SecurityOnboardingPage from './pages/SecurityOnboardingPage'
import AssessmentsPage from './pages/AssessmentsPage'
import AssessmentControlPage from './pages/AssessmentControlPage'
import AssessmentSharePage from './pages/AssessmentSharePage'
import AssessmentParticipantsPage from './pages/AssessmentParticipantsPage'
import NewAssessmentPage from './pages/NewAssessmentPage'
import AssessmentBuilderPage from './pages/AssessmentBuilderPage'
import AssessmentPreviewPage from './pages/AssessmentPreviewPage'
import AssessmentIntroPage from './pages/AssessmentIntroPage'
import AssessmentVerifyPage from './pages/AssessmentVerifyPage'
import AssessmentTakePage from './pages/AssessmentTakePage'
import AssessmentReviewPage from './pages/AssessmentReviewPage'
import AssessmentDonePage from './pages/AssessmentDonePage'
import TemplatesPage from './pages/TemplatesPage'
import TemplateDetailPage from './pages/TemplateDetailPage'
import TemplateEditorPage from './pages/TemplateEditorPage'
import QuestionBankPage from './pages/QuestionBankPage'
import AssessmentResultsPage from './pages/AssessmentResultsPage'
import AssessmentComparePage from './pages/AssessmentComparePage'
import ReportsExportsPage from './pages/ReportsExportsPage'
import LiveSessionsPage from './pages/LiveSessionsPage'
import LiveHostControlPage from './pages/LiveHostControlPage'
import LivePresentPage from './pages/LivePresentPage'
import EventsListPage from './pages/EventsListPage'
import EventControlPage from './pages/EventControlPage'
import PublicEventHubPage from './pages/PublicEventHubPage'
import LiveParticipantPage from './pages/LiveParticipantPage'
import RoleProtectedRoute from './components/RoleProtectedRoute'
import SettingsPage from './pages/SettingsPage'
import OrganizationPage from './pages/OrganizationPage'
import FrameworksPage from './pages/FrameworksPage'
import AdminPage from './pages/AdminPage'

export function App() {
  return (
    <ErrorBoundary><BrowserRouter><AuthProvider><ToastProvider><OfflineBanner /><SessionExpiredModal />
      <Routes>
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
      </Routes>
    </ToastProvider></AuthProvider></BrowserRouter></ErrorBoundary>
  )
}

export default App
