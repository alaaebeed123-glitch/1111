import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { subscribeReportStore } from '../components/reports/reportStore';
import {
  buildDefaultStudentProfile,
  mergeStudentsFromCloud,
  subscribeStudentProfiles,
  type StudentProfileRecord,
} from '../components/students/studentStore';
import { subscribeWeeklySchedule } from '../components/schedule/scheduleStore';
import { auth, googleProvider, testConnection } from './config';
import {
  ensureUserProfileDoc,
  pullAllFromCloud,
  pushLocalChangesToCloud,
  resetCloudSyncCache,
} from './cloudSync';
import {
  normalizeEmail,
  resolveUserAcademyIdentity,
  subscribeAcademyReports,
  subscribeAcademySchedules,
  subscribeAcademyStudents,
  type AcademyReportRecord,
  type AcademyRole,
  type AcademyScheduleRecord,
  type AcademyStudentRecord,
  type ResolvedAcademyIdentity,
} from './academyStore';

export type CloudSyncState = 'idle' | 'syncing' | 'synced' | 'error';

interface FirebaseAuthContextValue {
  authReady: boolean;
  user: User | null;
  role: AcademyRole;
  roleLoading: boolean;
  identity: ResolvedAcademyIdentity | null;
  academyStudents: AcademyStudentRecord[];
  academyReports: AcademyReportRecord[];
  academySchedules: AcademyScheduleRecord[];
  syncState: CloudSyncState;
  lastSyncedAt: number | null;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  syncNow: () => Promise<void>;
  refreshIdentity: () => Promise<void>;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue>({
  authReady: false,
  user: null,
  role: 'unassigned',
  roleLoading: false,
  identity: null,
  academyStudents: [],
  academyReports: [],
  academySchedules: [],
  syncState: 'idle',
  lastSyncedAt: null,
  authError: null,
  clearAuthError: () => {},
  signInWithGoogle: async () => {},
  signOutUser: async () => {},
  syncNow: async () => {},
  refreshIdentity: async () => {},
});

function academyStudentToLocalProfile(s: AcademyStudentRecord): StudentProfileRecord {
  const base = buildDefaultStudentProfile(s.name, {
    level: s.level,
    goal: s.goal,
    notes: s.notes,
    tajweed: s.tajweed,
    reading: s.reading,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
  });
  return {
    ...base,
    id: s.id,
    book: s.book ?? base.book,
  };
}

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [roleLoading, setRoleLoading] = useState(false);
  const [identity, setIdentity] = useState<ResolvedAcademyIdentity | null>(null);
  const [academyStudents, setAcademyStudents] = useState<AcademyStudentRecord[]>([]);
  const [academyReports, setAcademyReports] = useState<AcademyReportRecord[]>([]);
  const [academySchedules, setAcademySchedules] = useState<AcademyScheduleRecord[]>([]);
  const [syncState, setSyncState] = useState<CloudSyncState>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const pushTimerRef = useRef<number | null>(null);
  const activeSyncRef = useRef(false);

  const role: AcademyRole = identity?.role ?? 'unassigned';

