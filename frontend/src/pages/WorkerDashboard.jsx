import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../utils/api";
import { 
  ClipboardList, MapPin, CheckCircle, AlertCircle, Loader2, Clock, 
  Navigation, User, Settings, Activity, ShieldCheck, RefreshCcw, 
  Check, ArrowRight, Camera, FileText, Save, Sun, Moon
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "react-toastify";
import GPSCamera from "../components/GPSCamera";
import { getStatusColor, getPriorityColor } from "../data/categoryMapping";
import { INDIAN_STATES_WITH_DISTRICTS, getDistrictsForState } from "../data/indianStatesDistricts";
import { DEPARTMENTS_CATALOG } from "../data/departmentsCatalog";

export default function WorkerDashboard() {
  const { user, updateUser, applyTheme } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "overview";
  const setActiveTab = (tab) => setSearchParams({ tab });
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [available, setAvailable] = useState(user?.available ?? true);

  // Worker Profile Form State
  const [workerProfileForm, setWorkerProfileForm] = useState({
    name: "",
    phone: "",
    state: "",
    district: "",
    city: "",
    village: "",
    ward: "",
    street: "",
    address: "",
    service_area: "",
    department: "",
    custom_department: "",
    available: true,
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [activeTheme, setActiveTheme] = useState(() => localStorage.getItem("smartgov_theme") || user?.settings?.theme || "light");

  useEffect(() => {
    if (user) {
      setWorkerProfileForm({
        name: user.name || "",
        phone: user.phone || "",
        state: user.state || "",
        district: user.district || "",
        city: user.city || "",
        village: user.village || "",
        ward: user.ward || "",
        street: user.street || "",
        address: user.address || "",
        service_area: user.service_area || "",
        department: user.department || "",
        custom_department: user.custom_department || "",
        available: user.available !== undefined ? user.available : true,
      });
      setAvailable(user.available !== undefined ? user.available : true);
      if (user.settings?.theme) {
        setActiveTheme(user.settings.theme);
      }
    }
  }, [user]);

  const handleSaveWorkerProfile = async (e) => {
    e?.preventDefault?.();
    setProfileSaving(true);
    try {
      const res = await api.put("/workers/profile", workerProfileForm);
      if (res.data) {
        updateUser(res.data);
      }
      toast.success("Worker profile and service parameters updated.");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to update worker profile.");
    } finally {
      setProfileSaving(false);
    }
  };

  const handleToggleTheme = async (newTheme) => {
    setActiveTheme(newTheme);
    applyTheme(newTheme);
    try {
      await api.put("/workers/settings", { theme: newTheme });
      updateUser({ settings: { theme: newTheme } });
    } catch {
      // kept in localStorage
    }
    toast.success(`Theme set to ${newTheme} mode.`);
  };

  // Resolution Modal State
  const [solvingId, setSolvingId] = useState(null);
  const [proof, setProof] = useState({ image: "", lat: null, lng: null, note: "" });
  const [submitting, setSubmitting] = useState(false);

  const fetchTasks = async () => {
    if (!user) return;
    try {
      setLoading(true);
      const res = await api.get("/workers/tasks");
      const priorityWeight = { Critical: 4, High: 3, Medium: 2, Low: 1 };
      const list = (res.data || []).sort((a, b) => {
        const pDiff = (priorityWeight[b.priority_level] || 0) - (priorityWeight[a.priority_level] || 0);
        if (pDiff !== 0) return pDiff;
        return new Date(b.created_at) - new Date(a.created_at);
      });
      setComplaints(list);
    } catch {
      toast.error("Failed to load assigned tasks.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [user]);

  const toggleAvailability = async () => {
    const nextState = !available;
    try {
      await api.put("/worker-auth/availability", { available: nextState });
      setAvailable(nextState);
      toast.success(`Duty status updated: ${nextState ? "Available for Dispatch" : "Off-Duty / Unavailable"}`);
    } catch {
      toast.error("Failed to update availability status.");
    }
  };

  const markInProgress = async (id) => {
    try {
      await api.put(`/workers/mark-in-progress/${id}`);
      toast.success("Task marked In Progress. Proceed to site.");
      fetchTasks();
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Update failed.");
    }
  };

  const submitProof = async () => {
    if (!proof.image || !proof.lat) return toast.error("GPS photo proof is required.");
    setSubmitting(true);
    try {
      await api.put(`/workers/upload-proof/${solvingId}`, {
        status: "WORKER_COMPLETED",
        worker_proof_image_url: proof.image,
        worker_gps_lat: proof.lat,
        worker_gps_long: proof.lng,
        worker_note: proof.note,
      });
      toast.success("Resolution proof submitted to admin for audit verification!");
      setSolvingId(null);
      setProof({ image: "", lat: null, lng: null, note: "" });
      fetchTasks();
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  // Grouped lists
  const assignedList = useMemo(
    () => complaints.filter((c) => ["ASSIGNED_TO_WORKER", "REOPENED"].includes(c.status)),
    [complaints]
  );
  const inProgressList = useMemo(
    () => complaints.filter((c) => c.status === "IN_PROGRESS"),
    [complaints]
  );
  const completedList = useMemo(
    () => complaints.filter((c) => ["WORKER_COMPLETED", "RESOLVED"].includes(c.status)),
    [complaints]
  );

  return (
    <div className="page-shell theme-public p-3 sm:p-6 min-h-[calc(100vh-4rem)]">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Worker Header Card */}
        <div className="surface-card p-5 rounded-2xl border border-slate-200 bg-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800">
                Department Field Staff
              </span>
              <span className="text-xs text-slate-500 font-medium">
                {user?.department || "Public Works"} &bull; {user?.city || user?.ward || "Local Ward"}
              </span>
            </div>
            <h1 className="mt-1 text-2xl font-black text-slate-900 tracking-tight sm:text-3xl">
              {user?.name || "Field Worker"}
            </h1>
            <p className="text-xs text-slate-600">
              {user?.email} {user?.phone ? `&bull; ${user.phone}` : ""}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={fetchTasks}
              className="btn-secondary flex items-center gap-1.5 px-3 py-2 text-xs font-semibold"
              title="Refresh Tasks"
            >
              <RefreshCcw size={14} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>

            {/* Availability Toggle Button */}
            <button
              type="button"
              onClick={toggleAvailability}
              className={`cursor-pointer px-4 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-2 shadow-sm ${
                available
                  ? "bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100"
                  : "bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <span
                className={`inline-block h-2.5 w-2.5 rounded-full ${
                  available ? "bg-emerald-600 animate-pulse" : "bg-slate-400"
                }`}
              />
              {available ? "Available for Dispatch" : "Off-Duty / Unavailable"}
            </button>
          </div>
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === "overview" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              <div
                onClick={() => setActiveTab("assigned")}
                className="surface-card p-4 rounded-2xl border border-amber-200 bg-amber-50/60 cursor-pointer hover:border-amber-300 transition shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-800 uppercase">Assigned</span>
                  <ClipboardList size={18} className="text-amber-600" />
                </div>
                <p className="mt-2 text-3xl font-black text-amber-900">{assignedList.length}</p>
                <p className="mt-1 text-[11px] text-amber-700">Awaiting start</p>
              </div>

              <div
                onClick={() => setActiveTab("inprogress")}
                className="surface-card p-4 rounded-2xl border border-cyan-200 bg-cyan-50/60 cursor-pointer hover:border-cyan-300 transition shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-cyan-800 uppercase">In Progress</span>
                  <Clock size={18} className="text-cyan-600" />
                </div>
                <p className="mt-2 text-3xl font-black text-cyan-900">{inProgressList.length}</p>
                <p className="mt-1 text-[11px] text-cyan-700">Under resolution</p>
              </div>

              <div
                onClick={() => setActiveTab("completed")}
                className="surface-card p-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 cursor-pointer hover:border-emerald-300 transition shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-800 uppercase">Completed</span>
                  <CheckCircle size={18} className="text-emerald-600" />
                </div>
                <p className="mt-2 text-3xl font-black text-emerald-900">{completedList.length}</p>
                <p className="mt-1 text-[11px] text-emerald-700">Submitted & audited</p>
              </div>

              <div className="surface-card p-4 rounded-2xl border border-purple-200 bg-purple-50/60 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-purple-800 uppercase">All-Time Solved</span>
                  <ShieldCheck size={18} className="text-purple-600" />
                </div>
                <p className="mt-2 text-3xl font-black text-purple-900">
                  {user?.complaints_solved || completedList.length}
                </p>
                <p className="mt-1 text-[11px] text-purple-700">Performance score</p>
              </div>
            </div>

            {/* Urgent Priority Tasks Notice */}
            {complaints.filter((c) => c.priority_level === "Critical").length > 0 && (
              <div className="rounded-2xl border border-red-300 bg-red-50/80 p-4 flex items-center justify-between gap-3 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="flex h-3 w-3 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-red-600"></span>
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-red-900">Critical High-Urgency Grievance Assigned</h3>
                    <p className="text-xs text-red-700">
                      You have {complaints.filter((c) => c.priority_level === "Critical").length} critical priority complaint(s) requiring immediate field inspection.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("assigned")}
                  className="btn-primary bg-red-700 hover:bg-red-800 text-white px-4 py-1.5 text-xs font-bold shrink-0"
                >
                  View Tasks
                </button>
              </div>
            )}

            {/* Active Task Queue */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                  Active Mission Queue
                </h2>
                <span className="text-xs text-slate-500 font-medium">
                  {assignedList.length + inProgressList.length} tasks needing action
                </span>
              </div>

              {assignedList.length + inProgressList.length === 0 ? (
                <div className="surface-card p-8 text-center rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <CheckCircle className="mx-auto mb-2 text-emerald-600" size={32} />
                  <p className="text-sm font-bold text-slate-800">No active pending tasks</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Your assigned missions are up to date! New assignments will appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {[...assignedList, ...inProgressList].map((c) => (
                    <WorkerTaskCard
                      key={c._id || c.id}
                      task={c}
                      onStart={() => markInProgress(c._id || c.id)}
                      onSolve={() => {
                        setSolvingId(c._id || c.id);
                        setProof({ image: "", lat: null, lng: null, note: "" });
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* TAB 2: ASSIGNED TASKS */}
        {activeTab === "assigned" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="border-b border-slate-200 pb-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                Assigned Grievances ({assignedList.length})
              </h2>
              <p className="text-xs text-slate-500">
                Assigned to you by administrative routing. Click &ldquo;Start&rdquo; when traveling to site.
              </p>
            </div>

            {assignedList.length === 0 ? (
              <div className="surface-card p-8 text-center rounded-2xl border border-slate-200 bg-white shadow-sm">
                <ClipboardList className="mx-auto mb-2 text-slate-400" size={32} />
                <p className="text-sm font-bold text-slate-800">No tasks currently awaiting start</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {assignedList.map((c) => (
                  <WorkerTaskCard
                    key={c._id || c.id}
                    task={c}
                    onStart={() => markInProgress(c._id || c.id)}
                    onSolve={() => {
                      setSolvingId(c._id || c.id);
                      setProof({ image: "", lat: null, lng: null, note: "" });
                    }}
                  />
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* TAB 3: IN PROGRESS */}
        {activeTab === "inprogress" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="border-b border-slate-200 pb-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                Tasks Currently Underway ({inProgressList.length})
              </h2>
              <p className="text-xs text-slate-500">
                Once field work is complete, take a photo with GPS camera and submit for verification.
              </p>
            </div>

            {inProgressList.length === 0 ? (
              <div className="surface-card p-8 text-center rounded-2xl border border-slate-200 bg-white shadow-sm">
                <Clock className="mx-auto mb-2 text-slate-400" size={32} />
                <p className="text-sm font-bold text-slate-800">No tasks currently in progress</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {inProgressList.map((c) => (
                  <WorkerTaskCard
                    key={c._id || c.id}
                    task={c}
                    onSolve={() => {
                      setSolvingId(c._id || c.id);
                      setProof({ image: "", lat: null, lng: null, note: "" });
                    }}
                  />
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* TAB 4: COMPLETED TASKS */}
        {activeTab === "completed" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="border-b border-slate-200 pb-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                Resolution History & Audited Tasks ({completedList.length})
              </h2>
              <p className="text-xs text-slate-500">
                Missions where proof was submitted or approved by authority.
              </p>
            </div>

            {completedList.length === 0 ? (
              <div className="surface-card p-8 text-center rounded-2xl border border-slate-200 bg-white shadow-sm">
                <CheckCircle className="mx-auto mb-2 text-slate-400" size={32} />
                <p className="text-sm font-bold text-slate-800">No completed tasks recorded yet</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {completedList.map((c) => (
                  <WorkerTaskCard key={c._id || c.id} task={c} isReadOnly />
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* TAB 5: PROFILE */}
        {activeTab === "profile" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="surface-card p-6 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-black text-2xl shadow-inner">
                    {workerProfileForm.name?.[0]?.toUpperCase() || user?.name?.[0]?.toUpperCase() || "W"}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">{workerProfileForm.name || user?.name || "Field Worker"}</h2>
                    <p className="text-xs text-slate-500">{user?.email}</p>
                    <span className="inline-block mt-1 rounded bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800">
                      Field Operative &bull; {workerProfileForm.department || user?.department || "General Public Works"}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSaveWorkerProfile}
                  disabled={profileSaving}
                  className="btn-primary flex items-center gap-1.5 px-4 py-2 text-xs font-bold"
                >
                  <Save size={14} />
                  {profileSaving ? "Saving..." : "Save Worker Profile"}
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleSaveWorkerProfile} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Full Name</label>
                    <input
                      type="text"
                      value={workerProfileForm.name}
                      onChange={(e) => setWorkerProfileForm({ ...workerProfileForm, name: e.target.value })}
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
                      value={workerProfileForm.phone}
                      onChange={(e) => setWorkerProfileForm({ ...workerProfileForm, phone: e.target.value })}
                      className="input-field text-xs w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Assigned Department</label>
                    <select
                      value={workerProfileForm.department}
                      onChange={(e) => setWorkerProfileForm({ ...workerProfileForm, department: e.target.value })}
                      className="input-field text-xs w-full"
                    >
                      <option value="">Select Department</option>
                      {DEPARTMENTS_CATALOG.map((d) => (
                        <option key={d.code} value={d.name}>{d.name}</option>
                      ))}
                      <option value="Other">Other / Custom Department</option>
                    </select>
                  </div>

                  {workerProfileForm.department === "Other" && (
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Custom Department Name</label>
                      <input
                        type="text"
                        value={workerProfileForm.custom_department}
                        onChange={(e) => setWorkerProfileForm({ ...workerProfileForm, custom_department: e.target.value })}
                        placeholder="Enter specific department"
                        className="input-field text-xs w-full"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Duty State</label>
                    <select
                      value={workerProfileForm.state}
                      onChange={(e) => setWorkerProfileForm({ ...workerProfileForm, state: e.target.value, district: "" })}
                      className="input-field text-xs w-full"
                    >
                      <option value="">Select State</option>
                      {Object.keys(INDIAN_STATES_WITH_DISTRICTS).map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Duty District</label>
                    <select
                      value={workerProfileForm.district}
                      onChange={(e) => setWorkerProfileForm({ ...workerProfileForm, district: e.target.value })}
                      className="input-field text-xs w-full"
                    >
                      <option value="">Select District</option>
                      {(workerProfileForm.state ? getDistrictsForState(workerProfileForm.state) : []).map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">City / Municipality</label>
                    <input
                      type="text"
                      value={workerProfileForm.city}
                      onChange={(e) => setWorkerProfileForm({ ...workerProfileForm, city: e.target.value })}
                      className="input-field text-xs w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Ward / Zone Area</label>
                    <input
                      type="text"
                      value={workerProfileForm.ward}
                      onChange={(e) => setWorkerProfileForm({ ...workerProfileForm, ward: e.target.value })}
                      className="input-field text-xs w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Service Area / Cluster</label>
                    <input
                      type="text"
                      value={workerProfileForm.service_area}
                      onChange={(e) => setWorkerProfileForm({ ...workerProfileForm, service_area: e.target.value })}
                      placeholder="e.g. Zone 4 South"
                      className="input-field text-xs w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Village (if rural jurisdiction)</label>
                    <input
                      type="text"
                      value={workerProfileForm.village}
                      onChange={(e) => setWorkerProfileForm({ ...workerProfileForm, village: e.target.value })}
                      className="input-field text-xs w-full"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Office / Base Station Address</label>
                  <textarea
                    rows={2}
                    value={workerProfileForm.address || workerProfileForm.street}
                    onChange={(e) => setWorkerProfileForm({ ...workerProfileForm, address: e.target.value, street: e.target.value })}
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
                    {profileSaving ? "Saving..." : "Save Worker Profile"}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        )}

        {/* TAB 6: SETTINGS */}
        {activeTab === "settings" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="surface-card p-6 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-6">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-900">Worker Settings & Dispatch Preferences</h2>
                <p className="text-xs text-slate-500">
                  Configure your theme, duty availability schedule, and field alert preferences.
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

              {/* Duty Availability Toggle */}
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50">
                  <div>
                    <p className="text-xs font-bold text-slate-800">Duty Availability Toggle</p>
                    <p className="text-[11px] text-slate-500">
                      When turned off, new complaints will not be automatically assigned to you.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={toggleAvailability}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition shadow-sm ${
                      available ? "bg-emerald-600 text-white" : "bg-slate-300 text-slate-700"
                    }`}
                  >
                    {available ? "Active / On Duty" : "Off Duty"}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* RESOLUTION PROOF MODAL */}
      <AnimatePresence>
        {solvingId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Submit Resolution Proof</h3>
                  <p className="text-xs text-slate-500">Capture live GPS photo of completed work.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSolvingId(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  ✕
                </button>
              </div>

              {/* GPS Camera Component */}
              <GPSCamera
                label="GPS Photo Proof after fixing issue (Mandatory)"
                onCapture={({ image, coords }) => {
                  if (!coords) return;
                  setProof((p) => ({ ...p, image, lat: coords.lat, lng: coords.lng }));
                  toast.success("GPS photo recorded successfully!");
                }}
              />

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1.5">
                  Resolution Notes (Optional)
                </label>
                <textarea
                  value={proof.note}
                  onChange={(e) => setProof({ ...proof, note: e.target.value })}
                  rows={2}
                  className="input-field text-xs w-full"
                  placeholder="Describe the repair work conducted (e.g. 'Replaced transformer fuse', 'Pothole patched with bitumen')..."
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setSolvingId(null)}
                  className="btn-secondary px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={submitting || !proof.image}
                  onClick={submitProof}
                  className="btn-primary px-5 py-2 text-xs font-bold disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="animate-spin" size={14} /> Submitting...
                    </>
                  ) : (
                    "Submit to Authority"
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Subcomponent: Worker Task Card
function WorkerTaskCard({ task, onStart, onSolve, isReadOnly }) {
  const c = task;
  const title = c.title || c.complaint_type || c.category || "Task";
  const locationText = [c.locality || c.village, c.district || c.city, c.state].filter(Boolean).join(", ") || "—";

  return (
    <div className="surface-card p-4 rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900">{title}</h3>
            {c.complaint_type && c.complaint_type !== title && (
              <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 border border-emerald-100">
                {c.complaint_type}
              </span>
            )}
            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
              {c.category}
            </span>
          </div>

          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{c.description}</p>

          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
            {/* Priority */}
            <span className={`rounded-md border px-2 py-0.5 font-bold ${getPriorityColor(c.priority_level)}`}>
              ⚡ {c.priority_level || "Normal"}
            </span>

            {/* Status */}
            <span className={`rounded-md border px-2 py-0.5 font-bold ${getStatusColor(c.status)}`}>
              {String(c.status || "").replace(/_/g, " ")}
            </span>

            {/* Location */}
            <span className="flex items-center gap-1 text-slate-500 font-medium">
              <MapPin size={12} className="text-slate-400" />
              {locationText}
            </span>

            {/* Date */}
            <span className="flex items-center gap-1 text-slate-400">
              <Clock size={12} />
              {c.created_at ? new Date(c.created_at).toLocaleDateString() : "Recent"}
            </span>
          </div>

          {/* Citizen proof image thumbnail */}
          {c.proof_image_url && (
            <div className="pt-2 flex items-center gap-2">
              <img
                src={c.proof_image_url}
                alt="Citizen Evidence"
                className="h-14 w-14 rounded-lg object-cover border border-slate-200"
              />
              <span className="text-[10px] text-slate-400 font-medium">Original Citizen Photo</span>
            </div>
          )}

          {/* Reopened Admin reason */}
          {c.status === "REOPENED" && c.admin_rejection_reason && (
            <div className="mt-2 rounded-xl border border-red-200 bg-red-50 p-2 text-xs text-red-900">
              <span className="font-bold">Admin Rejection Notice:</span> {c.admin_rejection_reason}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        {!isReadOnly && (
          <div className="flex flex-wrap sm:flex-col items-center sm:items-end gap-2 shrink-0 pt-2 sm:pt-0">
            {c.gps_lat && c.gps_long && (
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${c.gps_lat},${c.gps_long}`}
                target="_blank"
                rel="noreferrer"
                className="btn-primary bg-blue-600 hover:bg-blue-700 flex items-center gap-1 px-3 py-1.5 text-xs font-bold"
              >
                <Navigation size={13} /> GPS Navigate
              </a>
            )}

            {c.status === "ASSIGNED_TO_WORKER" && (
              <button
                type="button"
                onClick={onStart}
                className="btn-secondary px-3 py-1.5 text-xs font-semibold"
              >
                Mark In Progress
              </button>
            )}

            {["ASSIGNED_TO_WORKER", "IN_PROGRESS", "REOPENED"].includes(c.status) && (
              <button
                type="button"
                onClick={onSolve}
                className="btn-primary flex items-center gap-1 px-3 py-1.5 text-xs font-bold"
              >
                <Camera size={13} /> Upload Proof
              </button>
            )}

            {c.status === "WORKER_COMPLETED" && (
              <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 border border-emerald-200">
                ✓ Awaiting Admin Audit
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
