import { useState, useEffect, useMemo, Fragment } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "react-toastify";
import { Link, useSearchParams } from "react-router-dom";
import { 
  TrendingUp, AlertCircle, CheckCircle, Activity, PlusCircle, Clock, Star, 
  Search, Filter, MapPin, Building2, User, Settings, ShieldCheck, HelpCircle, 
  ChevronRight, Calendar, ArrowUpRight, RefreshCcw, Sun, Moon, Save
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { api } from "../utils/api";
import { fetchUserComplaints, getCitizenUid } from "../services/complaintService";
import { getStatusColor, getPriorityColor } from "../data/categoryMapping";
import { DEPARTMENTS_CATALOG } from "../data/departmentsCatalog";
import { INDIAN_STATES_WITH_DISTRICTS, getDistrictsForState } from "../data/indianStatesDistricts";

const PENDING_STATUSES = ["PENDING_ADMIN_VERIFY", "VERIFIED", "SUBMITTED"];
const PROCESSING_STATUSES = ["ASSIGNED_TO_WORKER", "IN_PROGRESS", "WORKER_COMPLETED", "REOPENED"];
const COMPLETED_STATUSES = ["RESOLVED"];

export default function PublicDashboard() {
  const { user, updateUser, applyTheme } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "overview";
  const setActiveTab = (tab) => setSearchParams({ tab });
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  // Profile Form State
  const [profileForm, setProfileForm] = useState({
    name: "",
    phone: "",
    street: "",
    address: "",
    village: "",
    state: "",
    district: "",
    city: "",
    ward: "",
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [activeTheme, setActiveTheme] = useState(() => localStorage.getItem("smartgov_theme") || user?.settings?.theme || "light");

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || "",
        phone: user.phone || "",
        street: user.street || "",
        address: user.address || "",
        village: user.village || "",
        state: user.state || "",
        district: user.district || "",
        city: user.city || "",
        ward: user.ward || "",
      });
      if (user.settings?.theme) {
        setActiveTheme(user.settings.theme);
      }
    }
  }, [user]);

  // Filters for My Complaints tab
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [stateFilter, setStateFilter] = useState("ALL");
  const [districtFilter, setDistrictFilter] = useState("ALL");

  // Feedback Modal State
  const [selectedFeedback, setSelectedFeedback] = useState(null);
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackSolved, setFeedbackSolved] = useState(true);
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  // Settings State
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [smsNotifications, setSmsNotifications] = useState(false);

  const handleSaveProfile = async (e) => {
    e?.preventDefault?.();
    const uid = getCitizenUid(user);
    if (!uid) return;
    setProfileSaving(true);
    try {
      const res = await api.put(`/auth/profile/${uid}`, profileForm);
      if (res.data?.user) {
        updateUser(res.data.user);
      } else {
        updateUser(profileForm);
      }
      toast.success("Citizen profile updated successfully.");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to update profile.");
    } finally {
      setProfileSaving(false);
    }
  };

  const handleToggleTheme = async (newTheme) => {
    setActiveTheme(newTheme);
    applyTheme(newTheme);
    const uid = getCitizenUid(user);
    if (uid) {
      try {
        await api.put(`/auth/settings/${uid}`, { theme: newTheme });
        updateUser({ settings: { theme: newTheme } });
      } catch {
        // saved locally
      }
    }
    toast.success(`Theme set to ${newTheme} mode.`);
  };

  const fetchComplaints = async () => {
    try {
      setLoading(true);
      const uid = getCitizenUid(user);
      if (!uid) {
        setComplaints([]);
        return;
      }
      const sorted = await fetchUserComplaints(uid);
      sorted.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      setComplaints(sorted);
    } catch {
      toast.error("Failed to fetch complaints.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchComplaints();
  }, [user]);

  // Derived Stats
  const stats = useMemo(() => {
    const total = complaints.length;
    const pending = complaints.filter((c) => PENDING_STATUSES.includes(c.status)).length;
    const processing = complaints.filter((c) => PROCESSING_STATUSES.includes(c.status)).length;
    const completed = complaints.filter((c) => COMPLETED_STATUSES.includes(c.status)).length;
    const highPriority = complaints.filter((c) => ["Critical", "High"].includes(c.priority_level)).length;
    return { total, pending, processing, completed, highPriority };
  }, [complaints]);

  // District options based on selected state in filter
  const filterDistricts = useMemo(() => {
    if (stateFilter === "ALL" || !stateFilter) return [];
    return getDistrictsForState(stateFilter) || [];
  }, [stateFilter]);

  // Filtered complaints for My Complaints tab
  const filteredComplaints = useMemo(() => {
    return complaints.filter((c) => {
      // Search
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const titleMatch = (c.title || "").toLowerCase().includes(q);
        const descMatch = (c.description || "").toLowerCase().includes(q);
        const catMatch = (c.category || "").toLowerCase().includes(q);
        const typeMatch = (c.complaint_type || "").toLowerCase().includes(q);
        const idMatch = (c._id || c.id || "").toLowerCase().includes(q);
        if (!titleMatch && !descMatch && !catMatch && !typeMatch && !idMatch) return false;
      }
      // Status
      if (statusFilter !== "ALL") {
        if (statusFilter === "PENDING" && !PENDING_STATUSES.includes(c.status)) return false;
        if (statusFilter === "PROCESSING" && !PROCESSING_STATUSES.includes(c.status)) return false;
        if (statusFilter === "COMPLETED" && !COMPLETED_STATUSES.includes(c.status)) return false;
        if (!["PENDING", "PROCESSING", "COMPLETED"].includes(statusFilter) && c.status !== statusFilter) return false;
      }
      // Priority
      if (priorityFilter !== "ALL" && c.priority_level !== priorityFilter) return false;
      // Department
      if (deptFilter !== "ALL" && c.category !== deptFilter) return false;
      // State
      if (stateFilter !== "ALL" && c.state !== stateFilter) return false;
      // District
      if (districtFilter !== "ALL" && (c.district !== districtFilter && c.city !== districtFilter)) return false;

      return true;
    });
  }, [complaints, searchQuery, statusFilter, priorityFilter, deptFilter, stateFilter, districtFilter]);

  const openFeedback = (complaintId) => {
    setSelectedFeedback(complaintId);
    setFeedbackText("");
    setFeedbackRating(5);
    setFeedbackSolved(true);
  };

  const submitFeedback = async () => {
    if (!feedbackText.trim()) return toast.warn("Please enter a feedback comment.");
    setSubmittingFeedback(true);
    try {
      await api.post("/feedback/complaint", {
        complaint_id: selectedFeedback,
        rating: feedbackRating,
        solved: feedbackSolved,
        comment: feedbackText.trim(),
      });
      toast.success(feedbackSolved ? "Feedback submitted. Thank you for helping improve citizen services!" : "Feedback recorded and flagged for administrative inspection.");
      setSelectedFeedback(null);
      setFeedbackText("");
      fetchComplaints();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to submit feedback.");
    } finally {
      setSubmittingFeedback(false);
    }
  };

  return (
    <Fragment>
      <div className="page-shell theme-public p-3 sm:p-6 min-h-[calc(100vh-4rem)]">
        <div className="mx-auto max-w-6xl space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                  Citizen Portal
                </span>
                <span className="text-xs text-slate-500 font-medium">
                  {user?.email || "Citizen User"}
                </span>
              </div>
              <h1 className="mt-1 text-2xl font-black text-slate-900 tracking-tight sm:text-3xl">
                Welcome, {user?.name?.split(" ")[0] || "Citizen"}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600">
                Track, monitor, and resolve civic grievances across your locality.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={fetchComplaints}
                className="btn-secondary flex items-center gap-1.5 px-3 py-2 text-xs font-semibold"
                title="Refresh Grievances"
              >
                <RefreshCcw size={14} className={loading ? "animate-spin" : ""} />
                Refresh
              </button>
              <Link
                to="/raise-complaint"
                className="btn-primary flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold shadow-md"
              >
                <PlusCircle size={16} /> File New Grievance
              </Link>
            </div>
          </div>

          {/* TAB CONTENT */}

          {/* 1. OVERVIEW TAB */}
          {activeTab === "overview" && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              {/* Stat Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                <div
                  onClick={() => setActiveTab("complaints")}
                  className="surface-card p-4 rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition-all cursor-pointer shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500 uppercase">Total Filed</span>
                    <TrendingUp size={18} className="text-blue-600" />
                  </div>
                  <p className="mt-2 text-2xl sm:text-3xl font-black text-slate-900">{stats.total}</p>
                  <p className="mt-1 text-[11px] text-slate-500">All submissions</p>
                </div>

                <div
                  onClick={() => setActiveTab("processing")}
                  className="surface-card p-4 rounded-2xl border border-amber-200 bg-amber-50/50 hover:border-amber-300 transition-all cursor-pointer shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-800 uppercase">In Processing</span>
                    <Activity size={18} className="text-amber-600" />
                  </div>
                  <p className="mt-2 text-2xl sm:text-3xl font-black text-amber-900">{stats.processing}</p>
                  <p className="mt-1 text-[11px] text-amber-700">Assigned / In field</p>
                </div>

                <div
                  onClick={() => setActiveTab("completed")}
                  className="surface-card p-4 rounded-2xl border border-emerald-200 bg-emerald-50/50 hover:border-emerald-300 transition-all cursor-pointer shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-800 uppercase">Completed</span>
                    <CheckCircle size={18} className="text-emerald-600" />
                  </div>
                  <p className="mt-2 text-2xl sm:text-3xl font-black text-emerald-900">{stats.completed}</p>
                  <p className="mt-1 text-[11px] text-emerald-700">Verified & resolved</p>
                </div>

                <div className="surface-card p-4 rounded-2xl border border-rose-200 bg-rose-50/50 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-rose-800 uppercase">High/Critical</span>
                    <Clock size={18} className="text-rose-600" />
                  </div>
                  <p className="mt-2 text-2xl sm:text-3xl font-black text-rose-900">{stats.highPriority}</p>
                  <p className="mt-1 text-[11px] text-rose-700">Urgent attention</p>
                </div>
              </div>

              {/* Quick Action Banner */}
              <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-teal-50 to-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-emerald-950">Notice a problem in your neighborhood?</h3>
                  <p className="text-xs text-emerald-800">
                    Snap a photo with verified GPS location. Our AI automatically assigns urgency and dispatches the local authority.
                  </p>
                </div>
                <Link
                  to="/raise-complaint"
                  className="btn-primary shrink-0 flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold shadow"
                >
                  File Complaint Now <ArrowUpRight size={15} />
                </Link>
              </div>

              {/* Recent Complaints Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                    Recent Submissions
                  </h2>
                  {complaints.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("complaints")}
                      className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
                    >
                      View All ({complaints.length}) <ChevronRight size={14} />
                    </button>
                  )}
                </div>

                {complaints.length === 0 ? (
                  <div className="surface-card p-8 text-center rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <AlertCircle className="mx-auto mb-2 text-slate-400" size={32} />
                    <p className="text-sm font-bold text-slate-800">No complaints filed yet</p>
                    <p className="text-xs text-slate-500 mt-1">
                      When you report an issue, track its journey from filing to field repair here.
                    </p>
                    <Link
                      to="/raise-complaint"
                      className="btn-primary mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold"
                    >
                      <PlusCircle size={14} /> File First Complaint
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {complaints.slice(0, 4).map((c) => (
                      <ComplaintCard key={c._id || c.id} complaint={c} onOpenFeedback={openFeedback} />
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* 2. MY COMPLAINTS TAB (WITH COMPREHENSIVE FILTER BAR) */}
          {activeTab === "complaints" && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              {/* Comprehensive Filter Bar */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  {/* Search query */}
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                    <input
                      type="text"
                      placeholder="Search complaints by title, description, department, or ID..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="input-field pl-9 py-2 text-xs w-full"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setStatusFilter("ALL");
                        setPriorityFilter("ALL");
                        setDeptFilter("ALL");
                        setStateFilter("ALL");
                        setDistrictFilter("ALL");
                      }}
                      className="btn-secondary px-3 py-2 text-xs font-semibold"
                    >
                      Clear Filters
                    </button>
                  </div>
                </div>

                {/* Filter Dropdowns Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 border-t border-slate-100">
                  {/* Status Filter */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Status</label>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="input-field py-1 text-xs w-full"
                    >
                      <option value="ALL">All Statuses</option>
                      <option value="PENDING">Pending Verification</option>
                      <option value="PROCESSING">In Processing</option>
                      <option value="ASSIGNED_TO_WORKER">Assigned to Worker</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="WORKER_COMPLETED">Worker Completed</option>
                      <option value="COMPLETED">Resolved</option>
                      <option value="REOPENED">Reopened</option>
                    </select>
                  </div>

                  {/* Priority Filter */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">AI Priority</label>
                    <select
                      value={priorityFilter}
                      onChange={(e) => setPriorityFilter(e.target.value)}
                      className="input-field py-1 text-xs w-full"
                    >
                      <option value="ALL">All Priorities</option>
                      <option value="Critical">Critical</option>
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>

                  {/* Department Filter */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Department</label>
                    <select
                      value={deptFilter}
                      onChange={(e) => setDeptFilter(e.target.value)}
                      className="input-field py-1 text-xs w-full"
                    >
                      <option value="ALL">All Departments</option>
                      {DEPARTMENTS_CATALOG.map((dept) => (
                        <option key={dept.code} value={dept.name}>
                          {dept.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* State Filter */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">State</label>
                    <select
                      value={stateFilter}
                      onChange={(e) => {
                        setStateFilter(e.target.value);
                        setDistrictFilter("ALL");
                      }}
                      className="input-field py-1 text-xs w-full"
                    >
                      <option value="ALL">All States</option>
                      {Object.keys(INDIAN_STATES_WITH_DISTRICTS).sort().map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* District Filter */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">District</label>
                    <select
                      value={districtFilter}
                      disabled={stateFilter === "ALL"}
                      onChange={(e) => setDistrictFilter(e.target.value)}
                      className="input-field py-1 text-xs w-full disabled:bg-slate-100 disabled:cursor-not-allowed"
                    >
                      <option value="ALL">All Districts</option>
                      {filterDistricts.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Complaints List Result */}
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-semibold text-slate-600">
                  Showing {filteredComplaints.length} of {complaints.length} complaints
                </span>
              </div>

              {filteredComplaints.length === 0 ? (
                <div className="surface-card p-8 text-center rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <Filter className="mx-auto mb-2 text-slate-400" size={32} />
                  <p className="text-sm font-bold text-slate-800">No complaints match your filters</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Try adjusting or clearing your search keywords and dropdown filters.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredComplaints.map((c) => (
                    <ComplaintCard key={c._id || c.id} complaint={c} onOpenFeedback={openFeedback} />
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* 3. PROCESSING TAB */}
          {activeTab === "processing" && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <div className="border-b border-slate-200 pb-2">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                  Active Complaints Under Processing
                </h2>
                <p className="text-xs text-slate-500">
                  Complaints currently assigned to workers, under field repair, or awaiting final verification.
                </p>
              </div>

              {complaints.filter((c) => PROCESSING_STATUSES.includes(c.status)).length === 0 ? (
                <div className="surface-card p-8 text-center rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <Activity className="mx-auto mb-2 text-emerald-500" size={32} />
                  <p className="text-sm font-bold text-slate-800">No active complaints under processing</p>
                  <p className="text-xs text-slate-500 mt-1">
                    All your previous complaints have been either resolved or are awaiting initial admin verification.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {complaints
                    .filter((c) => PROCESSING_STATUSES.includes(c.status))
                    .map((c) => (
                      <ComplaintCard key={c._id || c.id} complaint={c} onOpenFeedback={openFeedback} />
                    ))}
                </div>
              )}
            </motion.div>
          )}

          {/* 4. COMPLETED TAB */}
          {activeTab === "completed" && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <div className="border-b border-slate-200 pb-2">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                  Resolved & Completed Grievances
                </h2>
                <p className="text-xs text-slate-500">
                  Issues verified by department officials and completed. You can leave ratings & feedback.
                </p>
              </div>

              {complaints.filter((c) => COMPLETED_STATUSES.includes(c.status)).length === 0 ? (
                <div className="surface-card p-8 text-center rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <CheckCircle className="mx-auto mb-2 text-slate-400" size={32} />
                  <p className="text-sm font-bold text-slate-800">No completed complaints yet</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Once field workers resolve your reported issue and admin verifies it, it appears here.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {complaints
                    .filter((c) => COMPLETED_STATUSES.includes(c.status))
                    .map((c) => (
                      <ComplaintCard key={c._id || c.id} complaint={c} onOpenFeedback={openFeedback} />
                    ))}
                </div>
              )}
            </motion.div>
          )}

          {/* 5. PROFILE TAB */}
          {activeTab === "profile" && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <div className="surface-card p-6 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-4">
                    <div className="h-16 w-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-black text-2xl shadow-inner">
                      {profileForm.name?.[0]?.toUpperCase() || user?.name?.[0]?.toUpperCase() || "U"}
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">{profileForm.name || user?.name || "Citizen User"}</h2>
                      <p className="text-xs text-slate-500">{user?.email}</p>
                      <span className="inline-block mt-1 rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        Verified Citizen Account
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveProfile}
                    disabled={profileSaving}
                    className="btn-primary flex items-center gap-1.5 px-4 py-2 text-xs font-bold"
                  >
                    <Save size={14} />
                    {profileSaving ? "Saving..." : "Save Profile Changes"}
                  </button>
                </div>

                {/* Profile Form */}
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Full Name</label>
                      <input
                        type="text"
                        value={profileForm.name}
                        onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                        placeholder="Enter full name"
                        className="input-field text-xs w-full"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Email (Read Only)</label>
                      <input
                        type="email"
                        value={user?.email || ""}
                        disabled
                        className="input-field text-xs w-full bg-slate-100 text-slate-500 cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Phone Number</label>
                      <input
                        type="tel"
                        value={profileForm.phone}
                        onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                        placeholder="10-digit mobile number"
                        className="input-field text-xs w-full"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-600 mb-1">State</label>
                      <select
                        value={profileForm.state}
                        onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value, district: "" })}
                        className="input-field text-xs w-full"
                      >
                        <option value="">Select State</option>
                        {Object.keys(INDIAN_STATES_WITH_DISTRICTS).map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-600 mb-1">District</label>
                      <select
                        value={profileForm.district}
                        onChange={(e) => setProfileForm({ ...profileForm, district: e.target.value })}
                        className="input-field text-xs w-full"
                      >
                        <option value="">Select District</option>
                        {(profileForm.state ? getDistrictsForState(profileForm.state) : []).map((d) => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-600 mb-1">City / Town</label>
                      <input
                        type="text"
                        value={profileForm.city}
                        onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                        placeholder="e.g. Hyderabad"
                        className="input-field text-xs w-full"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Ward / Zone</label>
                      <input
                        type="text"
                        value={profileForm.ward}
                        onChange={(e) => setProfileForm({ ...profileForm, ward: e.target.value })}
                        placeholder="Ward or Zone number"
                        className="input-field text-xs w-full"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Village (if rural)</label>
                      <input
                        type="text"
                        value={profileForm.village}
                        onChange={(e) => setProfileForm({ ...profileForm, village: e.target.value })}
                        placeholder="Village name"
                        className="input-field text-xs w-full"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Street / Residential Address</label>
                    <textarea
                      rows={2}
                      value={profileForm.address || profileForm.street}
                      onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value, street: e.target.value })}
                      placeholder="Door number, street name, landmarks..."
                      className="input-field text-xs w-full"
                    />
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={profileSaving}
                      className="btn-primary flex items-center gap-1.5 px-6 py-2.5 text-xs font-bold shadow"
                    >
                      <Save size={14} />
                      {profileSaving ? "Saving..." : "Save Profile Details"}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}

          {/* 6. SETTINGS TAB */}
          {activeTab === "settings" && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <div className="surface-card p-6 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h2 className="text-base font-bold text-slate-900">Portal & Appearance Preferences</h2>
                  <p className="text-xs text-slate-500">
                    Customize your display theme, alert methods, and account notifications.
                  </p>
                </div>

                {/* Theme Selector (Light Mode default / Dark Mode) */}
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
                      onClick={() => handleToggleTheme("light")}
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
                      onClick={() => handleToggleTheme("dark")}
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

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50">
                    <div>
                      <p className="text-xs font-bold text-slate-800">Email Status Alerts</p>
                      <p className="text-[11px] text-slate-500">
                        Receive instant emails when a worker is dispatched or your complaint status changes.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={emailNotifications}
                      onChange={(e) => {
                        setEmailNotifications(e.target.checked);
                        toast.success("Notification preferences updated.");
                      }}
                      className="h-4 w-4 rounded text-emerald-600 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50">
                    <div>
                      <p className="text-xs font-bold text-slate-800">SMS Notifications</p>
                      <p className="text-[11px] text-slate-500">
                        Receive SMS alert updates for critical high-priority complaints.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={smsNotifications}
                      onChange={(e) => {
                        setSmsNotifications(e.target.checked);
                        toast.success("SMS alert preference updated.");
                      }}
                      className="h-4 w-4 rounded text-emerald-600 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    Having technical difficulties with the portal?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const btn = document.getElementById("report-issue-nav-btn");
                      if (btn) btn.click();
                      else toast.info("Click 'Help / Report Issue' in the top navigation bar.");
                    }}
                    className="btn-secondary text-xs font-semibold px-3 py-1.5"
                  >
                    Report Website Issue
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* FEEDBACK & RATING MODAL */}
      <AnimatePresence>
        {selectedFeedback && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4"
            >
              <div className="border-b border-slate-100 pb-2">
                <h3 className="text-base font-bold text-slate-900">Rate Resolution Experience</h3>
                <p className="text-xs text-slate-500">
                  Has your complaint been resolved satisfactorily by the field team?
                </p>
              </div>

              {/* Solved / Unsolved Toggle */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFeedbackSolved(true)}
                  className={`py-2 rounded-xl text-xs font-bold border transition ${
                    feedbackSolved
                      ? "border-emerald-600 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/20"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  ✓ Issue Resolved
                </button>
                <button
                  type="button"
                  onClick={() => setFeedbackSolved(false)}
                  className={`py-2 rounded-xl text-xs font-bold border transition ${
                    !feedbackSolved
                      ? "border-rose-600 bg-rose-50 text-rose-900 ring-2 ring-rose-500/20"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  ✗ Still an Issue
                </button>
              </div>

              {/* Star Rating */}
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1.5">
                  Rating (1 to 5 Stars)
                </label>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setFeedbackRating(star)}
                      className="p-1 hover:scale-110 transition cursor-pointer"
                    >
                      <Star
                        size={24}
                        className={
                          star <= feedbackRating
                            ? "fill-amber-400 text-amber-500"
                            : "text-slate-200"
                        }
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-bold text-slate-700">{feedbackRating} / 5</span>
                </div>
              </div>

              {/* Feedback Comment */}
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1.5">
                  Comments & Feedback <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  rows={3}
                  className="input-field text-xs w-full"
                  placeholder={
                    feedbackSolved
                      ? "Describe your experience with the resolution..."
                      : "Explain what remains incomplete so that administrators can take action..."
                  }
                />
              </div>

              {/* Modal Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={submittingFeedback}
                  onClick={() => setSelectedFeedback(null)}
                  className="btn-secondary px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={submittingFeedback || !feedbackText.trim()}
                  onClick={submitFeedback}
                  className="btn-primary px-5 py-2 text-xs font-bold disabled:opacity-50"
                >
                  {submittingFeedback ? "Submitting..." : "Submit Review"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Fragment>
  );
}

// Subcomponent: Complaint Card with backward-compatibility for old schema
function ComplaintCard({ complaint, onOpenFeedback }) {
  const c = complaint;
  const isResolved = c.status === "RESOLVED";
  const title = c.title || c.complaint_type || c.category || "Complaint";
  const department = c.category || "General Department";
  const locationText = [c.locality || c.village, c.district || c.city, c.state].filter(Boolean).join(", ") || "—";

  return (
    <div className="surface-card p-4 rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition-all shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900 line-clamp-1">{title}</h3>
            {c.complaint_type && c.complaint_type !== title && (
              <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 border border-emerald-100">
                {c.complaint_type}
              </span>
            )}
            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
              {department}
            </span>
          </div>

          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{c.description}</p>

          {/* Badges & Meta */}
          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
            {/* Priority */}
            <span className={`rounded-md border px-2 py-0.5 font-bold ${getPriorityColor(c.priority_level)}`}>
              {c.priority_level || "Normal"} Priority
            </span>

            {/* Status */}
            <span className={`rounded-md border px-2 py-0.5 font-bold ${getStatusColor(c.status)}`}>
              {String(c.status || "SUBMITTED").replace(/_/g, " ")}
            </span>

            {/* Location */}
            <span className="flex items-center gap-1 text-slate-500 font-medium">
              <MapPin size={12} className="text-slate-400" />
              {locationText}
            </span>

            {/* Date */}
            <span className="flex items-center gap-1 text-slate-400">
              <Calendar size={12} />
              {c.created_at ? new Date(c.created_at).toLocaleDateString() : "Recent"}
            </span>
          </div>

          {/* Admin response message */}
          {c.admin_response_message && (
            <div className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50/60 p-2.5 text-xs text-emerald-950">
              <span className="font-bold text-emerald-900 block">Authority Response:</span>
              <p className="mt-0.5">{c.admin_response_message}</p>
            </div>
          )}

          {/* Worker proof status notice */}
          {c.status === "WORKER_COMPLETED" && (
            <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50/70 p-2 text-xs text-amber-900 flex items-center gap-1.5">
              <Activity size={14} className="text-amber-700 shrink-0" />
              <span>Worker has submitted field resolution proof. Awaiting final administrative signoff.</span>
            </div>
          )}

          {/* Feedback details if already reviewed */}
          {c.feedback && (
            <div className="mt-2 flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50/70 p-2 text-xs text-blue-950">
              <Star size={14} className="text-amber-500 fill-amber-500" />
              <span className="font-bold">{c.feedback.rating}/5 Stars:</span>
              <span className="text-blue-900 italic">&ldquo;{c.feedback.comment}&rdquo;</span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0 pt-2 sm:pt-0">
          <Link
            to={`/complaint/${c._id || c.id}`}
            className="btn-secondary flex items-center gap-1 px-3 py-1.5 text-xs font-semibold"
          >
            Track Status <ChevronRight size={14} />
          </Link>

          {isResolved && !c.feedback && (
            <button
              type="button"
              onClick={() => onOpenFeedback(c._id || c.id)}
              className="btn-primary flex items-center gap-1 px-3 py-1.5 text-xs font-bold"
            >
              <Star size={12} /> Leave Feedback
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
