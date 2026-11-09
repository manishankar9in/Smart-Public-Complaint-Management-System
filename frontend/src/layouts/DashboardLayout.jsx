import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  PlusCircle,
  ClipboardList,
  ShieldCheck,
  LogOut,
  Menu,
  Bell,
  User,
  Settings,
  LifeBuoy,
  Activity,
  CheckCircle,
  AlertCircle,
  Clock,
  Layers,
  Users,
  Building2,
  Globe,
  HelpCircle,
  Star,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import ReportIssueModal from "../components/ReportIssueModal";
import { api } from "../utils/api";
import { fetchUserComplaints, getCitizenUid, fetchAdminComplaints } from "../services/complaintService";
import {
  fetchNotifications,
  markNotificationRead,
  clearAllNotifications,
  deleteNotification,
} from "../services/notificationService";

const SidebarItem = ({ icon: Icon, label, path, active, onClick, badge, badgeColor }) => (
  <Link
    to={path}
    onClick={onClick}
    className={`group flex items-center justify-between rounded-xl px-3 py-2.5 transition-all cursor-pointer border-l-4 ${
      active
        ? "border-blue-600 bg-blue-50 text-blue-900 font-bold shadow-sm"
        : "border-transparent text-slate-700 hover:bg-slate-100 hover:text-slate-900"
    }`}
  >
    <div className="flex items-center gap-3 min-w-0">
      <Icon
        size={17}
        className={active ? "text-blue-700 flex-shrink-0" : "text-pink-600 opacity-90 group-hover:text-blue-700 flex-shrink-0"}
      />
      <span className="text-xs font-bold uppercase tracking-wide truncate">{label}</span>
    </div>
    {badge !== undefined && badge !== null && (
      <span
        className={`ml-2 px-2 py-0.5 rounded-full text-[10px] font-bold ${
          badgeColor || (active ? "bg-blue-600 text-white" : "bg-slate-200 text-slate-800")
        }`}
      >
        {badge}
      </span>
    )}
  </Link>
);

