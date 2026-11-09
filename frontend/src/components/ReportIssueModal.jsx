import { useState } from "react";
import { X, Send, AlertTriangle, CheckCircle2, Loader2, LifeBuoy } from "lucide-react";
import { toast } from "react-toastify";
import { api } from "../utils/api";
import { useAuth } from "../context/AuthContext";

const ISSUE_TYPES = [
  "Cannot login to account",
  "Complaint submission error",
  "GPS / Location not loading",
  "Camera / Image upload problem",
  "Dashboard not updating",
  "Incorrect complaint information",
  "Mobile responsiveness problem",
  "Other technical issue"
];

export default function ReportIssueModal({ isOpen, onClose }) {
  const { user } = useAuth();
  const [issueType, setIssueType] = useState(ISSUE_TYPES[0]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      return toast.warn("Please enter a short title and detailed description.");
    }

    setSubmitting(true);
    try {
      await api.post("/website-issues", {
        user_id: user?.uid || user?.firebase_uid || user?.worker_uid || "anonymous",
        email: user?.email || null,
        role: user?.role || "public",
        issue_type: issueType,
        title: title.trim(),
        description: description.trim(),
        page_url: window.location.href,
        browser_info: navigator.userAgent
      });

      setSubmitted(true);
      toast.success("Technical issue reported to administrator.");
      setTimeout(() => {
        setSubmitted(false);
        setTitle("");
        setDescription("");
        onClose();
      }, 1800);
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Failed to submit technical issue.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
        >
          <X size={18} />
        </button>

        <div className="mb-4 flex items-center gap-3">
          <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600 border border-amber-200">
            <LifeBuoy size={22} />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-800">Help & Report Website Issue</h3>
            <p className="text-xs text-slate-500">Report portal glitches, login bugs, or upload problems</p>
          </div>
        </div>

        {submitted ? (
          <div className="my-8 text-center space-y-2">
            <CheckCircle2 size={44} className="mx-auto text-green-600 animate-bounce" />
            <h4 className="text-base font-bold text-slate-800">Report Submitted!</h4>
            <p className="text-xs text-slate-500">Our administrative team has received your technical difficulty report.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Type of Technical Difficulty</label>
              <select
                value={issueType}
                onChange={(e) => setIssueType(e.target.value)}
                className="w-full rounded-xl border border-slate-200 p-2.5 text-xs font-semibold focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              >
                {ISSUE_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Issue Summary / Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Camera does not open on Chrome Android"
                className="w-full rounded-xl border border-slate-200 p-2.5 text-xs font-medium focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                maxLength={150}
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Detailed Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Please describe what happened, what button you clicked, and any error message you saw..."
                rows={4}
                className="w-full rounded-xl border border-slate-200 p-2.5 text-xs font-medium focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                required
              />
            </div>

            <div className="rounded-lg bg-slate-50 p-3 text-[11px] text-slate-500 flex items-start gap-2 border border-slate-100">
              <AlertTriangle size={14} className="text-amber-500 flex-shrink-0 mt-0.5" />
              <span>Note: This is strictly for portal/website bugs. For civic issues (potholes, garbage, water leaks), please use the Raise Complaint button.</span>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-black text-white hover:bg-blue-700 transition disabled:opacity-50"
              >
                {submitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                Submit Report
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

