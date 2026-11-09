import { useState, useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../utils/api";
import { fetchAdminComplaints } from "../services/complaintService";
import { 
  ShieldCheck, 
  Search, 
  Filter, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  ArrowRight,
  TrendingUp,
  Activity,
  Layers,
  ChevronDown,
  ExternalLink,
  MapPin,
  X,
  RefreshCcw,
  Users,
  UserCheck,
  MessageSquare,
  Star,
  Loader2,
  Building2,
  HelpCircle,
  FileText,
  Globe,
  Sliders,
  Check,
  Calendar,
  AlertTriangle,
  ChevronRight,
  User,
  Save,
  Sun,
  Moon
} from "lucide-react";
import { Card, StatsCard, Badge } from "../components/UI";
import PriorityBadge from "../components/PriorityBadge";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "react-toastify";
import { ADMIN_PROCESSING_STATUSES, isAdminProcessingComplaint } from "../data/categoryMapping";
import { sendNotification } from "../services/emailService";
import { INDIAN_STATES_WITH_DISTRICTS, getDistrictsForState, getAllStates } from "../data/indianStatesDistricts";
import { DEPARTMENTS_CATALOG } from "../data/departmentsCatalog";

const AdminDashboard = () => {
  const { user, updateUser, applyTheme } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSection = searchParams.get("tab") || "overview";
  const setActiveSection = (tab) => setSearchParams({ tab });
  const [complaints, setComplaints] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [websiteIssues, setWebsiteIssues] = useState([]);
  const [feedbackList, setFeedbackList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Admin Profile & Theme State
  const [adminProfileForm, setAdminProfileForm] = useState({ name: "", phone: "" });
  const [adminProfileSaving, setAdminProfileSaving] = useState(false);
  const [activeTheme, setActiveTheme] = useState(() => localStorage.getItem("smartgov_theme") || user?.settings?.theme || "light");

  useEffect(() => {
    if (user) {
      setAdminProfileForm({
        name: user.name || "",
        phone: user.phone || "",
      });
      if (user.settings?.theme) {
        setActiveTheme(user.settings.theme);
      }
    }
  }, [user]);

  const handleSaveAdminProfile = async (e) => {
    e?.preventDefault?.();
    setAdminProfileSaving(true);
    try {
      const res = await api.put("/auth/admin-profile", adminProfileForm);
      if (res.data) {
        updateUser(res.data);
      }
      toast.success("Administrator profile updated.");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to update admin profile.");
    } finally {
      setAdminProfileSaving(false);
    }
  };

  const handleToggleAdminTheme = async (newTheme) => {
    setActiveTheme(newTheme);
    applyTheme(newTheme);
    try {
      await api.put("/auth/admin-settings", { theme: newTheme });
      updateUser({ settings: { theme: newTheme } });
    } catch {
      // kept in localStorage
    }
    toast.success(`Theme set to ${newTheme} mode.`);
  };
  // SLA and Department configs
  const [slaConfig, setSlaConfig] = useState({ Critical: 2, High: 6, Medium: 24, Low: 72 });
  const [newDepartment, setNewDepartment] = useState("");

  // Modals
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [selectedWorker, setSelectedWorker] = useState(null);
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);
  const [selectedAudit, setSelectedAudit] = useState(null);
  const [adminResponseToWorker, setAdminResponseToWorker] = useState("");
  const [adminResponseToCitizen, setAdminResponseToCitizen] = useState("");
  const [adminResponseImageUrl, setAdminResponseImageUrl] = useState("");

  // Assignment Modal Internal State
  const [eligibleWorkers, setEligibleWorkers] = useState([]);
  const [eligibleLoading, setEligibleLoading] = useState(false);

  // Filters for All Complaints Tab
  const [searchQuery, setSearchQuery] = useState("");
  const [stateFilter, setStateFilter] = useState("all");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [deptFilter, setDeptFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [workerFilter, setWorkerFilter] = useState("all");

  // Filters for Workers Tab
  const [workerSearch, setWorkerSearch] = useState("");
  const [workerStateFilter, setWorkerStateFilter] = useState("all");

  // Filters for Users Tab
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("all");

  // Filter for Website Issues Tab
  const [issueStatusFilter, setIssueStatusFilter] = useState("all");

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    await Promise.allSettled([
      fetchComplaints(),
      fetchWorkers(),
      fetchUsers(),
      fetchWebsiteIssues(),
      fetchFeedback(),
      fetchAdminConfig(),
    ]);
    setLoading(false);
  };

  const fetchComplaints = async () => {
    try {
      const list = await fetchAdminComplaints();
      setComplaints(list || []);
    } catch (err) {
      console.error("Admin complaints fetch error:", err);
      toast.error("Failed to load complaints.");
      setComplaints([]);
    }
  };

  const fetchWorkers = async () => {
    try {
      const res = await api.get("/admin/workers");
      setWorkers(res.data || []);
    } catch (err) {
      console.error("Workers fetch error:", err);
      setWorkers([]);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await api.get("/admin/users");
      setUsersList(res.data || []);
    } catch (err) {
      console.warn("Users fetch error:", err);
      setUsersList([]);
    }
  };

  const fetchWebsiteIssues = async () => {
    try {
      const res = await api.get("/website-issues");
      setWebsiteIssues(res.data || []);
    } catch (err) {
      console.warn("Website issues fetch error:", err);
      setWebsiteIssues([]);
    }
  };

  const fetchFeedback = async () => {
    try {
      const res = await api.get("/admin/feedback");
      setFeedbackList(res.data || []);
    } catch {
      setFeedbackList([]);
    }
  };

  const fetchAdminConfig = async () => {
    try {
      const slaRes = await api.get(`/admin/sla-config`);
      setSlaConfig(slaRes.data || { Critical: 2, High: 6, Medium: 24, Low: 72 });
    } catch {
      // Keep dashboard functional
    }
  };

  const saveSlaConfig = async () => {
    try {
      await api.put(`/admin/sla-config`, slaConfig);
      toast.success("SLA configuration updated.");
    } catch {
      toast.error("Failed to update SLA config.");
    }
  };

  const addDepartment = async () => {
    if (!newDepartment.trim()) return;
    try {
      await api.post(`/admin/departments`, { name: newDepartment.trim() });
      setNewDepartment("");
      fetchAdminConfig();
      toast.success("Department created.");
    } catch {
      toast.error("Failed to create department.");
    }
  };

  const updateWebsiteIssueStatus = async (issueId, status) => {
    try {
      await api.put(`/website-issues/${issueId}`, { status, admin_notes: `Status marked as ${status} by admin` });
      toast.success(`Portal issue status updated to ${status}.`);
      fetchWebsiteIssues();
    } catch {
      toast.error("Failed to update issue status.");
    }
  };

  const markFeedbackReviewed = async (feedbackId) => {
    try {
      await api.put(`/admin/feedback/${feedbackId}/review`, { admin_note: "Reviewed by admin" });
      toast.success("Feedback marked as reviewed.");
      fetchFeedback();
    } catch {
      toast.error("Failed to update feedback.");
    }
  };

  const activeComplaints = useMemo(
    () => complaints.filter(isAdminProcessingComplaint),
    [complaints]
  );

  const stats = useMemo(() => ({
    total: complaints.length,
    inQueue: activeComplaints.length,
    pending: complaints.filter((c) => ["PENDING_ADMIN_VERIFY", "SUBMITTED"].includes(c.status)).length,
    assigned: complaints.filter((c) => c.status === "ASSIGNED_TO_WORKER").length,
    inProgress: complaints.filter((c) => c.status === "IN_PROGRESS").length,
    awaitingAudit: complaints.filter((c) => c.status === "WORKER_COMPLETED").length,
    critical: complaints.filter((c) => c.priority_level === "Critical").length,
    reopened: complaints.filter((c) => c.status === "REOPENED").length,
    resolved: complaints.filter((c) => c.status === "RESOLVED").length,
    totalWorkers: workers.length,
    activeWorkers: workers.filter((w) => (w.active_tasks || 0) > 0).length,
    openWebsiteIssues: websiteIssues.filter((i) => i.status !== "RESOLVED" && i.status !== "CLOSED").length,
  }), [complaints, activeComplaints, workers, websiteIssues]);

  const stateOptions = useMemo(() => getAllStates(), []);
  const filterDistricts = useMemo(() => {
    if (stateFilter === "all" || !stateFilter) return [];
    return getDistrictsForState(stateFilter) || [];
  }, [stateFilter]);

  // Comprehensive multi-filter for All Complaints
  const filteredAllComplaints = useMemo(() => {
    return complaints.filter((c) => {
      // Status filter
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      // Search
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const searchable = `${c.title || ""} ${c.description || ""} ${c.category || ""} ${c.complaint_type || ""} ${c.address || ""} ${c._id || ""}`.toLowerCase();
        if (!searchable.includes(q)) return false;
      }
      // State
      if (stateFilter !== "all" && String(c.state || "").toLowerCase() !== stateFilter.toLowerCase()) return false;
      // District
      if (districtFilter !== "all") {
        const d = districtFilter.toLowerCase();
        const match = String(c.district || c.city || "").toLowerCase() === d;
        if (!match) return false;
      }
      // Department
      if (deptFilter !== "all" && c.category !== deptFilter) return false;
      // Complaint Type
      if (typeFilter && !String(c.complaint_type || "").toLowerCase().includes(typeFilter.toLowerCase())) return false;
      // Priority
      if (priorityFilter !== "all" && String(c.priority_level || "").toLowerCase() !== priorityFilter.toLowerCase()) return false;
      // Worker
      if (workerFilter !== "all" && c.assigned_worker_uid !== workerFilter && c.assigned_worker_id !== workerFilter) return false;

      return true;
    });
  }, [complaints, searchQuery, stateFilter, districtFilter, deptFilter, typeFilter, priorityFilter, statusFilter, workerFilter]);

  // Section-specific complaints lists
  const pendingComplaints = useMemo(
    () => complaints.filter((c) => ["PENDING_ADMIN_VERIFY", "SUBMITTED"].includes(c.status)),
    [complaints]
  );
  const assignedComplaints = useMemo(
    () => complaints.filter((c) => c.status === "ASSIGNED_TO_WORKER"),
    [complaints]
  );
  const inProgressComplaints = useMemo(
    () => complaints.filter((c) => c.status === "IN_PROGRESS"),
    [complaints]
  );
  const resolvedComplaints = useMemo(
    () => complaints.filter((c) => c.status === "WORKER_COMPLETED"),
    [complaints]
  );
  const completedComplaints = useMemo(
    () => complaints.filter((c) => c.status === "RESOLVED"),
    [complaints]
  );

  // Filtered Workers list
  const filteredWorkers = useMemo(() => {
    return workers.filter((worker) => {
      const searchText = `${worker.name} ${worker.email} ${worker.state} ${worker.city} ${worker.ward} ${worker.department || ""}`.toLowerCase();
      const matchesSearch = !workerSearch || searchText.includes(workerSearch.toLowerCase());
      const matchesState = workerStateFilter === "all" || String(worker.state || "").toLowerCase() === workerStateFilter.toLowerCase();
      return matchesSearch && matchesState;
    });
  }, [workers, workerSearch, workerStateFilter]);

  // Filtered Users list
  const filteredUsers = useMemo(() => {
    return usersList.filter((u) => {
      const searchText = `${u.name || ""} ${u.email || ""} ${u.city || ""} ${u.state || ""}`.toLowerCase();
      const matchesSearch = !userSearch || searchText.includes(userSearch.toLowerCase());
      const matchesRole = userRoleFilter === "all" || (u.role || "citizen").toLowerCase() === userRoleFilter.toLowerCase();
      return matchesSearch && matchesRole;
    });
  }, [usersList, userSearch, userRoleFilter]);

  // Filtered Website Issues
  const filteredWebsiteIssues = useMemo(() => {
    return websiteIssues.filter((i) => {
      if (issueStatusFilter !== "all" && i.status !== issueStatusFilter) return false;
      return true;
    });
  }, [websiteIssues, issueStatusFilter]);

  // Assignment Modal Logic
  const openAssignmentModal = async (complaint) => {
    setSelectedComplaint(complaint);
    setSelectedWorker(null);
    setEligibleWorkers([]);
    setShowAssignmentModal(true);

    setEligibleLoading(true);
    try {
      const res = await api.get(`/admin/eligible-workers/${complaint._id}`);
      const data = res.data;
      const list = data?.eligible_workers || [];
      setEligibleWorkers(list);
      if (data?.nearest_worker) {
        setSelectedWorker(data.nearest_worker);
      } else if (list.length > 0) {
        setSelectedWorker(list[0]);
      }
    } catch (err) {
      console.warn("Eligible workers audit error:", err);
      toast.warn("Could not audit eligible workers for this complaint.");
      setEligibleWorkers([]);
    } finally {
      setEligibleLoading(false);
    }
  };

  const handleAssignWorker = async (complaintId, workerId) => {
    try {
      await api.put(`/admin/assign-worker/${complaintId}`, { worker_uid: workerId });
      toast.success("Worker assigned successfully.");
      setShowAssignmentModal(false);
      setSelectedComplaint(null);
      setSelectedWorker(null);
      fetchComplaints();
    } catch (err) {
      toast.error("Assignment failed: " + (err.response?.data?.detail || err.message));
    }
  };

  const handleVerify = async (id) => {
    try {
      const res = await api.put(`/admin/verify/${id}`, { status: "VERIFIED" });
      toast.success(
        `Complaint verified. AI Priority: ${res.data?.priority || "Scored"}. Please assign a worker.`
      );
      fetchComplaints();
    } catch (err) {
      toast.error("Verification failed: " + (err.response?.data?.detail || err.message));
    }
  };

  const openAuditModal = (c) => {
    setSelectedAudit(c);
    setAdminResponseToWorker(c.admin_rejection_reason || c.admin_note || "");
    setAdminResponseToCitizen(c.admin_response_message || "");
    setAdminResponseImageUrl("");
  };

  const handleAuditSolution = async (id, approve) => {
    try {
      if (!adminResponseToWorker.trim()) {
        return toast.error("Please enter admin note for worker.");
      }
      if (approve) {
        if (!adminResponseToCitizen.trim()) {
          return toast.error("Please enter resolution message for citizen.");
        }
      }

      await api.put(`/admin/verify-solution/${id}?approve=${approve}`, {
        admin_note: adminResponseToWorker,
        admin_response_message: adminResponseToCitizen,
        admin_response_image_url: adminResponseImageUrl || null,
      });

      const c = complaints.find((comp) => comp._id === id);
      if (approve) {
        try {
          await sendNotification("PROBLEM_SOLVED", {
            to_email: c?.citizen_email || c?.email || "citizen@authority.in",
            name: c?.citizen_name || "Citizen",
            complaint_id: id,
            category: c?.category,
            address: c?.address,
            message: adminResponseToCitizen,
            photo_url: adminResponseImageUrl || c?.worker_proof_image_url,
          });
        } catch (e) {
          console.warn("Email alert error:", e);
        }
      }

      toast.success(approve ? "Complaint marked RESOLVED." : "Complaint reopened for rework.");
      setSelectedAudit(null);
      setAdminResponseToWorker("");
      setAdminResponseToCitizen("");
      setAdminResponseImageUrl("");
      fetchComplaints();
    } catch (err) {
      toast.error("Audit protocol failed: " + (err.response?.data?.detail || err.message));
    }
  };

  const exportAuditCsv = () => {
    const headers = ["ID", "Category", "Title", "State", "District", "Priority", "Status", "Created At"];
    const rows = complaints.map((c) => [
      c._id,
      `"${c.category || ""}"`,
      `"${c.title || c.complaint_type || ""}"`,
      `"${c.state || ""}"`,
      `"${c.district || c.city || ""}"`,
      c.priority_level || "Normal",
      c.status,
      c.created_at,
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `grievances_audit_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="page-shell theme-admin p-3 sm:p-6 min-h-[calc(100vh-4rem)]">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-900 flex items-center gap-1">
                <ShieldCheck size={14} className="text-blue-700" /> Administrative Command Center
              </span>
              <span className="text-xs text-slate-500 font-medium">Smart Public Complaint Management</span>
            </div>
            <h1 className="mt-1 text-2xl font-black text-slate-900 tracking-tight sm:text-3xl">
              System Control Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Audit complaints, dispatch workers, manage pan-India locations, and monitor citizen satisfaction.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchAllData}
              className="btn-secondary flex items-center gap-1.5 px-3 py-2 text-xs font-semibold"
            >
              <RefreshCcw size={14} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
            <button
              type="button"
              onClick={exportAuditCsv}
              className="btn-primary flex items-center gap-1.5 px-4 py-2 text-xs font-bold shadow"
            >
              <FileText size={14} /> Export CSV
            </button>
          </div>
        </div>

        {/* 1. OVERVIEW TAB */}
        {activeSection === "overview" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div
                onClick={() => setActiveSection("all-complaints")}
                className="surface-card p-3.5 rounded-2xl border border-blue-200 bg-blue-50/60 cursor-pointer hover:border-blue-300 transition shadow-sm text-center"
              >
                <Layers size={20} className="mx-auto mb-1 text-blue-700" />
                <p className="text-2xl font-black text-blue-950">{stats.total}</p>
                <p className="text-[10px] font-bold uppercase text-blue-800">Total Grievances</p>
              </div>

              <div
                onClick={() => setActiveSection("pending")}
                className="surface-card p-3.5 rounded-2xl border border-pink-200 bg-pink-50/60 cursor-pointer hover:border-pink-300 transition shadow-sm text-center"
              >
                <Clock size={20} className="mx-auto mb-1 text-pink-700" />
                <p className="text-2xl font-black text-pink-950">{stats.pending}</p>
                <p className="text-[10px] font-bold uppercase text-pink-800">Pending Review</p>
              </div>

              <div
                onClick={() => setActiveSection("assigned")}
                className="surface-card p-3.5 rounded-2xl border border-indigo-200 bg-indigo-50/60 cursor-pointer hover:border-indigo-300 transition shadow-sm text-center"
              >
                <Users size={20} className="mx-auto mb-1 text-indigo-700" />
                <p className="text-2xl font-black text-indigo-950">{stats.assigned}</p>
                <p className="text-[10px] font-bold uppercase text-indigo-800">Assigned</p>
              </div>

              <div
                onClick={() => setActiveSection("inprogress")}
                className="surface-card p-3.5 rounded-2xl border border-amber-200 bg-amber-50/60 cursor-pointer hover:border-amber-300 transition shadow-sm text-center"
              >
                <Activity size={20} className="mx-auto mb-1 text-amber-700" />
                <p className="text-2xl font-black text-amber-950">{stats.inProgress}</p>
                <p className="text-[10px] font-bold uppercase text-amber-800">In Field</p>
              </div>

              <div
                onClick={() => setActiveSection("resolved")}
                className="surface-card p-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/60 cursor-pointer hover:border-emerald-300 transition shadow-sm text-center"
              >
                <AlertCircle size={20} className="mx-auto mb-1 text-emerald-700" />
                <p className="text-2xl font-black text-emerald-950">{stats.awaitingAudit}</p>
                <p className="text-[10px] font-bold uppercase text-emerald-800">Needs Audit</p>
              </div>

              <div
                onClick={() => setActiveSection("completed")}
                className="surface-card p-3.5 rounded-2xl border border-purple-200 bg-purple-50/60 cursor-pointer hover:border-purple-300 transition shadow-sm text-center"
              >
                <CheckCircle size={20} className="mx-auto mb-1 text-purple-700" />
                <p className="text-2xl font-black text-purple-950">{stats.resolved}</p>
                <p className="text-[10px] font-bold uppercase text-purple-800">Resolved</p>
              </div>
            </div>

            {/* Critical Priority Alert */}
            {stats.critical > 0 && (
              <div className="rounded-2xl border border-red-300 bg-red-50/80 p-4 flex items-center justify-between gap-3 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="flex h-3 w-3 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-red-600"></span>
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-red-950">Critical Safety & Public Hazard Complaints ({stats.critical})</h3>
                    <p className="text-xs text-red-800">
                      High voltage, pipeline burst, or flood risks require immediate field dispatch.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPriorityFilter("critical");
                    setActiveSection("all-complaints");
                  }}
                  className="btn-primary bg-red-700 hover:bg-red-800 text-white px-4 py-1.5 text-xs font-bold shrink-0"
                >
                  View Critical Issues
                </button>
              </div>
            )}

            {/* Quick Action Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div
                onClick={() => setActiveSection("pending")}
                className="surface-card p-4 rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition cursor-pointer shadow-sm flex items-center justify-between"
              >
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Verify Submissions</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{stats.pending} complaints awaiting review</p>
                </div>
                <ChevronRight className="text-slate-400" size={18} />
              </div>

              <div
                onClick={() => setActiveSection("resolved")}
                className="surface-card p-4 rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition cursor-pointer shadow-sm flex items-center justify-between"
              >
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Audit Worker Proofs</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{stats.awaitingAudit} photos submitted</p>
                </div>
                <ChevronRight className="text-slate-400" size={18} />
              </div>

              <div
                onClick={() => setActiveSection("website-issues")}
                className="surface-card p-4 rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition cursor-pointer shadow-sm flex items-center justify-between"
              >
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Portal Technical Issues</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{stats.openWebsiteIssues} open bug reports</p>
                </div>
                <ChevronRight className="text-slate-400" size={18} />
              </div>
            </div>

            {/* Recent Grievances Preview */}
            <div className="surface-card rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Latest Active Grievances</h3>
                  <p className="text-xs text-slate-500">Fast oversight of incoming community tickets</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection("all-complaints")}
                  className="text-xs font-semibold text-blue-700 hover:underline flex items-center gap-1"
                >
                  View All ({complaints.length}) <ChevronRight size={14} />
                </button>
              </div>

              <ComplaintsTable
                complaints={complaints.slice(0, 5)}
                onVerify={handleVerify}
                onAssign={openAssignmentModal}
                onAudit={openAuditModal}
              />
            </div>
          </motion.div>
        )}

        {/* 2. ALL COMPLAINTS TAB (WITH COMPREHENSIVE FILTER BAR) */}
        {activeSection === "all-complaints" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            {/* Filter Bar */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                  <input
                    type="text"
                    placeholder="Search by ID, title, description, or address..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="input-field pl-9 py-2 text-xs w-full"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setStateFilter("all");
                    setDistrictFilter("all");
                    setDeptFilter("all");
                    setTypeFilter("");
                    setPriorityFilter("all");
                    setStatusFilter("all");
                    setWorkerFilter("all");
                  }}
                  className="btn-secondary px-3 py-2 text-xs font-semibold shrink-0"
                >
                  Reset Filters
                </button>
              </div>

              {/* 7-Filter Multi-Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 pt-1 border-t border-slate-100">
                {/* State */}
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">State</label>
                  <select
                    value={stateFilter}
                    onChange={(e) => {
                      setStateFilter(e.target.value);
                      setDistrictFilter("all");
                    }}
                    className="input-field py-1 text-xs w-full"
                  >
                    <option value="all">All States</option>
                    {stateOptions.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                {/* District */}
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">District</label>
                  <select
                    value={districtFilter}
                    disabled={stateFilter === "all"}
                    onChange={(e) => setDistrictFilter(e.target.value)}
                    className="input-field py-1 text-xs w-full disabled:bg-slate-100 disabled:cursor-not-allowed"
                  >
                    <option value="all">All Districts</option>
                    {filterDistricts.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                {/* Department */}
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Department</label>
                  <select
                    value={deptFilter}
                    onChange={(e) => setDeptFilter(e.target.value)}
                    className="input-field py-1 text-xs w-full"
                  >
                    <option value="all">All Depts</option>
                    {DEPARTMENTS_CATALOG.map((dept) => (
                      <option key={dept.code} value={dept.name}>{dept.name}</option>
                    ))}
                  </select>
                </div>

                {/* Complaint Type */}
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Type Keyword</label>
                  <input
                    type="text"
                    placeholder="e.g. Wire, Leakage"
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    className="input-field py-1 text-xs w-full"
                  />
                </div>

                {/* Priority */}
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Priority</label>
                  <select
                    value={priorityFilter}
                    onChange={(e) => setPriorityFilter(e.target.value)}
                    className="input-field py-1 text-xs w-full"
                  >
                    <option value="all">All Priority</option>
                    <option value="critical">Critical</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                {/* Status */}
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Status</label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="input-field py-1 text-xs w-full"
                  >
                    <option value="all">All Status</option>
                    <option value="PENDING_ADMIN_VERIFY">Pending Review</option>
                    <option value="VERIFIED">Verified</option>
                    <option value="ASSIGNED_TO_WORKER">Assigned</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="WORKER_COMPLETED">Worker Done</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="REOPENED">Reopened</option>
                  </select>
                </div>

                {/* Worker */}
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Worker</label>
                  <select
                    value={workerFilter}
                    onChange={(e) => setWorkerFilter(e.target.value)}
                    className="input-field py-1 text-xs w-full"
                  >
                    <option value="all">All Workers</option>
                    {workers.map((w) => (
                      <option key={w.worker_uid || w._id} value={w.worker_uid || w._id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between px-1 text-xs font-semibold text-slate-600">
              <span>Showing {filteredAllComplaints.length} of {complaints.length} complaints</span>
            </div>

            <div className="surface-card rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <ComplaintsTable
                complaints={filteredAllComplaints}
                onVerify={handleVerify}
                onAssign={openAssignmentModal}
                onAudit={openAuditModal}
              />
            </div>
          </motion.div>
        )}

        {/* 3. PENDING REVIEW TAB */}
        {activeSection === "pending" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="border-b border-slate-200 pb-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                Pending Administrative Review ({pendingComplaints.length})
              </h2>
              <p className="text-xs text-slate-500">
                New submissions needing initial administrative verification and AI scoring.
              </p>
            </div>

            <div className="surface-card rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <ComplaintsTable
                complaints={pendingComplaints}
                onVerify={handleVerify}
                onAssign={openAssignmentModal}
                onAudit={openAuditModal}
              />
            </div>
          </motion.div>
        )}

        {/* 4. ASSIGNED TAB */}
        {activeSection === "assigned" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="border-b border-slate-200 pb-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                Assigned to Field Staff ({assignedComplaints.length})
              </h2>
              <p className="text-xs text-slate-500">
                Tickets dispatched to local department workers awaiting field start.
              </p>
            </div>

            <div className="surface-card rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <ComplaintsTable
                complaints={assignedComplaints}
                onVerify={handleVerify}
                onAssign={openAssignmentModal}
                onAudit={openAuditModal}
              />
            </div>
          </motion.div>
        )}

        {/* 5. IN PROGRESS TAB */}
        {activeSection === "inprogress" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="border-b border-slate-200 pb-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                Under Repair / In Progress ({inProgressComplaints.length})
              </h2>
              <p className="text-xs text-slate-500">
                Field teams are currently on site addressing these issues.
              </p>
            </div>

            <div className="surface-card rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <ComplaintsTable
                complaints={inProgressComplaints}
                onVerify={handleVerify}
                onAssign={openAssignmentModal}
                onAudit={openAuditModal}
              />
            </div>
          </motion.div>
        )}

        {/* 6. WORKER RESOLVED (NEEDS AUDIT) TAB */}
        {activeSection === "resolved" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="border-b border-slate-200 pb-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                Resolution Proofs Awaiting Audit ({resolvedComplaints.length})
              </h2>
              <p className="text-xs text-slate-500">
                Worker has submitted after-repair GPS photos. Audit the proof to resolve or reopen the ticket.
              </p>
            </div>

            <div className="surface-card rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <ComplaintsTable
                complaints={resolvedComplaints}
                onVerify={handleVerify}
                onAssign={openAssignmentModal}
                onAudit={openAuditModal}
              />
            </div>
          </motion.div>
        )}

        {/* 7. COMPLETED TAB */}
        {activeSection === "completed" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="border-b border-slate-200 pb-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                Completed & Verified Grievances ({completedComplaints.length})
              </h2>
              <p className="text-xs text-slate-500">
                Archived records of fully resolved public complaints.
              </p>
            </div>

            <div className="surface-card rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <ComplaintsTable
                complaints={completedComplaints}
                onVerify={handleVerify}
                onAssign={openAssignmentModal}
                onAudit={openAuditModal}
              />
            </div>
          </motion.div>
        )}

        {/* 8. CITIZENS / USERS TAB */}
        {activeSection === "users" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                <input
                  type="text"
                  placeholder="Search citizens by name, email, or city..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="input-field pl-9 py-2 text-xs w-full"
                />
              </div>

              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                className="input-field py-2 text-xs sm:w-48"
              >
                <option value="all">All Roles</option>
                <option value="citizen">Citizens</option>
                <option value="worker">Workers</option>
                <option value="admin">Admins</option>
              </select>
            </div>

            <div className="surface-card rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[700px]">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase text-slate-600">
                      <th className="p-3">User</th>
                      <th className="p-3">Email</th>
                      <th className="p-3">Role</th>
                      <th className="p-3">Location</th>
                      <th className="p-3">UID</th>
                      <th className="p-3 text-right">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-500">
                          No users found matching search.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u) => (
                        <tr key={u.uid || u._id} className="hover:bg-slate-50">
                          <td className="p-3 font-bold text-slate-900">{u.name || "Citizen"}</td>
                          <td className="p-3 text-slate-600">{u.email}</td>
                          <td className="p-3">
                            <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                              {u.role || "citizen"}
                            </span>
                          </td>
                          <td className="p-3 text-slate-600">{u.city || u.state || "—"}</td>
                          <td className="p-3 font-mono text-[10px] text-slate-400 truncate max-w-[120px]">{u.uid}</td>
                          <td className="p-3 text-right text-slate-400">
                            {u.created_at ? new Date(u.created_at).toLocaleDateString() : "Active"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* 9. WORKERS TAB */}
        {activeSection === "workers" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                <input
                  type="text"
                  placeholder="Search workers by name, duty, or jurisdiction..."
                  value={workerSearch}
                  onChange={(e) => setWorkerSearch(e.target.value)}
                  className="input-field pl-9 py-2 text-xs w-full"
                />
              </div>

              <select
                value={workerStateFilter}
                onChange={(e) => setWorkerStateFilter(e.target.value)}
                className="input-field py-2 text-xs sm:w-48"
              >
                <option value="all">All States</option>
                {stateOptions.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredWorkers.map((w) => (
                <div key={w.worker_uid || w._id} className="surface-card p-4 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900 text-sm">{w.name}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      w.available !== false ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
                    }`}>
                      {w.available !== false ? "Available" : "Off Duty"}
                    </span>
                  </div>
                  <p className="text-xs text-blue-700 font-semibold">{w.department || "Public Works"}</p>
                  <p className="text-xs text-slate-500">{w.email}</p>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                    <span className="flex items-center gap-1">
                      <MapPin size={12} className="text-slate-400" /> {w.city || w.ward || "—"}, {w.state || ""}
                    </span>
                    <span className="font-bold text-slate-800">Active Tasks: {w.active_tasks || 0}</span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* 10. DEPARTMENTS TAB */}
        {activeSection === "departments" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="surface-card p-5 rounded-2xl border border-slate-200 bg-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Official Municipal & State Departments</h2>
                <p className="text-xs text-slate-500">Authoritative roster of 35 civic departments with predefined complaint types.</p>
              </div>

              {/* Add Custom Dept */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="New department name..."
                  value={newDepartment}
                  onChange={(e) => setNewDepartment(e.target.value)}
                  className="input-field py-1.5 text-xs w-48"
                />
                <button
                  type="button"
                  onClick={addDepartment}
                  className="btn-primary px-3 py-1.5 text-xs font-bold"
                >
                  Add Dept
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {DEPARTMENTS_CATALOG.map((dept) => (
                <div key={dept.code} className="surface-card p-4 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-2">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-emerald-50 text-emerald-800">
                      <Building2 size={16} />
                    </div>
                    <div>
                      <h3 className="font-bold text-xs text-slate-900">{dept.name}</h3>
                      <p className="text-[10px] text-slate-500">Code: {dept.code}</p>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-100">
                    <p className="text-[11px] font-semibold text-slate-600 mb-1">
                      {dept.complaintTypes.length} Complaint Types (Includes &ldquo;Other&rdquo;)
                    </p>
                    <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                      {dept.complaintTypes.slice(0, 4).map((t) => (
                        <span key={t.code || t.name} className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] text-slate-700">
                          {t.name}
                        </span>
                      ))}
                      {dept.complaintTypes.length > 4 && (
                        <span className="text-[9px] text-slate-400">+{dept.complaintTypes.length - 4} more</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* 11. LOCATIONS TAB */}
        {activeSection === "locations" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="surface-card p-5 rounded-2xl border border-slate-200 bg-white shadow-sm">
              <h2 className="text-base font-bold text-slate-900">Authoritative Pan-India Jurisdiction</h2>
              <p className="text-xs text-slate-500">
                All 36 Indian States and Union Territories with mapped districts.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 max-h-[500px] overflow-y-auto pr-1">
              {Object.entries(INDIAN_STATES_WITH_DISTRICTS).map(([st, districts]) => (
                <div key={st} className="surface-card p-3.5 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-xs text-slate-900 line-clamp-1">{st}</h3>
                    <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[9px] font-bold text-blue-800">
                      {districts.length} Dist.
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 line-clamp-3">
                    {districts.join(", ")}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* 12. WEBSITE ISSUES (TECHNICAL BUGS) TAB */}
        {activeSection === "website-issues" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">Reported Website & Technical Issues</h2>
                <p className="text-xs text-slate-500">
                  Separated from public complaints. These are bug reports submitted by citizens experiencing portal glitches.
                </p>
              </div>

              <select
                value={issueStatusFilter}
                onChange={(e) => setIssueStatusFilter(e.target.value)}
                className="input-field py-1.5 text-xs sm:w-44"
              >
                <option value="all">All Issue Statuses</option>
                <option value="OPEN">Open</option>
                <option value="INVESTIGATING">Investigating</option>
                <option value="RESOLVED">Resolved</option>
                <option value="CLOSED">Closed</option>
              </select>
            </div>

            <div className="surface-card rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[750px]">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase text-slate-600">
                      <th className="p-3">User</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Page URL</th>
                      <th className="p-3">Description</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredWebsiteIssues.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-500">
                          No website technical issues reported.
                        </td>
                      </tr>
                    ) : (
                      filteredWebsiteIssues.map((issue) => (
                        <tr key={issue.issue_id || issue._id} className="hover:bg-slate-50">
                          <td className="p-3 font-semibold text-slate-900">{issue.user_email || "Anonymous"}</td>
                          <td className="p-3">
                            <span className="rounded bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-800 border border-rose-200">
                              {issue.issue_type}
                            </span>
                          </td>
                          <td className="p-3 font-mono text-[10px] text-slate-500">{issue.page_url || "/"}</td>
                          <td className="p-3 text-slate-700 max-w-[250px] truncate">{issue.description}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              issue.status === "RESOLVED"
                                ? "bg-emerald-100 text-emerald-800"
                                : issue.status === "INVESTIGATING"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-red-100 text-red-800"
                            }`}>
                              {issue.status}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {issue.status !== "INVESTIGATING" && (
                                <button
                                  type="button"
                                  onClick={() => updateWebsiteIssueStatus(issue.issue_id || issue._id, "INVESTIGATING")}
                                  className="btn-secondary px-2 py-1 text-[10px]"
                                >
                                  Investigate
                                </button>
                              )}
                              {issue.status !== "RESOLVED" && (
                                <button
                                  type="button"
                                  onClick={() => updateWebsiteIssueStatus(issue.issue_id || issue._id, "RESOLVED")}
                                  className="btn-primary bg-emerald-600 hover:bg-emerald-700 px-2 py-1 text-[10px]"
                                >
                                  Resolve
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* 13. FEEDBACK TAB */}
        {activeSection === "feedback" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="surface-card p-5 rounded-2xl border border-slate-200 bg-white shadow-sm">
              <h2 className="text-base font-bold text-slate-900">Citizen Satisfaction Feedback</h2>
              <p className="text-xs text-slate-500">Real-time ratings submitted by citizens after complaint resolution.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {feedbackList.map((f) => (
                <div key={f._id} className="surface-card p-4 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          size={14}
                          className={s <= f.rating ? "fill-amber-400 text-amber-400" : "text-slate-200"}
                        />
                      ))}
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      f.solved ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                    }`}>
                      {f.solved ? "Issue Solved" : "Unresolved Issue"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 italic">&ldquo;{f.comment}&rdquo;</p>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                    <span>ID: {f.complaint_id?.slice(-6) || "—"}</span>
                    {f.reviewed ? (
                      <span className="text-emerald-700 font-bold">✓ Reviewed</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => markFeedbackReviewed(f._id)}
                        className="text-blue-700 font-bold hover:underline"
                      >
                        Mark Reviewed
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* 14. PROFILE TAB */}
        {activeSection === "profile" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="surface-card p-6 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-6 max-w-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-black text-2xl shadow-inner">
                    {adminProfileForm.name?.[0]?.toUpperCase() || user?.name?.[0]?.toUpperCase() || "A"}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">{adminProfileForm.name || user?.name || "Administrator"}</h2>
                    <p className="text-xs text-slate-500">{user?.email}</p>
                    <span className="inline-block mt-1 rounded bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                      System Administrator &bull; Full Authority
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSaveAdminProfile}
                  disabled={adminProfileSaving}
                  className="btn-primary flex items-center gap-1.5 px-4 py-2 text-xs font-bold"
                >
                  <Save size={14} />
                  {adminProfileSaving ? "Saving..." : "Save Admin Profile"}
                </button>
              </div>

              <form onSubmit={handleSaveAdminProfile} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Administrator Name</label>
                    <input
                      type="text"
                      value={adminProfileForm.name}
                      onChange={(e) => setAdminProfileForm({ ...adminProfileForm, name: e.target.value })}
                      className="input-field text-xs w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Official Email (Read Only)</label>
                    <input
                      type="email"
                      value={user?.email || ""}
                      disabled
                      className="input-field text-xs w-full bg-slate-100 text-slate-500 cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Official Contact Phone</label>
                    <input
                      type="tel"
                      value={adminProfileForm.phone}
                      onChange={(e) => setAdminProfileForm({ ...adminProfileForm, phone: e.target.value })}
                      placeholder="e.g. +91 9876543210"
                      className="input-field text-xs w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Account Role</label>
                    <input
                      type="text"
                      value="System Administrator (Superuser)"
                      disabled
                      className="input-field text-xs w-full bg-slate-100 text-slate-500 cursor-not-allowed font-semibold"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={adminProfileSaving}
                    className="btn-primary flex items-center gap-1.5 px-6 py-2.5 text-xs font-bold shadow"
                  >
                    <Save size={14} />
                    {adminProfileSaving ? "Saving..." : "Save Admin Profile"}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        )}

        {/* 15. SETTINGS (SLA CONFIG & THEME) TAB */}
        {activeSection === "settings" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            {/* Theme Preferences */}
            <div className="surface-card p-6 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-4 max-w-2xl">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-900">Portal & Appearance Preferences</h2>
                <p className="text-xs text-slate-500">
                  Select your administration theme.
                </p>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">Interface Theme</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Choose between bright clean Light Mode (default) or high-contrast Dark Mode.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 max-w-sm">
                  <button
                    type="button"
                    onClick={() => handleToggleAdminTheme("light")}
                    className={`flex items-center justify-center gap-2 p-3 rounded-xl border font-bold text-xs transition ${
                      activeTheme === "light"
                        ? "border-blue-600 bg-blue-50 text-blue-900 ring-2 ring-blue-500/20"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <Sun size={16} className={activeTheme === "light" ? "text-amber-500 fill-amber-500" : "text-slate-400"} />
                    Light Mode
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleAdminTheme("dark")}
                    className={`flex items-center justify-center gap-2 p-3 rounded-xl border font-bold text-xs transition ${
                      activeTheme === "dark"
                        ? "border-indigo-600 bg-slate-900 text-white ring-2 ring-indigo-500/20"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <Moon size={16} className={activeTheme === "dark" ? "text-indigo-400 fill-indigo-400" : "text-slate-400"} />
                    Dark Mode
                  </button>
                </div>
              </div>
            </div>

            {/* SLA Configuration */}
            <div className="surface-card p-6 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-4 max-w-2xl">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-900">Service Level Agreement (SLA) Hours</h2>
                <p className="text-xs text-slate-500">
                  Maximum resolution window permitted for each priority level before escalation.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-red-700 mb-1">Critical Priority (Hours)</label>
                  <input
                    type="number"
                    value={slaConfig.Critical}
                    onChange={(e) => setSlaConfig({ ...slaConfig, Critical: parseInt(e.target.value) || 2 })}
                    className="input-field text-sm w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-amber-700 mb-1">High Priority (Hours)</label>
                  <input
                    type="number"
                    value={slaConfig.High}
                    onChange={(e) => setSlaConfig({ ...slaConfig, High: parseInt(e.target.value) || 6 })}
                    className="input-field text-sm w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-blue-700 mb-1">Medium Priority (Hours)</label>
                  <input
                    type="number"
                    value={slaConfig.Medium}
                    onChange={(e) => setSlaConfig({ ...slaConfig, Medium: parseInt(e.target.value) || 24 })}
                    className="input-field text-sm w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Low Priority (Hours)</label>
                  <input
                    type="number"
                    value={slaConfig.Low}
                    onChange={(e) => setSlaConfig({ ...slaConfig, Low: parseInt(e.target.value) || 72 })}
                    className="input-field text-sm w-full"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={saveSlaConfig}
                className="btn-primary px-6 py-2 text-xs font-bold"
              >
                Save SLA Thresholds
              </button>
            </div>
          </motion.div>
        )}
      </div>

      {/* ASSIGNMENT MODAL */}
      <AnimatePresence>
        {showAssignmentModal && selectedComplaint && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Assign Eligible Field Worker</h3>
                  <p className="text-xs text-slate-500">
                    Jurisdiction Check: {selectedComplaint.district || selectedComplaint.city}, {selectedComplaint.state}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAssignmentModal(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                >
                  <X size={18} />
                </button>
              </div>

              {eligibleLoading ? (
                <div className="py-12 text-center text-slate-500">
                  <Loader2 className="mx-auto animate-spin mb-2" size={24} />
                  Auditing eligible workers in same district and department...
                </div>
              ) : eligibleWorkers.length === 0 ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900 space-y-2">
                  <div className="flex items-center gap-2 font-bold">
                    <AlertTriangle className="text-rose-600" size={16} />
                    <span>No eligible worker found for this complaint jurisdiction.</span>
                  </div>
                  <p>
                    Workers must match the complaint&apos;s state ({selectedComplaint.state}), district ({selectedComplaint.district || selectedComplaint.city}), and department.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-slate-700">
                    {eligibleWorkers.length} worker(s) verified in same district & department:
                  </p>
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {eligibleWorkers.map((w) => {
                      const isChosen = (selectedWorker?.worker_uid || selectedWorker?._id) === (w.worker_uid || w._id);
                      return (
                        <div
                          key={w.worker_uid || w._id}
                          onClick={() => setSelectedWorker(w)}
                          className={`p-3 rounded-xl border cursor-pointer transition flex items-center justify-between ${
                            isChosen
                              ? "border-blue-600 bg-blue-50/70 ring-1 ring-blue-600"
                              : "border-slate-200 hover:bg-slate-50"
                          }`}
                        >
                          <div>
                            <p className="text-xs font-bold text-slate-900">{w.name}</p>
                            <p className="text-[11px] text-slate-500">{w.department} &bull; {w.email}</p>
                            <p className="text-[10px] text-slate-400">{w.city || w.ward}, {w.state}</p>
                          </div>
                          <div className="text-right">
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                              Active Tasks: {w.active_tasks || 0}
                            </span>
                            {w.distance_km !== undefined && (
                              <p className="text-[10px] text-blue-700 font-bold mt-1">
                                {w.distance_km} km away
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAssignmentModal(false)}
                  className="btn-secondary px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!selectedWorker}
                  onClick={() => handleAssignWorker(selectedComplaint._id, selectedWorker.worker_uid || selectedWorker._id)}
                  className="btn-primary px-6 py-2 text-xs font-bold disabled:opacity-50"
                >
                  Confirm Assignment
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* AUDIT WORKER PROOF MODAL */}
      <AnimatePresence>
        {selectedAudit && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h3 className="text-base font-bold text-slate-900">Audit Field Resolution Proof</h3>
                <button
                  type="button"
                  onClick={() => setSelectedAudit(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Photo Comparison */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="font-bold text-slate-500 block mb-1">Citizen Original Photo</span>
                  {selectedAudit.proof_image_url ? (
                    <img
                      src={selectedAudit.proof_image_url}
                      alt="Citizen Evidence"
                      className="h-36 w-full rounded-lg object-cover border border-slate-200"
                    />
                  ) : (
                    <div className="h-36 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400">
                      No Photo
                    </div>
                  )}
                </div>
                <div>
                  <span className="font-bold text-emerald-700 block mb-1">Worker Fixed Photo</span>
                  {selectedAudit.worker_proof_image_url ? (
                    <img
                      src={selectedAudit.worker_proof_image_url}
                      alt="Worker Resolution"
                      className="h-36 w-full rounded-lg object-cover border border-emerald-300"
                    />
                  ) : (
                    <div className="h-36 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400">
                      No Photo
                    </div>
                  )}
                </div>
              </div>

              {/* Worker Note */}
              {selectedAudit.worker_note && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                  <span className="font-bold text-slate-700">Worker Field Notes:</span>
                  <p className="mt-0.5 text-slate-600">{selectedAudit.worker_note}</p>
                </div>
              )}

              {/* Authority Notes */}
              <div className="space-y-3 pt-2">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                    Audit Note for Worker (Mandatory)
                  </label>
                  <textarea
                    value={adminResponseToWorker}
                    onChange={(e) => setAdminResponseToWorker(e.target.value)}
                    rows={2}
                    className="input-field text-xs w-full"
                    placeholder="Enter audit review note..."
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                    Resolution Message for Citizen
                  </label>
                  <textarea
                    value={adminResponseToCitizen}
                    onChange={(e) => setAdminResponseToCitizen(e.target.value)}
                    rows={2}
                    className="input-field text-xs w-full"
                    placeholder="Message displayed to citizen upon ticket completion..."
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleAuditSolution(selectedAudit._id, false)}
                  className="btn-secondary text-rose-700 border-rose-200 hover:bg-rose-50 px-4 py-2 text-xs font-bold"
                >
                  Reject & Reopen
                </button>
                <button
                  type="button"
                  onClick={() => handleAuditSolution(selectedAudit._id, true)}
                  className="btn-primary bg-emerald-600 hover:bg-emerald-700 px-6 py-2 text-xs font-bold"
                >
                  Approve & Resolve Ticket
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Reusable Complaints Table for Admin Sections
function ComplaintsTable({ complaints, onVerify, onAssign, onAudit }) {
  if (complaints.length === 0) {
    return (
      <div className="p-8 text-center text-xs text-slate-500">
        No complaints in this queue.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs min-w-[850px]">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase text-slate-600">
            <th className="p-3">ID</th>
            <th className="p-3">Department & Type</th>
            <th className="p-3">Location</th>
            <th className="p-3">Priority</th>
            <th className="p-3">Status</th>
            <th className="p-3">Assigned Staff</th>
            <th className="p-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {complaints.map((c) => {
            const title = c.title || c.complaint_type || c.category || "Complaint";
            const locationText = [c.district || c.city, c.state].filter(Boolean).join(", ");
            return (
              <tr key={c._id} className="hover:bg-slate-50">
                <td className="p-3 font-mono text-[10px] text-slate-400">{c._id?.slice(-6)}</td>
                <td className="p-3">
                  <p className="font-bold text-slate-900 leading-snug line-clamp-1">{title}</p>
                  <span className="text-[10px] text-slate-500">{c.category}</span>
                </td>
                <td className="p-3 text-slate-600">
                  <span className="flex items-center gap-1">
                    <MapPin size={11} className="text-slate-400" />
                    {locationText || "—"}
                  </span>
                </td>
                <td className="p-3">
                  <PriorityBadge priority={c.priority_level} />
                </td>
                <td className="p-3">
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                    {String(c.status || "").replace(/_/g, " ")}
                  </span>
                </td>
                <td className="p-3 text-slate-600">
                  {c.assigned_worker_name || c.assigned_worker_id ? (
                    <span className="font-medium text-slate-800">{c.assigned_worker_name || "Assigned"}</span>
                  ) : (
                    <span className="text-slate-400 italic">Unassigned</span>
                  )}
                </td>
                <td className="p-3 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    {c.status === "PENDING_ADMIN_VERIFY" && (
                      <button
                        type="button"
                        onClick={() => onVerify(c._id)}
                        className="btn-primary bg-indigo-600 hover:bg-indigo-700 px-2.5 py-1 text-[10px] font-bold"
                      >
                        Verify
                      </button>
                    )}

                    {["PENDING_ADMIN_VERIFY", "VERIFIED", "REOPENED"].includes(c.status) && (
                      <button
                        type="button"
                        onClick={() => onAssign(c)}
                        className="btn-primary bg-blue-600 hover:bg-blue-700 px-2.5 py-1 text-[10px] font-bold"
                      >
                        Assign
                      </button>
                    )}

                    {c.status === "WORKER_COMPLETED" && (
                      <button
                        type="button"
                        onClick={() => onAudit(c)}
                        className="btn-primary bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 text-[10px] font-bold"
                      >
                        Audit Proof
                      </button>
                    )}

                    <Link
                      to={`/complaint/${c._id}`}
                      className="btn-secondary px-2 py-1 text-[10px] font-semibold"
                    >
                      Track
                    </Link>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default AdminDashboard;
