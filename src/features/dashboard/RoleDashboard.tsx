import React, { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  Users,
  BarChart3,
  Upload,
  ShieldCheck,
  PlusCircle,
  RefreshCw,
  Menu,
  UserCheck,
  KeyRound,
  Lock,
  Library,
  Search,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  CalendarClock,
  RotateCcw,
} from 'lucide-react';
import { API_ENDPOINTS, apiRequest, fetchWithTimeout } from '../../config/api.config';
import type { IAuthUser } from '../auth/domain/auth.types';
import {
  CollapsibleSidebar,
  type ISidebarNavItem,
} from './components/CollapsibleSidebar';
import { BiometricSecurityPanel } from './components/BiometricSecurityPanel';

interface IRoleDashboardProps {
  user: IAuthUser;
  onLogout: () => void;
}

interface CourseItem {
  id: string;
  code: string;
  title: string;
  credits?: number;
  department?: string;
  semester?: string;
  capacity?: number;
  status?: string;
  teacher_id?: string;
}

interface EnrollmentItem {
  id: string;
  course_id: string;
  student_id: string;
  status: string;
  created_at?: string;
}

interface StudentProfile {
  students_id: string;
  user_id: string;
  matricule: string;
  first_name: string;
  last_name: string;
  date_of_birth?: string | null;
  department?: string | null;
  level?: string | null;
  status?: string | null;
}

interface LibraryResource {
  id: number;
  isbnOrCode: string;
  title: string;
  author: string;
  category: 'BOOK' | 'COURSE_HANDOUT' | 'THESIS';
  resourceType: 'PHYSICAL' | 'DIGITAL';
  digitalUrl?: string | null;
  totalCopies: number;
  availableCopies: number;
}

interface LibraryLoan {
  id: number;
  userId: string;
  studentMatricule?: string | null;
  userRole: string;
  borrowedAt: string;
  dueDate: string;
  returnedAt?: string | null;
  fineAmount: number;
  status: 'RESERVED' | 'ACTIVE' | 'OVERDUE' | 'CLOSED';
  copy?: {
    barcode: string;
    resource?: {
      title: string;
      author: string;
      isbnOrCode: string;
    };
  };
}

interface ClearanceInfo {
  studentMatricule: string;
  isCleared: boolean;
  blockingReason?: string | null;
}

