
import EnergyAnalytics from '@/pages/EnergyAnalytics';
import EnergyPlan from '@/pages/EnergyPlan';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  CalendarCheck,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Menu,
  ReceiptText,
  RadioTower,
  UserRound,
  X,
  Zap,
} from 'lucide-react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import AnimatedBackground from '@/components/AnimatedBackground';
import SmokeyBackground from '@/components/SmokeyBackground';
import LandingPage from '@/pages/LandingPage';
import BillAnalyser from '@/pages/BillAnalyser';
import Recommendation from '@/pages/Recommendation';
import Dashboard from '@/pages/Dashboard';
import type { AppSection, OcrResult, ApplianceUsage, AiRecommendation } from '@/types';

type AnalysisResult = {
  ocr: OcrResult;
  selectedAppliances: string[];
  applianceUsage: ApplianceUsage[];
  recommendations: AiRecommendation[];
  billId: string;
};

function AppContent() {
  const { user, loading, signOut } = useAuth();
  const [section, setSection] = useState<AppSection>('landing');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <span className="w-8 h-8 border-2 border-pw-blue-500/30 border-t-pw-blue-500 rounded-full animate-spin-ring" />
      </div>
    );
  }

  const effectiveSection: AppSection =
    user && section === 'landing' ? 'analyser' : section;

  const slideVariants = {
    enter: (dir: number) => ({
      x: dir > 0 ? '100%' : '-100%',
      opacity: 0,
    }),
    center: { x: 0, opacity: 1 },
    exit: (dir: number) => ({
      x: dir > 0 ? '-100%' : '100%',
      opacity: 0,
    }),
  };

  const dir = effectiveSection === 'landing' ? -1 : 1;
  const showWorkspace = Boolean(user) && effectiveSection !== 'landing';

  const goTo = (next: AppSection) => {
    setSection(next);
    setMobileNavOpen(false);
    setAccountOpen(false);
  };

  const navItems = [
    {
      label: 'View Dashboard',
      icon: LayoutDashboard,
      section: 'dashboard' as AppSection,
      description: 'Usage overview and charts',
    },
    {
      label: 'Track Devices',
      icon: RadioTower,
      section: 'dashboard' as AppSection,
      description: 'Meter and usage overview',
    },
    {
      label: 'Bill Analysis',
      icon: ReceiptText,
      section: 'analyser' as AppSection,
      description: 'Upload and analyse a bill',
    },
    {
      label: 'Energy Analytics',
      icon: BarChart3,
      section: 'energy-analytics' as AppSection,
      description: 'Consumption charts and insights',
    },
    {
      label: 'AI Recommendations',
      icon: Lightbulb,
      section: 'recommendation' as AppSection,
      description: 'Energy-saving suggestions',
    },
    {
      label: 'Consumption History',
      icon: Activity,
      section: 'dashboard' as AppSection,
      description: 'Historical bill trends',
    },
    {
      label: 'My Energy Plan',
      icon: CalendarCheck,
      section: 'energy-plan' as AppSection,
      description: 'Your weekly energy-saving plan',
    },
  ];

  return (
    <>
      {!user || effectiveSection === 'landing' ? (
        <SmokeyBackground color="#0066ff" backdropBlurAmount="sm" />
      ) : (
        <AnimatedBackground />
      )}

      {showWorkspace ? (
        <div className="ww-workspace">
          {mobileNavOpen && (
            <button
              aria-label="Close navigation overlay"
              className="ww-nav-overlay"
              onClick={() => setMobileNavOpen(false)}
            />
          )}

          <aside
            className={`ww-sidebar ${
              mobileNavOpen ? 'ww-sidebar-open' : ''
            }`}
          >
            <div className="ww-brand">
              <div className="ww-brand-icon">
                <Zap size={25} />
              </div>

              <div>
                <div className="ww-brand-name">WattWise</div>
                <div className="ww-brand-caption">
                  ENERGY MONITORING
                </div>
              </div>

              <button
                className="ww-mobile-close"
                aria-label="Close menu"
                onClick={() => setMobileNavOpen(false)}
              >
                <X size={19} />
              </button>
            </div>

            <div className="ww-nav-label">WORKSPACE</div>

            <nav className="ww-nav" aria-label="Main navigation">
              {navItems.map((item) => {
                const Icon = item.icon;

                const active =
                  item.label === 'AI Recommendations'
                    ? effectiveSection === 'recommendation'
                    : item.label === 'Bill Analysis'
                    ? effectiveSection === 'analyser'
                    : item.label === 'My Energy Plan'
                    ? effectiveSection === 'energy-plan'
                    : effectiveSection === item.section &&
                      (
                        item.label === 'View Dashboard' ||
                        item.label === 'Energy Analytics'
                      );

                return (
                  <button
                    key={item.label}
                    title={item.description}
                    className={`ww-nav-item ${
                      active ? 'ww-nav-item-active' : ''
                    }`}
                    onClick={() => goTo(item.section)}
                  >
                    <Icon size={19} strokeWidth={1.9} />
                    <span>{item.label}</span>
                    {active && (
                      <span className="ww-nav-active-dot" />
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="ww-sidebar-spacer" />
            <div className="ww-sidebar-divider" />

            <button
              className={`ww-nav-item ${
                accountOpen ? 'ww-nav-item-active' : ''
              }`}
              onClick={() => {
                setAccountOpen((v) => !v);
                setMobileNavOpen(false);
              }}
            >
              <UserRound size={19} />
              <span>Account</span>
            </button>

            {accountOpen && (
              <div className="ww-account-panel">
                <div className="ww-account-label">
                  SIGNED IN AS
                </div>

                <div className="ww-account-email">
                  {user?.email ?? 'WattWise user'}
                </div>

                <button
                  className="ww-signout"
                  onClick={async () => {
                    await signOut();
                    setSection('landing');
                    setResult(null);
                    setAccountOpen(false);
                  }}
                >
                  <LogOut size={16} /> Sign out
                </button>
              </div>
            )}

            <div className="ww-sidebar-footer">
              <span className="ww-status-dot" />
              Secure energy workspace
            </div>
          </aside>

          <main className="ww-main">
            <div className="ww-mobile-topbar">
              <button
                aria-label="Open navigation"
                className="ww-mobile-menu"
                onClick={() => setMobileNavOpen(true)}
              >
                <Menu size={22} />
              </button>

              <div className="ww-mobile-brand">
                <Zap size={18} /> WattWise
              </div>

              <button
                aria-label="Account"
                className="ww-mobile-menu"
                onClick={() => setAccountOpen((v) => !v)}
              >
                <UserRound size={20} />
              </button>
            </div>

            <AnimatePresence mode="wait" custom={dir}>
              {effectiveSection === 'analyser' ? (
                <motion.div
                  key="analyser"
                  custom={dir}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{
                    duration: 0.35,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <BillAnalyser
                    onComplete={(data) => {
                      setResult(data);
                      setSection('recommendation');
                    }}
                  />
                </motion.div>
              ) : effectiveSection === 'recommendation' ? (
                <motion.div
                  key="recommendation"
                  custom={dir}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{
                    duration: 0.35,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  {result ? (
                    <Recommendation
                      ocr={result.ocr}
                      applianceUsage={result.applianceUsage}
                      recommendations={result.recommendations}
                      onViewDashboard={() => setSection('dashboard')}
                    />
                  ) : (
                    <BillAnalyser
                      onComplete={(data) => {
                        setResult(data);
                        setSection('recommendation');
                      }}
                    />
                  )}
                </motion.div>
              ) : effectiveSection === 'energy-plan' ? (
                <motion.div
                  key="energy-plan"
                  custom={dir}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{
                    duration: 0.35,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <EnergyPlan />
                </motion.div>
              ) : effectiveSection === 'energy-analytics' ? (
                <motion.div
                  key="energy-analytics"
                  custom={dir}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{
                    duration: 0.35,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <EnergyAnalytics
                    ocr={result?.ocr ?? null}
                    applianceUsage={result?.applianceUsage ?? []}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="dashboard"
                  custom={dir}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{
                    duration: 0.35,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  {result ? (
                    <Dashboard
                      currentOcr={result.ocr}
                      currentUsage={result.applianceUsage}
                      currentRecommendations={result.recommendations}
                      onBack={() => setSection('analyser')}
                    />
                  ) : (
                    <BillAnalyser
                      onComplete={(data) => {
                        setResult(data);
                        setSection('recommendation');
                      }}
                    />
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </main>
        </div>
      ) : (
        <AnimatePresence mode="wait" custom={dir}>
          <motion.div
            key="landing"
            custom={dir}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              duration: 0.5,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <LandingPage />
          </motion.div>
        </AnimatePresence>
      )}
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