  const loadIdentity = useCallback(async (currentUser: User) => {
    setRoleLoading(true);
    try {
      const resolved = await resolveUserAcademyIdentity(currentUser);
      setIdentity(resolved);
    } catch (err) {
      console.error('[FirebaseProvider] Role resolution failed:', err);
      setIdentity({ role: 'unassigned', teacherProfile: null, studentProfile: null });
    } finally {
      setRoleLoading(false);
    }
  }, []);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        resetCloudSyncCache();
        setIdentity(null);
        setRoleLoading(false);
        setAcademyStudents([]);
        setAcademyReports([]);
        setAcademySchedules([]);
        setSyncState('idle');
        setLastSyncedAt(null);
      } else {
        void loadIdentity(nextUser);
      }
    });
    return unsub;
  }, [loadIdentity]);

  const runFullSync = useCallback(async (currentUser: User) => {
    if (activeSyncRef.current) return;
    activeSyncRef.current = true;
    setSyncState('syncing');
    try {
      await ensureUserProfileDoc(currentUser);
      await pullAllFromCloud(currentUser.uid);
      await pushLocalChangesToCloud(currentUser.uid);
      setSyncState('synced');
      setLastSyncedAt(Date.now());
    } catch (err) {
      console.error('[FirebaseProvider] Sync failed:', err);
      setSyncState('error');
    } finally {
      activeSyncRef.current = false;
    }
  }, []);

  const uid = user?.uid ?? null;
  const userEmail = normalizeEmail(user?.email);

  // Scoped real-time Academy subscriptions for Admin / Teacher / Student
  useEffect(() => {
    if (!authReady || !user || roleLoading || role === 'unassigned' || !userEmail) {
      setAcademyStudents([]);
      setAcademyReports([]);
      setAcademySchedules([]);
      return;
    }

    const scope = { role, email: userEmail };
    const unsubStudents = subscribeAcademyStudents(scope, (items) => {
      setAcademyStudents(items);
      // Keep student identity fresh if student's own doc updated
      if (role === 'student') {
        const activeOwn = items.find((s) => s.status === 'active') || items[0] || null;
        setIdentity((prev) => (prev ? { ...prev, studentProfile: activeOwn } : prev));
      } else {
        // Sync admin/teacher assigned academy students into local StudentsProgram directory
        const activeLocal = items
          .filter((s) => s.status === 'active')
          .map(academyStudentToLocalProfile);
        if (activeLocal.length > 0) {
          mergeStudentsFromCloud(activeLocal);
        }
      }
    });

    const unsubReports = subscribeAcademyReports(scope, (reports) => {
      setAcademyReports(reports);
    });

    const unsubSchedules = subscribeAcademySchedules(scope, (sessions) => {
      setAcademySchedules(sessions);
    });

    return () => {
      unsubStudents();
      unsubReports();
      unsubSchedules();
    };
  }, [authReady, user, roleLoading, role, userEmail]);

  // Personal teacher workspace cloud sync (only for Admin and Teacher roles)
  useEffect(() => {
    if (!authReady || !uid || !user || roleLoading) return;
    if (role !== 'admin' && role !== 'teacher') return;

    void runFullSync(user);

    const scheduleDebouncedPush = () => {
      if (pushTimerRef.current !== null) {
        window.clearTimeout(pushTimerRef.current);
      }
      pushTimerRef.current = window.setTimeout(async () => {
        pushTimerRef.current = null;
        if (activeSyncRef.current) return;
        activeSyncRef.current = true;
        setSyncState('syncing');
        try {
          await ensureUserProfileDoc(user);
          await pushLocalChangesToCloud(uid);
          setSyncState('synced');
          setLastSyncedAt(Date.now());
        } catch (err) {
          console.error('[FirebaseProvider] Debounced push failed:', err);
          setSyncState('error');
        } finally {
          activeSyncRef.current = false;
        }
      }, 2000);
    };

    const unsubReports = subscribeReportStore(scheduleDebouncedPush);
    const unsubStudents = subscribeStudentProfiles(scheduleDebouncedPush);
    const unsubSchedule = subscribeWeeklySchedule(scheduleDebouncedPush);

    return () => {
      if (pushTimerRef.current !== null) {
        window.clearTimeout(pushTimerRef.current);
        pushTimerRef.current = null;
      }
      unsubReports();
      unsubStudents();
      unsubSchedule();
    };
  }, [authReady, uid, user, roleLoading, role, runFullSync]);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string } | null)?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      if (code === 'auth/popup-blocked') {
        setAuthError('المتصفح منع نافذة تسجيل الدخول. اسمح بالنوافذ المنبثقة وحاول مرة أخرى.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError('هذا الرابط غير مضاف بعد في النطاقات المسموحة داخل Firebase.');
      } else if (code === 'auth/network-request-failed') {
        setAuthError('تعذّر الاتصال بالإنترنت. تأكد من الاتصال وحاول مرة أخرى.');
      } else {
        setAuthError('تعذّر تسجيل الدخول بحساب Google. حاول مرة أخرى.');
      }
      console.warn('[FirebaseProvider] Google sign-in error:', code || err);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    try {
      await signOut(auth);
    } catch (err) {
      console.warn('[FirebaseProvider] Sign-out error:', err);
    }
  }, []);

  const syncNow = useCallback(async () => {
    if (!user) return;
    if (role === 'admin' || role === 'teacher') {
      await runFullSync(user);
    } else {
      await loadIdentity(user);
    }
  }, [user, role, runFullSync, loadIdentity]);

  const refreshIdentity = useCallback(async () => {
    if (!user) return;
    await loadIdentity(user);
  }, [user, loadIdentity]);

  return (
    <FirebaseAuthContext.Provider
      value={{
        authReady,
        user,
        role,
        roleLoading,
        identity,
        academyStudents,
        academyReports,
        academySchedules,
        syncState,
        lastSyncedAt,
        authError,
        clearAuthError,
        signInWithGoogle,
        signOutUser,
        syncNow,
        refreshIdentity,
      }}
    >
      {children}
    </FirebaseAuthContext.Provider>
  );
}

export function useFirebaseAuth(): FirebaseAuthContextValue {
  return useContext(FirebaseAuthContext);
}
