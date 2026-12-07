import { useEffect } from 'react';
import { HashRouter, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { unitsById } from './content';
import { DevPanel } from './features/dev/DevPanel';
import { Onboarding } from './features/onboarding/Onboarding';
import { PathScreen } from './features/path/PathScreen';
import { ProfileScreen } from './features/profile/ProfileScreen';
import { ProgressScreen } from './features/progress/ProgressScreen';
import { SessionPlayer } from './features/session/SessionPlayer';
import { SongbookScreen } from './features/songbook/SongbookScreen';
import { SongDetail } from './features/songbook/SongDetail';
import { SongPractice } from './features/songbook/SongPractice';
import { TodayScreen } from './features/today/TodayScreen';
import { UnitPlayer } from './features/unit/UnitPlayer';
import { useApp, useProfile } from './state/store';
import { Icon, type IconName } from './ui/Icon';

const TABS: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Heute', icon: 'today' },
  { to: '/pfad', label: 'Pfad', icon: 'path' },
  { to: '/songbuch', label: 'Songbuch', icon: 'book' },
  { to: '/fortschritt', label: 'Fortschritt', icon: 'chart' },
  { to: '/profil', label: 'Profil', icon: 'user' },
];

function TabLayout() {
  return (
    <>
      <Outlet />
      <nav className="tabbar" aria-label="Hauptnavigation">
        <ul>
          {TABS.map((t) => (
            <li key={t.to}>
              <NavLink to={t.to} end={t.to === '/'}>
                <span className="tab-icon">
                  <Icon name={t.icon} size={24} />
                </span>
                {t.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);
  return null;
}

function RequireProfile() {
  const profile = useProfile();
  if (!profile) return <Navigate to="/onboarding" replace />;
  return <Outlet />;
}

function UnitRoute() {
  const { unitId = '' } = useParams();
  const navigate = useNavigate();
  if (!unitsById.has(unitId)) return <Navigate to="/pfad" replace />;
  return <UnitPlayer key={unitId} unitId={unitId} onClose={() => navigate(-1)} onFinished={() => navigate('/pfad', { replace: true })} continueLabel="Zum Lernpfad" />;
}

function SongRoute() {
  const { songId = '' } = useParams();
  const navigate = useNavigate();
  const profile = useProfile();
  if (!profile) return null;
  return (
    <SongPractice
      songId={songId}
      instrument={profile.activeInstrument}
      eyebrow="Mitspielen"
      onClose={() => navigate(-1)}
      onDone={() => navigate(-1)}
      continueLabel="Zurück zum Song"
    />
  );
}

export default function App() {
  const ready = useApp((s) => s.ready);
  if (!ready) return null;
  return (
    <HashRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/onboarding" element={<Onboarding />} />
        <Route element={<RequireProfile />}>
          <Route element={<TabLayout />}>
            <Route index element={<TodayScreen />} />
            <Route path="pfad" element={<PathScreen />} />
            <Route path="songbuch" element={<SongbookScreen />} />
            <Route path="songbuch/:songId" element={<SongDetail />} />
            <Route path="fortschritt" element={<ProgressScreen />} />
            <Route path="profil" element={<ProfileScreen />} />
            <Route path="profil/dev" element={<DevPanel />} />
          </Route>
          <Route path="einheit/:unitId" element={<UnitRoute />} />
          <Route path="spielen/:songId" element={<SongRoute />} />
          <Route path="session" element={<SessionPlayer />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}