export const RoleDashboard: React.FC<IRoleDashboardProps> = ({ user, onLogout }) => {
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('overview');

  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentItem[]>([]);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);
  const [allStudents, setAllStudents] = useState<StudentProfile[]>([]);
  const [courseStudents, setCourseStudents] = useState<Record<string, unknown>[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [loadingData, setLoadingData] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // États Bibliothèque (library-service)
  const [libraryResources, setLibraryResources] = useState<LibraryResource[]>([]);
  const [userLoans, setUserLoans] = useState<LibraryLoan[]>([]);
  const [allLoans, setAllLoans] = useState<LibraryLoan[]>([]);
  const [libraryQuery, setLibraryQuery] = useState('');
  const [clearance, setClearance] = useState<ClearanceInfo | null>(null);
  const [clearanceLookupMatricule, setClearanceLookupMatricule] = useState('');
  const [newResource, setNewResource] = useState({
    isbnOrCode: '',
    title: '',
    author: '',
    category: 'BOOK' as 'BOOK' | 'COURSE_HANDOUT' | 'THESIS',
    resourceType: 'PHYSICAL' as 'PHYSICAL' | 'DIGITAL',
    digitalUrl: '',
    totalCopies: 3,
  });

  // Formulaire changement de mot de passe uniquement
  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [pwdLoading, setPwdLoading] = useState(false);

  // Création de cours (Admin)
  const [newCourse, setNewCourse] = useState({
    code: '',
    title: '',
    credits: 6,
    department: 'Informatique',
    semester: 'S1',
    capacity: 120,
  });

  // Import CSV étudiants (Admin)
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvDefaultPwd, setCsvDefaultPwd] = useState('Campus2026!');

  const navItemsByRole: Record<IAuthUser['role'], ISidebarNavItem[]> = {
    etudiant: [
      { id: 'overview', label: 'Vue d’ensemble', icon: LayoutDashboard },
      { id: 'courses', label: 'Catalogue des UE', icon: BookOpen, badge: 'ACTIF' },
      { id: 'enrollments', label: 'Mes Inscriptions', icon: ClipboardCheck, hasNotificationDot: true },
      { id: 'library', label: 'Bibliothèque BU', icon: Library, badge: 'BU' },
      { id: 'grades', label: 'Notes & Résultats', icon: GraduationCap },
      { id: 'security', label: 'Mon Profil & Sécurité', icon: ShieldCheck, dividerBefore: true },
    ],
    enseignant: [
      { id: 'overview', label: 'Vue d’ensemble', icon: LayoutDashboard },
      { id: 'courses', label: 'Mes Enseignements', icon: BookOpen },
      { id: 'students', label: 'Étudiants inscrits', icon: Users, hasNotificationDot: true },
      { id: 'library', label: 'Bibliothèque BU', icon: Library, badge: 'BU' },
      { id: 'grades', label: 'Évaluations & Notes', icon: GraduationCap },
      { id: 'security', label: 'Mon Profil & Sécurité', icon: ShieldCheck, dividerBefore: true },
    ],
    admin: [
      { id: 'overview', label: 'Supervision', icon: BarChart3 },
      { id: 'students', label: 'Annuaire Étudiants', icon: Users },
      { id: 'courses', label: 'Gestion des UE', icon: BookOpen, badge: 'CRUD' },
      { id: 'library', label: 'Bibliothèque BU', icon: Library, badge: 'BU' },
      { id: 'import', label: 'Import Étudiants CSV', icon: Upload },
      { id: 'security', label: 'Mon Profil & Sécurité', icon: ShieldCheck, dividerBefore: true },
    ],
  };

  const roleLabels: Record<IAuthUser['role'], string> = {
    etudiant: 'Espace Étudiant',
    enseignant: 'Corps Enseignant',
    admin: 'Administration FS-UY1',
  };

  const loadLibraryData = useCallback(
    async (q = '') => {
      const url = q.trim()
        ? `${API_ENDPOINTS.LIBRARY_BASE_URL}/resources?q=${encodeURIComponent(q.trim())}`
        : `${API_ENDPOINTS.LIBRARY_BASE_URL}/resources`;

      const res = await apiRequest<LibraryResource[]>(url);
      if (res.ok && Array.isArray(res.data)) {
        setLibraryResources(res.data);
      }

      if (user.role === 'admin') {
        const loansRes = await apiRequest<LibraryLoan[]>(`${API_ENDPOINTS.LIBRARY_BASE_URL}/loans`);
        if (loansRes.ok && Array.isArray(loansRes.data)) {
          setAllLoans(loansRes.data);
        }
      } else {
        const myLoansRes = await apiRequest<LibraryLoan[]>(
          `${API_ENDPOINTS.LIBRARY_BASE_URL}/loans/user/${encodeURIComponent(user.id)}`
        );
        if (myLoansRes.ok && Array.isArray(myLoansRes.data)) {
          setUserLoans(myLoansRes.data);
        }
      }
    },
    [user.id, user.role]
  );

  const loadDashboardData = useCallback(async () => {
    setLoadingData(true);
    setFeedback(null);

    const [coursesRes] = await Promise.all([
      apiRequest<CourseItem[] | { items?: CourseItem[] }>(API_ENDPOINTS.COURSES_BASE_URL),
      loadLibraryData(''),
    ]);

    if (coursesRes.ok && coursesRes.data) {
      const list = Array.isArray(coursesRes.data)
        ? coursesRes.data
        : coursesRes.data.items ?? [];
      setCourses(list);
      if (list.length > 0 && !selectedCourseId) {
        setSelectedCourseId(list[0].id);
      }
    }

    if (user.role === 'etudiant') {
      const [enrRes, stuRes, clrRes] = await Promise.all([
        apiRequest<EnrollmentItem[] | { enrollments?: EnrollmentItem[] }>(
          `${API_ENDPOINTS.ENROLLMENTS_BASE_URL}/student/${encodeURIComponent(user.id)}`
        ),
        apiRequest<StudentProfile>(
          `${API_ENDPOINTS.STUDENTS_BASE_URL}/user/${encodeURIComponent(user.id)}`
        ),
        apiRequest<ClearanceInfo>(
          `${API_ENDPOINTS.LIBRARY_BASE_URL}/clearance/${encodeURIComponent(user.matriculeOrEmail)}`
        ),
      ]);

      if (enrRes.ok && enrRes.data) {
        const list = Array.isArray(enrRes.data)
          ? enrRes.data
          : enrRes.data.enrollments ?? [];
        setEnrollments(list);
      }

      if (stuRes.ok && stuRes.data) {
        setStudentProfile(stuRes.data);
      }

      if (clrRes.ok && clrRes.data) {
        setClearance(clrRes.data);
      }
    } else if (user.role === 'admin') {
      const studentsRes = await apiRequest<StudentProfile[]>(`${API_ENDPOINTS.STUDENTS_BASE_URL}`);
      if (studentsRes.ok && Array.isArray(studentsRes.data)) setAllStudents(studentsRes.data);
    }

    setLoadingData(false);
  }, [user.id, user.role, user.matriculeOrEmail, selectedCourseId, loadLibraryData]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleBorrowResource = async (resourceId: number) => {
    setFeedback(null);
    const res = await apiRequest<{ id: number; dueDate?: string }>(
      `${API_ENDPOINTS.LIBRARY_BASE_URL}/loans`,
      {
        method: 'POST',
        body: JSON.stringify({
          resourceId,
          userId: user.id,
          userRole: user.role === 'enseignant' ? 'LECTURER' : 'STUDENT',
          studentMatricule: user.role === 'etudiant' ? user.matriculeOrEmail : undefined,
        }),
      }
    );

    if (res.ok && res.data) {
      setFeedback({
        type: 'ok',
        text: `Emprunt validé (Prêt #${res.data.id}${
          res.data.dueDate
            ? ` — retour avant le ${new Date(res.data.dueDate).toLocaleDateString('fr-FR')}`
            : ''
        }).`,
      });
      loadLibraryData(libraryQuery);
    } else {
      setFeedback({
        type: 'err',
        text: res.error || 'Impossible d’emprunter cette ressource.',
      });
    }
  };

  const handleRenewLoan = async (loanId: number) => {
    setFeedback(null);
    const res = await apiRequest<{ dueDate?: string }>(
      `${API_ENDPOINTS.LIBRARY_BASE_URL}/loans/${loanId}/renew`,
      { method: 'PATCH' }
    );
    if (res.ok) {
      setFeedback({
        type: 'ok',
        text: `Emprunt #${loanId} prolongé de 7 jours${
          res.data?.dueDate
            ? ` (nouvelle échéance : ${new Date(res.data.dueDate).toLocaleDateString('fr-FR')})`
            : ''
        }.`,
      });
      loadLibraryData(libraryQuery);
    } else {
      setFeedback({ type: 'err', text: res.error || 'Prolongation impossible.' });
    }
  };

  const handleCreateLibraryResource = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await apiRequest<LibraryResource>(`${API_ENDPOINTS.LIBRARY_BASE_URL}/resources`, {
      method: 'POST',
      body: JSON.stringify({
        isbnOrCode: newResource.isbnOrCode,
        title: newResource.title,
        author: newResource.author,
        category: newResource.category,
        resourceType: newResource.resourceType,
        digitalUrl: newResource.digitalUrl || undefined,
        totalCopies: Number(newResource.totalCopies) || 1,
      }),
    });

    if (res.ok) {
      setFeedback({ type: 'ok', text: `Ouvrage « ${newResource.title} » ajouté au catalogue.` });
      setNewResource({
        isbnOrCode: '',
        title: '',
        author: '',
        category: 'BOOK',
        resourceType: 'PHYSICAL',
        digitalUrl: '',
        totalCopies: 3,
      });
      loadLibraryData(libraryQuery);
    } else {
      setFeedback({ type: 'err', text: res.error || 'Erreur lors de l’ajout de la ressource.' });
    }
  };

  const handleReturnLoanById = async (loanId: number) => {
    setFeedback(null);
    const res = await apiRequest<{ fineAmount?: number }>(
      `${API_ENDPOINTS.LIBRARY_BASE_URL}/loans/${loanId}/return`,
      { method: 'PATCH' }
    );
    if (res.ok) {
      const fine = res.data?.fineAmount ?? 0;
      setFeedback({
        type: 'ok',
        text:
          fine > 0
            ? `Retour du prêt #${loanId} enregistré avec pénalité de retard : ${fine} FCFA.`
            : `Retour du prêt #${loanId} enregistré sans pénalité.`,
      });
      loadLibraryData(libraryQuery);
    } else {
      setFeedback({ type: 'err', text: res.error || 'Impossible d’enregistrer le retour.' });
    }
  };

  const handleCheckClearance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clearanceLookupMatricule.trim()) return;
    setFeedback(null);
    const res = await apiRequest<ClearanceInfo>(
      `${API_ENDPOINTS.LIBRARY_BASE_URL}/clearance/${encodeURIComponent(clearanceLookupMatricule.trim())}`
    );
    if (res.ok && res.data) {
      setClearance(res.data);
    } else {
      setFeedback({ type: 'err', text: res.error || 'Matricule introuvable dans la bibliothèque.' });
    }
  };

  const handleReleaseClearance = async (matricule: string) => {
    setFeedback(null);
    const res = await apiRequest<ClearanceInfo>(
      `${API_ENDPOINTS.LIBRARY_BASE_URL}/clearance/${encodeURIComponent(matricule)}/clear`,
      { method: 'PATCH' }
    );
    if (res.ok && res.data) {
      setClearance(res.data);
      setFeedback({ type: 'ok', text: `Quitus débloqué pour le matricule ${matricule}.` });
    } else {
      setFeedback({ type: 'err', text: res.error || 'Impossible de lever le blocage.' });
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (pwdForm.newPassword.length < 8) {
      setFeedback({
        type: 'err',
        text: 'Le nouveau mot de passe doit contenir au moins 8 caractères.',
      });
      return;
    }

    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setFeedback({
        type: 'err',
        text: 'La confirmation ne correspond pas au nouveau mot de passe.',
      });
      return;
    }

    setPwdLoading(true);
    const res = await apiRequest<{ message?: string }>(
      `${API_ENDPOINTS.AUTH_BASE_URL}/auth/change-password`,
      {
        method: 'POST',
        body: JSON.stringify({
          current_password: pwdForm.currentPassword,
          new_password: pwdForm.newPassword,
        }),
      }
    );
    setPwdLoading(false);

    if (res.ok) {
      setFeedback({
        type: 'ok',
        text: res.data?.message || 'Votre mot de passe a été modifié avec succès.',
      });
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } else {
      setFeedback({
        type: 'err',
        text: res.error || 'Impossible de modifier le mot de passe.',
      });
    }
  };

  const handleLoadCourseStudents = async (courseId: string) => {
    setSelectedCourseId(courseId);
    if (!courseId) return;
    setLoadingData(true);
    const res = await apiRequest<Record<string, unknown>[] | { students?: Record<string, unknown>[] }>(
      `${API_ENDPOINTS.ENROLLMENTS_BASE_URL}/course/${encodeURIComponent(courseId)}/students`
    );
    if (res.ok && res.data) {
      setCourseStudents(Array.isArray(res.data) ? res.data : res.data.students ?? []);
    } else {
      setCourseStudents([]);
    }
    setLoadingData(false);
  };

  const handleEnrollCourse = async (courseId: string) => {
    setFeedback(null);
    const res = await apiRequest(`${API_ENDPOINTS.ENROLLMENTS_BASE_URL}`, {
      method: 'POST',
      body: JSON.stringify({ course_id: courseId, student_id: user.id }),
    });
    if (res.ok) {
      setFeedback({ type: 'ok', text: 'Inscription enregistrée avec succès !' });
      loadDashboardData();
    } else {
      setFeedback({ type: 'err', text: res.error || 'Impossible de finaliser l’inscription.' });
    }
  };

  const handleCancelEnrollment = async (enrollmentId: string) => {
    setFeedback(null);
    const res = await apiRequest(`${API_ENDPOINTS.ENROLLMENTS_BASE_URL}/${enrollmentId}/cancel`, {
      method: 'PUT',
    });
    if (res.ok) {
      setFeedback({ type: 'ok', text: 'Inscription annulée.' });
      loadDashboardData();
    } else {
      setFeedback({ type: 'err', text: res.error || 'Échec de l’annulation.' });
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await apiRequest(`${API_ENDPOINTS.COURSES_BASE_URL}`, {
      method: 'POST',
      body: JSON.stringify(newCourse),
    });
    if (res.ok) {
      setFeedback({ type: 'ok', text: `UE ${newCourse.code} créée avec succès.` });
      setNewCourse({
        code: '',
        title: '',
        credits: 6,
        department: 'Informatique',
        semester: 'S1',
        capacity: 120,
      });
      loadDashboardData();
    } else {
      setFeedback({ type: 'err', text: res.error || 'Erreur lors de la création du cours.' });
    }
  };

  const handleImportCsv = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvFile) return;
    setFeedback(null);
    const token = localStorage.getItem('uy1_access_token');
    const formData = new FormData();
    formData.append('file', csvFile);
    formData.append('default_password', csvDefaultPwd);

    try {
      const res = await fetchWithTimeout(`${API_ENDPOINTS.AUTH_BASE_URL}/auth/admin/import-students`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.detail || 'Erreur lors de l’import CSV.' });
      } else {
        setFeedback({
          type: 'ok',
          text: `Import CSV terminé : ${JSON.stringify(data)}`,
        });
        setCsvFile(null);
      }
    } catch {
      setFeedback({ type: 'err', text: 'Impossible de contacter le service d’importation.' });
    }
  };

  const navItems = navItemsByRole[user.role];

  const categoryLabels: Record<LibraryResource['category'], string> = {
    BOOK: 'Ouvrage',
    COURSE_HANDOUT: 'Polycopié de cours',
    THESIS: 'Mémoire / Thèse',
  };

  const activeUserLoans = userLoans.filter((l) => l.status !== 'CLOSED');
  const activeAllLoans = allLoans.filter((l) => l.status !== 'CLOSED');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      <CollapsibleSidebar
        items={navItems}
        activeId={activeTab}
        expanded={sidebarExpanded}
        onToggleExpand={() => setSidebarExpanded((prev) => !prev)}
        onSelect={setActiveTab}
        onLogout={onLogout}
        roleTitle={roleLabels[user.role]}
      />

      <div
        className={`flex-1 min-w-0 pl-16 transition-all duration-200 ${
          sidebarExpanded ? 'lg:pl-64' : 'lg:pl-16'
        }`}
      >
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarExpanded((prev) => !prev)}
              className="sm:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Ouvrir le menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="truncate">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                {roleLabels[user.role]}
              </span>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                {navItems.find((i) => i.id === activeTab)?.label ?? 'Tableau de bord'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={loadDashboardData}
              disabled={loadingData}
              title="Actualiser les données"
              className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('security')}
              title="Consulter mon profil et modifier mon mot de passe"
              className="text-right px-3 py-1.5 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <p className="text-xs font-bold text-slate-900">
                {user.fullName || user.matriculeOrEmail}
              </p>
              <p className="text-[11px] font-mono text-slate-500">{user.matriculeOrEmail}</p>
            </button>
          </div>
        </header>

        <main className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
          {feedback && (
            <div
              className={`p-3.5 rounded-xl text-xs sm:text-sm border ${
                feedback.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* VUE D'ENSEMBLE */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                  Bienvenue, {user.fullName || user.matriculeOrEmail}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  Portail numérique unifié de la Faculté des Sciences — Université de Yaoundé I.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                    <p className="text-xs font-semibold text-slate-500 uppercase">Unités d’Enseignement</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">{courses.length}</p>
                    <p className="text-xs text-slate-500 mt-0.5">Disponibles au catalogue</p>
                  </div>

                  <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
                    <p className="text-xs font-semibold text-emerald-800 uppercase">Bibliothèque BU</p>
                    <p className="text-2xl font-bold text-emerald-950 mt-1">{libraryResources.length}</p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('library')}
                      className="text-xs text-emerald-700 hover:underline mt-0.5 cursor-pointer"
                    >
                      Explorer le catalogue →
                    </button>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                    <p className="text-xs font-semibold text-slate-500 uppercase">Identifiant UY1</p>
                    <p className="text-sm font-mono font-bold text-slate-900 mt-1.5 truncate">
                      {user.matriculeOrEmail}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('security')}
                      className="text-xs text-emerald-700 hover:underline mt-0.5 cursor-pointer"
                    >
                      Gérer mon mot de passe →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* BIBLIOTHÈQUE UNIVERSITAIRE (library-service) */}
          {activeTab === 'library' && (
            <div className="space-y-6">
              {/* Statut Quitus Bibliothèque (Étudiant) */}
              {user.role === 'etudiant' && clearance && (
                <div
                  className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                    clearance.isCleared
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-amber-50 border-amber-200 text-amber-950'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {clearance.isCleared ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0" />
                    )}
                    <div>
                      <p className="text-sm font-bold">
                        {clearance.isCleared
                          ? 'Quitus Bibliothèque validé (Situation régulière)'
                          : 'Quitus Bibliothèque bloqué'}
                      </p>
                      <p className="text-xs opacity-80">
                        {clearance.blockingReason ||
                          `Matricule ${clearance.studentMatricule} autorisé à emprunter des ouvrages.`}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Mes Emprunts en cours (Étudiant & Enseignant) */}
              {(user.role === 'etudiant' || user.role === 'enseignant') && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-slate-900">
                      Mes Emprunts en cours ({activeUserLoans.length})
                    </h3>
                    <span className="text-xs text-slate-500">
                      {user.role === 'enseignant' ? 'Quota Enseignant : 30 jours' : 'Quota Étudiant : 14 jours'}
                    </span>
                  </div>

                  {activeUserLoans.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      Vous n’avez aucun ouvrage emprunté actuellement.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {activeUserLoans.map((loan) => {
                        const isOverdue =
                          loan.status === 'OVERDUE' || new Date(loan.dueDate) < new Date();
                        return (
                          <div
                            key={loan.id}
                            className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                  Prêt #{loan.id}
                                </span>
                                <span
                                  className={`text-xs font-semibold px-2 py-0.5 rounded ${
                                    isOverdue
                                      ? 'bg-red-50 text-red-700'
                                      : 'bg-emerald-50 text-emerald-800'
                                  }`}
                                >
                                  {isOverdue ? 'En retard' : 'En cours'}
                                </span>
                              </div>
                              <p className="text-sm font-bold text-slate-900 mt-1">
                                {loan.copy?.resource?.title || `Exemplaire ${loan.copy?.barcode}`}
                              </p>
                              <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                                <CalendarClock className="w-3.5 h-3.5" />
                                À retourner avant le{' '}
                                <strong>{new Date(loan.dueDate).toLocaleDateString('fr-FR')}</strong>
                              </p>
                            </div>

                            {!isOverdue && (
                              <button
                                type="button"
                                onClick={() => handleRenewLoan(loan.id)}
                                className="px-3 py-1.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-800 flex items-center gap-1.5 cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" /> Prolonger (+7j)
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Actions Administration : Ajout d'ouvrage, Tableau des prêts & Quitus */}
              {user.role === 'admin' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <form
                      onSubmit={handleCreateLibraryResource}
                      className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
                    >
                      <div className="flex items-center gap-2 font-bold text-slate-900">
                        <PlusCircle className="w-5 h-5 text-emerald-700" />
                        <h3>Ajouter un ouvrage / polycopié</h3>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          required
                          placeholder="ISBN ou Cote (ex: ISBN-978-210)"
                          value={newResource.isbnOrCode}
                          onChange={(e) => setNewResource({ ...newResource, isbnOrCode: e.target.value })}
                          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Auteur(s)"
                          value={newResource.author}
                          onChange={(e) => setNewResource({ ...newResource, author: e.target.value })}
                          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Titre de la ressource"
                          value={newResource.title}
                          onChange={(e) => setNewResource({ ...newResource, title: e.target.value })}
                          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm sm:col-span-2"
                        />
                        <select
                          value={newResource.category}
                          onChange={(e) =>
                            setNewResource({
                              ...newResource,
                              category: e.target.value as LibraryResource['category'],
                            })
                          }
                          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                        >
                          <option value="BOOK">Ouvrage (Livre)</option>
                          <option value="COURSE_HANDOUT">Polycopié de cours</option>
                          <option value="THESIS">Mémoire / Thèse</option>
                        </select>
                        <select
                          value={newResource.resourceType}
                          onChange={(e) =>
                            setNewResource({
                              ...newResource,
                              resourceType: e.target.value as LibraryResource['resourceType'],
                            })
                          }
                          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                        >
                          <option value="PHYSICAL">Exemplaire Physique</option>
                          <option value="DIGITAL">Ressource Numérique (PDF)</option>
                        </select>
                        {newResource.resourceType === 'DIGITAL' ? (
                          <input
                            type="url"
                            placeholder="URL du PDF numérique"
                            value={newResource.digitalUrl}
                            onChange={(e) => setNewResource({ ...newResource, digitalUrl: e.target.value })}
                            className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm sm:col-span-2"
                          />
                        ) : (
                          <input
                            type="number"
                            min={1}
                            placeholder="Nombre d'exemplaires"
                            value={newResource.totalCopies}
                            onChange={(e) =>
                              setNewResource({ ...newResource, totalCopies: Number(e.target.value) })
                            }
                            className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm sm:col-span-2"
                          />
                        )}
                      </div>

                      <button
                        type="submit"
                        className="px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold cursor-pointer"
                      >
                        Enregistrer dans le catalogue
                      </button>
                    </form>

                    <form
                      onSubmit={handleCheckClearance}
                      className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 flex flex-col justify-between"
                    >
                      <div className="space-y-3">
                        <h3 className="font-bold text-slate-900">Contrôle & Déblocage Quitus Étudiant</h3>
                        <p className="text-xs text-slate-500">
                          Vérifiez la situation bibliothèque d’un étudiant avant délivrance d’acte académique ou débloquez-le après règlement d’amende.
                        </p>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            required
                            placeholder="Matricule (ex: 23U2650)"
                            value={clearanceLookupMatricule}
                            onChange={(e) => setClearanceLookupMatricule(e.target.value)}
                            className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                          />
                          <button
                            type="submit"
                            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer"
                          >
                            Vérifier
                          </button>
                        </div>
                      </div>

                      {clearance && (
                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold text-slate-900">
                              {clearance.studentMatricule} :{' '}
                              {clearance.isCleared ? 'Quitus OK' : 'Quitus Bloqué'}
                            </p>
                            {clearance.blockingReason && (
                              <p className="text-xs text-red-600 mt-0.5">{clearance.blockingReason}</p>
                            )}
                          </div>
                          {!clearance.isCleared && (
                            <button
                              type="button"
                              onClick={() => handleReleaseClearance(clearance.studentMatricule)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                            >
                              Débloquer
                            </button>
                          )}
                        </div>
                      )}
                    </form>
                  </div>

                  {/* Tableau des emprunts actifs (Admin) */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                    <h3 className="text-lg font-bold text-slate-900">
                      Prêts actifs en circulation ({activeAllLoans.length})
                    </h3>
                    {activeAllLoans.length === 0 ? (
                      <p className="text-sm text-slate-500">Aucun emprunt actif actuellement.</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm border-collapse">
                          <thead>
                            <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                              <th className="py-2.5 pr-3">Prêt</th>
                              <th className="py-2.5 pr-3">Ouvrage / Cote</th>
                              <th className="py-2.5 pr-3">Emprunteur</th>
                              <th className="py-2.5 pr-3">Échéance</th>
                              <th className="py-2.5 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {activeAllLoans.map((loan) => (
                              <tr key={loan.id}>
                                <td className="py-2.5 pr-3 font-mono font-bold">#{loan.id}</td>
                                <td className="py-2.5 pr-3">
                                  <p className="font-semibold text-slate-900">
                                    {loan.copy?.resource?.title || 'Ouvrage'}
                                  </p>
                                  <p className="text-xs font-mono text-slate-500">
                                    {loan.copy?.barcode}
                                  </p>
                                </td>
                                <td className="py-2.5 pr-3 text-xs">
                                  <span className="font-mono font-semibold">
                                    {loan.studentMatricule || loan.userId}
                                  </span>{' '}
                                  <span className="text-slate-500">({loan.userRole})</span>
                                </td>
                                <td className="py-2.5 pr-3 text-xs">
                                  {new Date(loan.dueDate).toLocaleDateString('fr-FR')}
                                </td>
                                <td className="py-2.5 text-right">
                                  <button
                                    type="button"
                                    onClick={() => handleReturnLoanById(loan.id)}
                                    className="px-3 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold cursor-pointer"
                                  >
                                    Valider le retour
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Catalogue & Barre de recherche */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      Catalogue de la Bibliothèque ({libraryResources.length})
                    </h3>
                    <p className="text-xs text-slate-500">
                      Ouvrages, polycopiés de cours et mémoires de la Faculté des Sciences.
                    </p>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      loadLibraryData(libraryQuery);
                    }}
                    className="flex items-center gap-2 w-full sm:w-auto"
                  >
                    <div className="relative flex-1 sm:w-64">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={libraryQuery}
                        onChange={(e) => setLibraryQuery(e.target.value)}
                        placeholder="Titre, auteur ou ISBN..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                    >
                      Rechercher
                    </button>
                  </form>
                </div>

                {libraryResources.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Aucune ressource trouvée dans le catalogue pour le moment.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {libraryResources.map((item) => (
                      <div
                        key={item.id}
                        className="p-4 rounded-xl border border-slate-200 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-xs font-semibold">
                              {item.isbnOrCode}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 text-xs font-semibold">
                              {categoryLabels[item.category]}
                            </span>
                          </div>
                          <h4 className="font-bold text-slate-900 mt-2">{item.title}</h4>
                          <p className="text-xs text-slate-600 mt-0.5">Auteur : {item.author}</p>
                          <p className="text-xs text-slate-500 mt-1">
                            {item.resourceType === 'DIGITAL'
                              ? 'Accès numérique illimité'
                              : `Disponibles : ${item.availableCopies} / ${item.totalCopies} exemplaire(s)`}
                          </p>
                        </div>

                        {item.resourceType === 'DIGITAL' && item.digitalUrl ? (
                          <a
                            href={item.digitalUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                          >
                            Consulter le document <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        ) : (
                          (user.role === 'etudiant' || user.role === 'enseignant') && (
                            <button
                              type="button"
                              disabled={item.availableCopies <= 0}
                              onClick={() => handleBorrowResource(item.id)}
                              className="w-full py-2 px-3 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-semibold cursor-pointer"
                            >
                              {item.availableCopies > 0 ? 'Emprunter cet ouvrage' : 'Indisponible'}
                            </button>
                          )
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ANNUAIRE ÉTUDIANTS (ADMIN) */}
          {activeTab === 'students' && user.role === 'admin' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <h3 className="text-lg font-bold text-slate-900">
                Annuaire des Étudiants ({allStudents.length})
              </h3>
              {allStudents.length === 0 ? (
                <p className="text-sm text-slate-500">Aucun dossier étudiant trouvé.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                        <th className="py-2.5 pr-4">Matricule</th>
                        <th className="py-2.5 pr-4">Nom complet</th>
                        <th className="py-2.5 pr-4">Département</th>
                        <th className="py-2.5 pr-4">Niveau</th>
                        <th className="py-2.5">Statut</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {allStudents.map((stu) => (
                        <tr key={stu.students_id}>
                          <td className="py-2.5 pr-4 font-mono font-semibold text-emerald-800">
                            {stu.matricule}
                          </td>
                          <td className="py-2.5 pr-4">
                            {stu.first_name} {stu.last_name}
                          </td>
                          <td className="py-2.5 pr-4 text-slate-600">{stu.department || '—'}</td>
                          <td className="py-2.5 pr-4 text-slate-600">{stu.level || '—'}</td>
                          <td className="py-2.5">
                            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 text-xs font-semibold">
                              {stu.status || 'ACTIF'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* CATALOGUE / GESTION DES COURS */}
          {activeTab === 'courses' && (
            <div className="space-y-6">
              {user.role === 'admin' && (
                <form
                  onSubmit={handleCreateCourse}
                  className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
                >
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <PlusCircle className="w-5 h-5 text-emerald-700" />
                    <h3>Créer une nouvelle Unité d’Enseignement (UE)</h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Code UE (ex: INF301)"
                      value={newCourse.code}
                      onChange={(e) => setNewCourse({ ...newCourse, code: e.target.value })}
                      className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Intitulé du cours"
                      value={newCourse.title}
                      onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })}
                      className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm sm:col-span-2"
                    />
                    <input
                      type="text"
                      placeholder="Département"
                      value={newCourse.department}
                      onChange={(e) => setNewCourse({ ...newCourse, department: e.target.value })}
                      className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                    <input
                      type="number"
                      min={1}
                      max={30}
                      placeholder="Crédits"
                      value={newCourse.credits}
                      onChange={(e) => setNewCourse({ ...newCourse, credits: Number(e.target.value) })}
                      className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                    <button
                      type="submit"
                      className="py-2.5 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold cursor-pointer"
                    >
                      Ajouter l’UE
                    </button>
                  </div>
                </form>
              )}

              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <h3 className="text-lg font-bold text-slate-900 mb-4">
                  Unités d’Enseignement ({courses.length})
                </h3>
                {courses.length === 0 ? (
                  <p className="text-sm text-slate-500">Aucun cours disponible pour le moment.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {courses.map((course) => (
                      <div
                        key={course.id}
                        className="p-4 rounded-xl border border-slate-200 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-mono text-xs font-bold">
                              {course.code}
                            </span>
                            {course.credits && (
                              <span className="text-xs text-slate-500">{course.credits} crédits</span>
                            )}
                          </div>
                          <h4 className="font-bold text-slate-900 mt-2">{course.title}</h4>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {course.department || 'Faculté des Sciences'} • {course.semester || 'Semestre actif'}
                          </p>
                        </div>

                        {user.role === 'etudiant' && (
                          <button
                            type="button"
                            onClick={() => handleEnrollCourse(course.id)}
                            className="w-full py-2 px-3 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold cursor-pointer"
                          >
                            S’inscrire à cette UE
                          </button>
                        )}

                        {user.role === 'enseignant' && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab('students');
                              handleLoadCourseStudents(course.id);
                            }}
                            className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                          >
                            Voir les étudiants inscrits
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MES INSCRIPTIONS (ÉTUDIANT) */}
          {activeTab === 'enrollments' && user.role === 'etudiant' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <h3 className="text-lg font-bold text-slate-900">
                Mes Inscriptions Pédagogiques ({enrollments.length})
              </h3>
              {enrollments.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Vous n’êtes inscrit à aucune UE pour l’instant. Rendez-vous dans « Catalogue des UE ».
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {enrollments.map((enr) => (
                    <div
                      key={enr.id}
                      className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900">UE ID : {enr.course_id}</p>
                        <p className="text-xs text-slate-500">Statut : {enr.status}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCancelEnrollment(enr.id)}
                        className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold cursor-pointer"
                      >
                        Annuler l’inscription
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ÉTUDIANTS INSCRITS PAR COURS (ENSEIGNANT) */}
          {activeTab === 'students' && user.role === 'enseignant' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-lg font-bold text-slate-900">Liste des étudiants inscrits</h3>
                <select
                  value={selectedCourseId}
                  onChange={(e) => handleLoadCourseStudents(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.title}
                    </option>
                  ))}
                </select>
              </div>

              {courseStudents.length === 0 ? (
                <p className="text-sm text-slate-500">Aucun étudiant inscrit trouvé pour cette UE.</p>
              ) : (
                <pre className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs overflow-x-auto">
                  {JSON.stringify(courseStudents, null, 2)}
                </pre>
              )}
            </div>
          )}

          {/* NOTES & RÉSULTATS */}
          {activeTab === 'grades' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
              <h3 className="text-lg font-bold text-slate-900">Notes & Performances Académiques</h3>
              <p className="text-sm text-slate-600">
                Synchronisé avec <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">/api/v1/performance</code>. Les relevés apparaîtront dès publication par le jury de département.
              </p>
            </div>
          )}

          {/* IMPORT CSV ÉTUDIANTS (ADMIN) */}
          {activeTab === 'import' && user.role === 'admin' && (
            <form
              onSubmit={handleImportCsv}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
            >
              <h3 className="text-lg font-bold text-slate-900">
                Importation en masse des étudiants (CSV)
              </h3>
              <p className="text-xs sm:text-sm text-slate-600">
                Téléversez un fichier CSV contenant les colonnes <code className="font-mono">matricule,email,first_name,last_name</code> pour créer automatiquement les comptes dans <code className="font-mono">auth-service</code>.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="file"
                  accept=".csv"
                  required
                  onChange={(e) => setCsvFile(e.target.files?.[0] ?? null)}
                  className="text-sm file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-slate-900 file:text-white file:font-semibold"
                />
                <input
                  type="text"
                  value={csvDefaultPwd}
                  onChange={(e) => setCsvDefaultPwd(e.target.value)}
                  placeholder="Mot de passe par défaut"
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold cursor-pointer"
              >
                Lancer l’importation CSV
              </button>
            </form>
          )}

          {/* MON PROFIL (LECTURE SEULE) & MODIFICATION DU MOT DE PASSE UNIQUEMENT */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
                      <UserCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">Informations du Profil</h3>
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" />
                        Données administratives verrouillées en lecture seule.
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                    {roleLabels[user.role]}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">
                      Matricule / Identifiant
                    </label>
                    <input
                      type="text"
                      disabled
                      readOnly
                      value={studentProfile?.matricule || user.matriculeOrEmail}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-700 font-mono text-sm cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">
                      Nom complet
                    </label>
                    <input
                      type="text"
                      disabled
                      readOnly
                      value={
                        studentProfile
                          ? `${studentProfile.first_name} ${studentProfile.last_name}`.trim()
                          : user.fullName || user.matriculeOrEmail
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-700 text-sm cursor-not-allowed"
                    />
                  </div>

                  {user.role === 'etudiant' && (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">
                          Département
                        </label>
                        <input
                          type="text"
                          disabled
                          readOnly
                          value={studentProfile?.department || 'Faculté des Sciences'}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-700 text-sm cursor-not-allowed"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">
                          Niveau académique
                        </label>
                        <input
                          type="text"
                          disabled
                          readOnly
                          value={studentProfile?.level || 'Non renseigné'}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-700 text-sm cursor-not-allowed"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>

              <form
                onSubmit={handleChangePassword}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-emerald-50 text-emerald-800">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">Modifier mon mot de passe</h3>
                    <p className="text-xs text-slate-500">
                      Seul le mot de passe peut être modifié depuis votre espace personnel (minimum 8 caractères).
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Ancien mot de passe
                    </label>
                    <input
                      type="password"
                      required
                      value={pwdForm.currentPassword}
                      onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Nouveau mot de passe
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={pwdForm.newPassword}
                      onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                      placeholder="Min. 8 caractères"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Confirmer le mot de passe
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={pwdForm.confirmPassword}
                      onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                      placeholder="Répétez le nouveau"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={pwdLoading}
                  className="px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                >
                  {pwdLoading ? 'Mise à jour...' : 'Mettre à jour le mot de passe'}
                </button>
              </form>

              <BiometricSecurityPanel user={user} />
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