const DashboardLayout = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Dynamic counts for sidebar badges
  const [counts, setCounts] = useState({
    myComplaints: 0,
    processing: 0,
    completed: 0,
    workerAssigned: 0,
    workerInProgress: 0,
    workerCompleted: 0,
    adminAll: 0,
    adminPending: 0,
    adminAssigned: 0,
    adminInProgress: 0,
    adminAudit: 0,
    adminCompleted: 0,
    adminIssues: 0,
  });

  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const notificationUserId = useMemo(
    () => (user?.role === "worker" ? user?.worker_uid || user?.uid : user?.uid || user?.firebase_uid),
    [user]
  );

  // Fetch counts according to role
  useEffect(() => {
    let mounted = true;
    const loadCounts = async () => {
      if (!user) return;
      try {
        if (user.role === "public" || !user.role) {
          const uid = getCitizenUid(user);
          if (uid) {
            const list = await fetchUserComplaints(uid);
            if (!mounted) return;
            const processingCount = list.filter((c) =>
              ["ASSIGNED_TO_WORKER", "IN_PROGRESS", "WORKER_COMPLETED", "REOPENED"].includes(c.status)
            ).length;
            const completedCount = list.filter((c) => c.status === "RESOLVED").length;
            setCounts((prev) => ({
              ...prev,
              myComplaints: list.length,
              processing: processingCount,
              completed: completedCount,
            }));
          }
        } else if (user.role === "worker") {
          const res = await api.get("/workers/tasks");
          const tasks = res.data || [];
          if (!mounted) return;
          const assignedCount = tasks.filter((c) => ["ASSIGNED_TO_WORKER", "REOPENED"].includes(c.status)).length;
          const inProgressCount = tasks.filter((c) => c.status === "IN_PROGRESS").length;
          const completedCount = tasks.filter((c) => ["WORKER_COMPLETED", "RESOLVED"].includes(c.status)).length;
          setCounts((prev) => ({
            ...prev,
            workerAssigned: assignedCount,
            workerInProgress: inProgressCount,
            workerCompleted: completedCount,
          }));
        } else if (user.role === "admin") {
          const list = await fetchAdminComplaints();
          let issuesCount = 0;
          try {
            const issuesRes = await api.get("/website-issues");
            issuesCount = (issuesRes.data || []).filter((i) => i.status !== "RESOLVED" && i.status !== "CLOSED").length;
          } catch {
            // ignore
          }
          if (!mounted) return;
          setCounts((prev) => ({
            ...prev,
            adminAll: list.length,
            adminPending: list.filter((c) => ["PENDING_ADMIN_VERIFY", "SUBMITTED"].includes(c.status)).length,
            adminAssigned: list.filter((c) => c.status === "ASSIGNED_TO_WORKER").length,
            adminInProgress: list.filter((c) => c.status === "IN_PROGRESS").length,
            adminAudit: list.filter((c) => c.status === "WORKER_COMPLETED").length,
            adminCompleted: list.filter((c) => c.status === "RESOLVED").length,
            adminIssues: issuesCount,
          }));
        }
      } catch {
        // silently handle
      }
    };

    loadCounts();
    const interval = setInterval(loadCounts, 20000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [user]);

  // Notifications loader
  useEffect(() => {
    let mounted = true;
    const loadNotifications = async () => {
      if (!notificationUserId) return;
      try {
        const data = await fetchNotifications(notificationUserId);
        if (!mounted) return;
        setNotifications(data.items || []);
        setUnreadCount(data.unread || 0);
      } catch {
        // silently handle
      }
    };
    loadNotifications();
    const id = setInterval(loadNotifications, 30000);
    return () => {
      mounted = false;
      clearInterval(id);
    };
  }, [notificationUserId]);

  const handleNotificationClick = async (item) => {
    if (!item?.read && item?._id) {
      await markNotificationRead(item._id);
      setNotifications((prev) => prev.map((n) => (n._id === item._id ? { ...n, read: true } : n)));
      setUnreadCount((x) => Math.max(0, x - 1));
    }
  };

  const handleDismissNotification = async (e, notifId) => {
    e.stopPropagation();
    try {
      await deleteNotification(notifId);
      setNotifications((prev) => prev.filter((n) => n._id !== notifId));
      setUnreadCount((x) => Math.max(0, x - 1));
    } catch {
      // silently handle
    }
  };

  const handleClearAll = async () => {
    if (!notificationUserId) return;
    try {
      await clearAllNotifications(notificationUserId);
      setNotifications([]);
      setUnreadCount(0);
    } catch {
      // silently handle
    }
  };

  // Determine active tab
  const currentPath = location.pathname;
  const currentTab = new URLSearchParams(location.search).get("tab") || "overview";

  // Sidebar navigation items definitions
  const citizenNavItems = [
    {
      icon: LayoutDashboard,
      label: "Overview",
      path: "/user-dashboard?tab=overview",
      active: currentPath === "/user-dashboard" && currentTab === "overview",
    },
    {
      icon: AlertCircle,
      label: "My Complaints",
      path: "/user-dashboard?tab=complaints",
      badge: counts.myComplaints,
      badgeColor: "bg-blue-100 text-blue-800",
      active: currentPath === "/user-dashboard" && currentTab === "complaints",
    },
    {
      icon: Activity,
      label: "Processing",
      path: "/user-dashboard?tab=processing",
      badge: counts.processing,
      badgeColor: "bg-amber-100 text-amber-800",
      active: currentPath === "/user-dashboard" && currentTab === "processing",
    },
    {
      icon: CheckCircle,
      label: "Completed",
      path: "/user-dashboard?tab=completed",
      badge: counts.completed,
      badgeColor: "bg-emerald-100 text-emerald-800",
      active: currentPath === "/user-dashboard" && currentTab === "completed",
    },
    {
      icon: PlusCircle,
      label: "Raise Complaint",
      path: "/raise-complaint",
      active: currentPath === "/raise-complaint",
    },
    {
      icon: User,
      label: "Profile",
      path: "/user-dashboard?tab=profile",
      active: currentPath === "/user-dashboard" && currentTab === "profile",
    },
    {
      icon: Settings,
      label: "Settings",
      path: "/user-dashboard?tab=settings",
      active: currentPath === "/user-dashboard" && currentTab === "settings",
    },
  ];

  const workerNavItems = [
    {
      icon: LayoutDashboard,
      label: "Overview",
      path: "/worker/dashboard?tab=overview",
      active: currentPath === "/worker/dashboard" && currentTab === "overview",
    },
    {
      icon: ClipboardList,
      label: "Assigned Tasks",
      path: "/worker/dashboard?tab=assigned",
      badge: counts.workerAssigned,
      badgeColor: "bg-amber-100 text-amber-800",
      active: currentPath === "/worker/dashboard" && currentTab === "assigned",
    },
    {
      icon: Clock,
      label: "In Progress",
      path: "/worker/dashboard?tab=inprogress",
      badge: counts.workerInProgress,
      badgeColor: "bg-cyan-100 text-cyan-800",
      active: currentPath === "/worker/dashboard" && currentTab === "inprogress",
    },
    {
      icon: CheckCircle,
      label: "Completed",
      path: "/worker/dashboard?tab=completed",
      badge: counts.workerCompleted,
      badgeColor: "bg-emerald-100 text-emerald-800",
      active: currentPath === "/worker/dashboard" && currentTab === "completed",
    },
    {
      icon: User,
      label: "Profile",
      path: "/worker/dashboard?tab=profile",
      active: currentPath === "/worker/dashboard" && currentTab === "profile",
    },
    {
      icon: Settings,
      label: "Settings",
      path: "/worker/dashboard?tab=settings",
      active: currentPath === "/worker/dashboard" && currentTab === "settings",
    },
  ];

  const adminNavItems = [
    {
      icon: LayoutDashboard,
      label: "Overview",
      path: "/admin/dashboard?tab=overview",
      active: currentPath === "/admin/dashboard" && currentTab === "overview",
    },
    {
      icon: Layers,
      label: "All Complaints",
      path: "/admin/dashboard?tab=all-complaints",
      badge: counts.adminAll,
      active: currentPath === "/admin/dashboard" && currentTab === "all-complaints",
    },
    {
      icon: Clock,
      label: "Pending Review",
      path: "/admin/dashboard?tab=pending",
      badge: counts.adminPending,
      badgeColor: "bg-pink-100 text-pink-800",
      active: currentPath === "/admin/dashboard" && currentTab === "pending",
    },
    {
      icon: Users,
      label: "Assigned",
      path: "/admin/dashboard?tab=assigned",
      badge: counts.adminAssigned,
      badgeColor: "bg-indigo-100 text-indigo-800",
      active: currentPath === "/admin/dashboard" && currentTab === "assigned",
    },
    {
      icon: Activity,
      label: "In Progress",
      path: "/admin/dashboard?tab=inprogress",
      badge: counts.adminInProgress,
      badgeColor: "bg-amber-100 text-amber-800",
      active: currentPath === "/admin/dashboard" && currentTab === "inprogress",
    },
    {
      icon: AlertCircle,
      label: "Needs Audit",
      path: "/admin/dashboard?tab=resolved",
      badge: counts.adminAudit,
      badgeColor: "bg-emerald-100 text-emerald-800",
      active: currentPath === "/admin/dashboard" && currentTab === "resolved",
    },
    {
      icon: CheckCircle,
      label: "Completed",
      path: "/admin/dashboard?tab=completed",
      badge: counts.adminCompleted,
      badgeColor: "bg-purple-100 text-purple-800",
      active: currentPath === "/admin/dashboard" && currentTab === "completed",
    },
    {
      icon: User,
      label: "Citizens / Users",
      path: "/admin/dashboard?tab=users",
      active: currentPath === "/admin/dashboard" && currentTab === "users",
    },
    {
      icon: Users,
      label: "Workers",
      path: "/admin/dashboard?tab=workers",
      active: currentPath === "/admin/dashboard" && currentTab === "workers",
    },
    {
      icon: Building2,
      label: "Departments",
      path: "/admin/dashboard?tab=departments",
      active: currentPath === "/admin/dashboard" && currentTab === "departments",
    },
    {
      icon: Globe,
      label: "Locations",
      path: "/admin/dashboard?tab=locations",
      active: currentPath === "/admin/dashboard" && currentTab === "locations",
    },
    {
      icon: HelpCircle,
      label: "Website Issues",
      path: "/admin/dashboard?tab=website-issues",
      badge: counts.adminIssues,
      badgeColor: "bg-rose-100 text-rose-800",
      active: currentPath === "/admin/dashboard" && currentTab === "website-issues",
    },
    {
      icon: Star,
      label: "Feedback",
      path: "/admin/dashboard?tab=feedback",
      active: currentPath === "/admin/dashboard" && currentTab === "feedback",
    },
    {
      icon: User,
      label: "Profile",
      path: "/admin/dashboard?tab=profile",
      active: currentPath === "/admin/dashboard" && currentTab === "profile",
    },
    {
      icon: Settings,
      label: "Settings",
      path: "/admin/dashboard?tab=settings",
      active: currentPath === "/admin/dashboard" && currentTab === "settings",
    },
  ];

  const roleNavItems =
    user?.role === "admin"
      ? adminNavItems
      : user?.role === "worker"
      ? workerNavItems
      : citizenNavItems;

  return (
    <div className="dashboard-app flex h-screen overflow-hidden bg-white">
      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-60 sm:w-64 flex-col border-r border-slate-200 bg-white lg:static lg:translate-x-0 ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        } transition-transform duration-300`}
      >
        {/* Logo — fixed top */}
        <div className="shrink-0 border-b border-slate-200 p-3.5 sm:p-4">
          <Link to="/" className="flex items-center gap-2 sm:gap-3 px-1 group cursor-pointer">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 border border-slate-200 p-1 shadow-sm transition-transform group-hover:scale-105">
              <img src="/logo-icon.png" alt="Smart Public Complaint" className="h-full w-full object-contain" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[9px] font-bold uppercase tracking-wider text-emerald-600">Portal</p>
              <h1 className="truncate text-xs sm:text-sm font-black text-slate-900 leading-tight">
                Smart Public Complaint
              </h1>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setIsSidebarOpen(false);
              }}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100 lg:hidden"
              aria-label="Close navigation"
            >
              ✕
            </button>
          </Link>
        </div>

        {/* Navigation Items Roster */}
        <nav className="min-h-0 flex-1 overflow-y-auto p-3 space-y-1">
          {roleNavItems.map((item) => (
            <SidebarItem
              key={item.path}
              {...item}
              onClick={() => setIsSidebarOpen(false)}
            />
          ))}
        </nav>

        {/* Help & Logout — fixed bottom */}
        <div className="shrink-0 border-t border-slate-200 bg-white p-3 space-y-1.5">
          <button
            type="button"
            id="report-issue-nav-btn"
            onClick={() => {
              setShowIssueModal(true);
              setIsSidebarOpen(false);
            }}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs font-bold text-amber-800 transition-colors hover:bg-amber-100"
          >
            <LifeBuoy size={15} className="shrink-0 text-amber-600" />
            Help / Report Issue
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold uppercase tracking-widest text-red-700 transition-colors hover:bg-red-50"
          >
            <LogOut size={15} className="shrink-0" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-white">
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 flex h-14 sm:h-16 items-center justify-between border-b border-slate-200 bg-white px-3 sm:px-6 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              className="rounded-lg p-1.5 text-blue-800 hover:bg-blue-50 active:bg-blue-100 cursor-pointer lg:hidden flex-shrink-0"
            >
              <Menu size={20} />
            </button>
            <div className="hidden sm:block min-w-0">
              <h2 className="text-sm sm:text-base font-bold capitalize text-slate-900 truncate">
                {user?.role === "admin" ? "Admin Command Center" : user?.role === "worker" ? "Field Staff Portal" : "Citizen Grievance Portal"}
              </h2>
              <p className="text-[10px] font-semibold text-emerald-700 truncate">
                Smart Public Complaint &bull; Transparent Resolution
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 ml-auto">
            <button
              type="button"
              onClick={() => setShowNotifications((v) => !v)}
              className="relative rounded-xl border border-pink-200 bg-pink-50 p-2 text-pink-700 hover:bg-pink-100 active:bg-pink-200 cursor-pointer flex-shrink-0"
              title="Notifications"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-red-600 px-1 text-[8px] font-bold text-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            <div className="h-7 w-px bg-slate-200"></div>

            <div className="flex items-center gap-2.5">
              <div className="hidden text-right sm:block min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">{user?.name || "User"}</p>
                <p className="text-[9px] font-bold uppercase text-emerald-700 truncate">
                  {user?.role || "Citizen"}
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl border border-blue-200 bg-blue-50 text-blue-800 shadow-sm flex-shrink-0">
                {user?.photoURL ? (
                  <img src={user.photoURL} alt="Avatar" className="h-full w-full object-cover" />
                ) : (
                  <User size={18} />
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Notifications Dropdown Panel */}
        <AnimatePresence>
          {showNotifications && (
            <div
              className="fixed inset-0 z-40"
              onClick={() => setShowNotifications(false)}
            >
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                onClick={(e) => e.stopPropagation()}
                className="absolute right-3 sm:right-6 top-16 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl z-50 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2">
                    <Bell size={16} className="text-pink-600" />
                    <h3 className="text-sm font-bold text-slate-900">Notifications</h3>
                    {unreadCount > 0 && (
                      <span className="rounded-full bg-pink-100 px-2 py-0.2 text-[10px] font-bold text-pink-700">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  {notifications.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearAll}
                      className="text-[11px] font-semibold text-slate-500 hover:text-red-600"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                  {notifications.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-400">No notifications</p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n._id}
                        onClick={() => handleNotificationClick(n)}
                        className={`p-2.5 rounded-xl border text-xs cursor-pointer transition ${
                          !n.read ? "bg-blue-50/70 border-blue-200" : "bg-white border-slate-100 hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold text-slate-900 leading-snug">{n.title || n.message}</p>
                          <button
                            type="button"
                            onClick={(e) => handleDismissNotification(e, n._id)}
                            className="text-slate-400 hover:text-slate-600 text-xs p-0.5"
                          >
                            ✕
                          </button>
                        </div>
                        {n.title && n.message && (
                          <p className="text-[11px] text-slate-600 mt-1">{n.message}</p>
                        )}
                        <span className="text-[9px] text-slate-400 mt-1 block">
                          {n.created_at ? new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "Just now"}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Scrollable Page Body */}
        <main className="min-h-0 flex-1 overflow-y-auto">
          {children}
        </main>
      </div>

      {/* Website Technical Issues Modal */}
      <ReportIssueModal isOpen={showIssueModal} onClose={() => setShowIssueModal(false)} />
    </div>
  );
};

export default DashboardLayout;
