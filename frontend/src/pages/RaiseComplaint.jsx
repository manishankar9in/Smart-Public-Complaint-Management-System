import { useState } from "react";
import { createComplaint, getCitizenUid } from "../services/complaintService";
import { useAuth } from "../context/AuthContext";
import { INDIAN_STATES_WITH_DISTRICTS, getDistrictsForState } from "../data/indianStatesDistricts";
import { DEPARTMENTS_CATALOG, findDepartmentByCodeOrName } from "../data/departmentsCatalog";
import { reverseGeocode } from "../utils/mapErrorHandler";
import { 
  ArrowRight, ArrowLeft, CheckCircle, Loader2, MapPin, AlertTriangle, 
  Search, ShieldCheck, Sparkles, Building2, HelpCircle, FileText, Check, Info
} from "lucide-react";
import GPSCamera from "../components/GPSCamera";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";

function normalise(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function locationsMatch(a, b) {
  const na = normalise(a);
  const nb = normalise(b);
  if (!na || !nb) return true;
  return na === nb || na.includes(nb) || nb.includes(na);
}

export default function RaiseComplaint() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Steps: 1: Location, 2: Department, 3: Complaint Type, 4: Details & Proof, 5: Review & Submit, 6: Success
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [submittedComplaint, setSubmittedComplaint] = useState(null);
  const [locationError, setLocationError] = useState("");

  // Search filters for department and complaint type
  const [deptSearch, setDeptSearch] = useState("");
  const [typeSearch, setTypeSearch] = useState("");

  const [form, setForm] = useState({
    state: "",
    district: "",
    locality: "",
    pincode: "",
    departmentCode: "",
    departmentName: "",
    complaintType: "",
    customComplaintType: "",
    title: "",
    description: "",
    proof_image_url: "",
    gps_lat: null,
    gps_long: null,
  });

  // State & District list
  const stateNames = Object.keys(INDIAN_STATES_WITH_DISTRICTS).sort();
  const districtList = form.state ? (getDistrictsForState(form.state) || []).sort() : [];

  // Selected department details
  const selectedDept = findDepartmentByCodeOrName(form.departmentCode || form.departmentName);
  const complaintTypes = selectedDept ? selectedDept.complaintTypes : [];

  // Filtered departments
  const filteredDepartments = DEPARTMENTS_CATALOG.filter((d) =>
    d.name.toLowerCase().includes(deptSearch.toLowerCase())
  );

  // Filtered complaint types
  const filteredComplaintTypes = complaintTypes.filter((t) =>
    t.name.toLowerCase().includes(typeSearch.toLowerCase())
  );

  const detectCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser.");
      return;
    }

    const toastId = toast.loading("Acquiring GPS location & verifying address...");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        try {
          const geocodedAddress = await reverseGeocode(lat, lng);
          if (geocodedAddress) {
            const addr = geocodedAddress.rawAddress || {};
            const stateName = String(geocodedAddress.state || addr.state || "").trim();

            const matchedState = stateNames.find(
              (s) => s.toLowerCase() === stateName.toLowerCase()
            ) || stateName;

            const districtName = String(
              addr.state_district || addr.county || addr.district || addr.city || addr.town || ""
            ).trim();

            let matchedDistrict = "";
            if (matchedState) {
              const districts = getDistrictsForState(matchedState) || [];
              matchedDistrict =
                districts.find((d) => d.toLowerCase() === districtName.toLowerCase()) ||
                districts.find(
                  (d) =>
                    districtName.toLowerCase().includes(d.toLowerCase()) ||
                    d.toLowerCase().includes(districtName.toLowerCase())
                ) ||
                districtName;
            }

            const localArea = addr.suburb || addr.village || addr.neighbourhood || addr.road || addr.town || addr.city || "";

            setForm((prev) => ({
              ...prev,
              gps_lat: lat,
              gps_long: lng,
              state: matchedState,
              district: matchedDistrict,
              locality: localArea || geocodedAddress.address || prev.locality,
              pincode: geocodedAddress.postcode || prev.pincode,
            }));

            toast.update(toastId, {
              render: "Location auto-detected successfully!",
              type: "success",
              isLoading: false,
              autoClose: 3000,
            });
          } else {
            toast.update(toastId, {
              render: "GPS position locked. Please select State & District manually.",
              type: "warning",
              isLoading: false,
              autoClose: 3500,
            });
          }
        } catch (error) {
          console.error("Geocoding failed:", error);
          toast.update(toastId, {
            render: "Error fetching address details. Please select manually.",
            type: "error",
            isLoading: false,
            autoClose: 3000,
          });
        }
      },
      (error) => {
        toast.update(toastId, {
          render: `GPS Lock Failed: ${error.message}. Please select manually.`,
          type: "error",
          isLoading: false,
          autoClose: 3000,
        });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handlePhotoCapture = async ({ image, coords }) => {
    if (!coords) {
      toast.error("Could not read GPS from captured photo. Please try again.");
      return;
    }

    setLocationError("");
    let photoState = "";
    let photoDistrict = "";

    try {
      const geo = await reverseGeocode(coords.lat, coords.lng);
      if (geo) {
        const addr = geo.rawAddress || {};
        const stateName = String(geo.state || addr.state || "").trim();
        const matchedState = stateNames.find(
          (s) => s.toLowerCase() === stateName.toLowerCase()
        ) || stateName;

        const districtName = String(
          addr.state_district || addr.county || addr.district || addr.city || addr.town || ""
        ).trim();

        let matchedDistrict = "";
        if (matchedState) {
          const districts = getDistrictsForState(matchedState) || [];
          matchedDistrict =
            districts.find((d) => d.toLowerCase() === districtName.toLowerCase()) ||
            districts.find(
              (d) =>
                districtName.toLowerCase().includes(d.toLowerCase()) ||
                d.toLowerCase().includes(districtName.toLowerCase())
            ) ||
            districtName;
        }
        photoState = matchedState;
        photoDistrict = matchedDistrict;
      }
    } catch (err) {
      console.warn("Photo reverse geocoding warning:", err);
      toast.warn("Could not verify photo GPS address. Ensure you are at the complaint site.");
      setForm((prev) => ({
        ...prev,
        proof_image_url: image,
        gps_lat: coords.lat,
        gps_long: coords.lng,
      }));
      return;
    }

    // Compare with selected location
    const stateMatch = locationsMatch(form.state, photoState);
    const districtMatch = locationsMatch(form.district, photoDistrict);

    if (!stateMatch || !districtMatch) {
      const errMsg =
        `Photo GPS (${photoDistrict || "unknown"}, ${photoState || "unknown"}) does not match your selected location (${form.district}, ${form.state}). Please capture at the complaint site.`;
      setLocationError(errMsg);
      toast.error(errMsg, { autoClose: 7000 });
      setForm((prev) => ({
        ...prev,
        proof_image_url: "",
      }));
      return;
    }

    setForm((prev) => ({
      ...prev,
      proof_image_url: image,
      gps_lat: coords.lat,
      gps_long: coords.lng,
    }));
    toast.success("Photo & GPS coordinates locked successfully!");
  };

  const handleSubmit = async () => {
    if (!form.proof_image_url || !form.gps_lat || !form.gps_long) {
      return toast.warn("Please capture a photo with GPS coordinates before submitting.");
    }
    if (locationError) {
      return toast.error("Photo location mismatch. Please re-capture at the complaint location.");
    }

    setLoading(true);
    try {
      const address = `${form.locality}, ${form.district}, ${form.state}${form.pincode ? ` - ${form.pincode}` : ""}`;
      const payload = {
        firebase_uid: getCitizenUid(user),
        category: form.departmentName,
        complaint_type: form.complaintType,
        custom_complaint_type: form.complaintType === "Other" ? form.customComplaintType.trim() : null,
        title: form.title.trim() || (form.complaintType === "Other" ? form.customComplaintType.trim() : form.complaintType),
        description: form.description.trim(),
        proof_image_url: form.proof_image_url,
        gps_lat: parseFloat(form.gps_lat),
        gps_long: parseFloat(form.gps_long),
        address,
        state: form.state,
        city: form.district,
        district: form.district,
        village: form.locality,
        locality: form.locality,
        pincode: form.pincode,
        custom_department: form.departmentName === "Other Department" ? form.customComplaintType || form.title : null,
      };

      const res = await createComplaint(payload);
      setSubmittedComplaint(res);
      setStep(6); // Success step
      if (res?.email_sent === false) {
        toast.info("Complaint submitted. Confirmation email could not be sent at this time.");
      } else {
        toast.success("Complaint submitted successfully! Confirmation email sent.");
      }
    } catch (err) {
      console.error("Complaint submission error:", err);
      let errMsg = "Failed to submit complaint.";
      if (err.response?.status === 409) {
        errMsg = "A duplicate or very similar complaint already exists in this area.";
      } else if (err.response?.data?.detail) {
        errMsg = typeof err.response.data.detail === "string" ? err.response.data.detail : JSON.stringify(err.response.data.detail);
      } else if (err.message) {
        errMsg = err.message;
      }
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const stepsList = [
    { num: 1, label: "Location" },
    { num: 2, label: "Department" },
    { num: 3, label: "Complaint Type" },
    { num: 4, label: "Details & Proof" },
    { num: 5, label: "Review & Submit" },
  ];

  return (
    <div className="page-shell theme-raise p-3 sm:p-6 min-h-[calc(100vh-4rem)]">
      <div className="mx-auto max-w-3xl">
        {/* Header */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                Public Grievance Portal
              </span>
              <span className="flex items-center gap-1 text-xs text-slate-500">
                <Sparkles size={12} className="text-amber-500" /> AI Priority Scored
              </span>
            </div>
            <h1 className="mt-1 text-2xl font-black text-slate-900 tracking-tight sm:text-3xl">
              File a Public Grievance
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Submit community issues with verified location and photo proof.
            </p>
          </div>

          {/* Stepper Progress Bar */}
          {step <= 5 && (
            <div className="flex items-center gap-1.5 self-start sm:self-auto bg-white/80 backdrop-blur p-2 rounded-xl border border-slate-200 shadow-sm">
              {stepsList.map((s) => (
                <div key={s.num} className="flex items-center">
                  <div
                    className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold transition-all ${
                      step === s.num
                        ? "bg-emerald-600 text-white shadow-md ring-2 ring-emerald-300"
                        : step > s.num
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-100 text-slate-400"
                    }`}
                  >
                    {step > s.num ? <Check size={14} /> : s.num}
                  </div>
                  {s.num < 5 && (
                    <div
                      className={`h-1 w-3 sm:w-5 mx-0.5 rounded-full ${
                        step > s.num ? "bg-emerald-500" : "bg-slate-200"
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Wizard Card Body */}
        <div className="surface-card p-4 sm:p-6 shadow-sm border border-slate-200 rounded-2xl bg-white">
          <AnimatePresence mode="wait">
            {/* STEP 1: LOCATION */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-5"
              >
                <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Step 1 — Where is the issue located?</h2>
                    <p className="text-xs text-slate-500">
                      Select your Indian State and District. Only districts in the selected state are shown.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={detectCurrentLocation}
                    className="flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition shadow-sm"
                  >
                    <MapPin size={14} className="text-blue-600" />
                    Auto-Detect GPS
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* State Selection */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      State / Union Territory <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={form.state}
                      onChange={(e) => {
                        setForm((prev) => ({
                          ...prev,
                          state: e.target.value,
                          district: "",
                        }));
                      }}
                      className="input-field text-sm font-medium w-full"
                    >
                      <option value="">-- Select State / UT --</option>
                      {stateNames.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* District Selection */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      District <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={form.district}
                      disabled={!form.state}
                      onChange={(e) => setForm((prev) => ({ ...prev, district: e.target.value }))}
                      className="input-field text-sm font-medium w-full disabled:bg-slate-100 disabled:cursor-not-allowed"
                    >
                      <option value="">
                        {form.state ? "-- Select District --" : "Select State First"}
                      </option>
                      {districtList.map((dist) => (
                        <option key={dist} value={dist}>
                          {dist}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Locality / Village / Ward */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Area / City / Village / Ward / Street <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input
                      type="text"
                      value={form.locality}
                      onChange={(e) => setForm((prev) => ({ ...prev, locality: e.target.value }))}
                      placeholder="e.g. Sector 14, Main Road, Ward 5, Near Water Tank"
                      className="input-field pl-9 text-sm w-full"
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Specific landmark, street, or house number helps field workers resolve the issue faster.
                  </p>
                </div>

                {/* Pincode */}
                <div className="w-full sm:w-1/2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Postal Pincode (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={form.pincode}
                    onChange={(e) => setForm((prev) => ({ ...prev, pincode: e.target.value.replace(/\D/g, "") }))}
                    placeholder="e.g. 500032"
                    className="input-field text-sm w-full"
                  />
                </div>

                {/* Navigation */}
                <div className="pt-4 flex justify-end">
                  <button
                    type="button"
                    disabled={!form.state || !form.district || !form.locality.trim()}
                    onClick={() => setStep(2)}
                    className="btn-primary flex items-center gap-2 px-6 py-2.5 text-sm font-bold shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next: Choose Department <ArrowRight size={16} />
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 2: DEPARTMENT */}
            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <div className="border-b border-slate-100 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Step 2 — Which Department does this concern?</h2>
                    <p className="text-xs text-slate-500">
                      Location: <span className="font-semibold text-slate-700">{form.locality}, {form.district}, {form.state}</span>
                    </p>
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                    <input
                      type="text"
                      placeholder="Search 35+ departments..."
                      value={deptSearch}
                      onChange={(e) => setDeptSearch(e.target.value)}
                      className="input-field pl-9 py-1.5 text-xs w-full"
                    />
                  </div>
                </div>

                {/* Department Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
                  {filteredDepartments.map((dept) => {
                    const isSelected = form.departmentCode === dept.code || form.departmentName === dept.name;
                    return (
                      <button
                        key={dept.code}
                        type="button"
                        onClick={() => {
                          setForm((prev) => ({
                            ...prev,
                            departmentCode: dept.code,
                            departmentName: dept.name,
                            complaintType: "",
                            customComplaintType: "",
                          }));
                          setTypeSearch("");
                        }}
                        className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-all ${
                          isSelected
                            ? "border-emerald-600 bg-emerald-50/80 text-emerald-950 ring-2 ring-emerald-500/30 shadow-sm"
                            : "border-slate-200 bg-white hover:border-emerald-300 hover:bg-slate-50 text-slate-800"
                        }`}
                      >
                        <div
                          className={`p-2 rounded-lg shrink-0 ${
                            isSelected ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          <Building2 size={18} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold leading-snug line-clamp-2">{dept.name}</p>
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            {dept.complaintTypes.length} complaint options
                          </p>
                        </div>
                        {isSelected && <Check size={16} className="text-emerald-600 shrink-0 mt-0.5" />}
                      </button>
                    );
                  })}
                  {filteredDepartments.length === 0 && (
                    <div className="col-span-full py-8 text-center text-xs text-slate-500">
                      No departments match &ldquo;{deptSearch}&rdquo;.
                    </div>
                  )}
                </div>

                {/* Navigation */}
                <div className="pt-4 flex items-center justify-between border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="btn-secondary flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
                  >
                    <ArrowLeft size={14} /> Back
                  </button>
                  <button
                    type="button"
                    disabled={!form.departmentName}
                    onClick={() => setStep(3)}
                    className="btn-primary flex items-center gap-2 px-6 py-2.5 text-sm font-bold shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next: Select Complaint Type <ArrowRight size={16} />
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 3: COMPLAINT TYPE */}
            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <div className="border-b border-slate-100 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Step 3 — What is the specific complaint?</h2>
                    <p className="text-xs text-slate-500">
                      Department: <span className="font-semibold text-emerald-800">{form.departmentName}</span>
                    </p>
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                    <input
                      type="text"
                      placeholder="Filter complaint types..."
                      value={typeSearch}
                      onChange={(e) => setTypeSearch(e.target.value)}
                      className="input-field pl-9 py-1.5 text-xs w-full"
                    />
                  </div>
                </div>

                {/* Complaint Types Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[380px] overflow-y-auto pr-1">
                  {filteredComplaintTypes.map((type) => {
                    const isSelected = form.complaintType === type.name;
                    return (
                      <button
                        key={type.code || type.name}
                        type="button"
                        onClick={() => {
                          setForm((prev) => ({
                            ...prev,
                            complaintType: type.name,
                            customComplaintType: type.name === "Other" ? prev.customComplaintType : "",
                          }));
                        }}
                        className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all ${
                          isSelected
                            ? "border-emerald-600 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-500/30 font-bold shadow-sm"
                            : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium"
                        }`}
                      >
                        <span className="text-xs">{type.name}</span>
                        {isSelected ? (
                          <Check size={16} className="text-emerald-600 shrink-0" />
                        ) : type.name === "Other" ? (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 font-bold">
                            Custom
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>

                {/* If 'Other' is selected, show custom title input */}
                {form.complaintType === "Other" && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl space-y-2"
                  >
                    <label className="block text-xs font-bold uppercase text-amber-900">
                      Specify Custom Complaint Title <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.customComplaintType}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          customComplaintType: e.target.value,
                          title: e.target.value,
                        }))
                      }
                      placeholder="e.g. Underground cable blast during rain"
                      className="input-field text-sm w-full bg-white"
                    />
                    <p className="text-[11px] text-amber-800 flex items-center gap-1">
                      <Info size={12} />
                      Describe the specific issue so that field workers can act accordingly.
                    </p>
                  </motion.div>
                )}

                {/* Navigation */}
                <div className="pt-4 flex items-center justify-between border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="btn-secondary flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
                  >
                    <ArrowLeft size={14} /> Back
                  </button>
                  <button
                    type="button"
                    disabled={
                      !form.complaintType ||
                      (form.complaintType === "Other" && !form.customComplaintType.trim())
                    }
                    onClick={() => {
                      // Set default title if not already custom
                      if (!form.title && form.complaintType !== "Other") {
                        setForm((prev) => ({ ...prev, title: form.complaintType }));
                      }
                      setStep(4);
                    }}
                    className="btn-primary flex items-center gap-2 px-6 py-2.5 text-sm font-bold shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next: Details & Evidence <ArrowRight size={16} />
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 4: DETAILS & EVIDENCE (GPS CAMERA & PRIORITY NOTICE) */}
            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <div className="border-b border-slate-100 pb-3">
                  <h2 className="text-lg font-bold text-slate-900">Step 4 — Provide Issue Details & Photo Evidence</h2>
                  <p className="text-xs text-slate-500">
                    {form.complaintType === "Other" ? form.customComplaintType : form.complaintType} &bull; {form.departmentName}
                  </p>
                </div>

                {/* Strict AI Priority Notice Banner (NO user priority selection) */}
                <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 flex items-start gap-3">
                  <ShieldCheck className="text-blue-700 shrink-0 mt-0.5" size={20} />
                  <div className="text-xs text-blue-900 space-y-1">
                    <p className="font-bold">Automated AI Priority System</p>
                    <p className="text-[11px] leading-relaxed text-blue-800">
                      Priority (Critical, High, Medium, Low) is calculated automatically by our backend AI algorithm
                      based on department severity, hazard risk, duplicate cluster analysis, and public safety.
                      Users cannot manually select priority to ensure objective and unbiased worker dispatch.
                    </p>
                  </div>
                </div>

                {/* Complaint Title */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Complaint Summary / Headline <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="Brief headline of the problem"
                    className="input-field text-sm w-full"
                  />
                </div>

                {/* Detailed Description */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Detailed Description <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe how severe the issue is, when it began, and any safety hazards or impacted residents..."
                    className="input-field text-sm w-full min-h-[80px]"
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Be descriptive. Mentions of life safety, open wires, flooded roads, or hospital vicinity are prioritized by AI.
                  </p>
                </div>

                {/* GPS Camera Evidence Section */}
                <div className="pt-2">
                  <div className="mb-2 flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Photo Proof with GPS Lock <span className="text-red-500">*</span>
                    </label>
                    <span className="text-[11px] font-semibold text-slate-500">
                      Required at: {form.district}, {form.state}
                    </span>
                  </div>

                  {locationError && (
                    <div className="mb-3 rounded-xl border border-red-300 bg-red-50 p-3 flex items-start gap-2.5">
                      <AlertTriangle className="text-red-600 shrink-0 mt-0.5" size={16} />
                      <p className="text-xs text-red-800">{locationError}</p>
                    </div>
                  )}

                  <GPSCamera
                    label="Capture live photo with GPS coordinates"
                    onCapture={handlePhotoCapture}
                  />
                </div>

                {/* Navigation */}
                <div className="pt-4 flex items-center justify-between border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="btn-secondary flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
                  >
                    <ArrowLeft size={14} /> Back
                  </button>
                  <button
                    type="button"
                    disabled={
                      !form.title.trim() ||
                      !form.description.trim() ||
                      !form.proof_image_url ||
                      !!locationError
                    }
                    onClick={() => setStep(5)}
                    className="btn-primary flex items-center gap-2 px-6 py-2.5 text-sm font-bold shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next: Review & Submit <ArrowRight size={16} />
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 5: REVIEW & CONFIRM */}
            {step === 5 && (
              <motion.div
                key="step5"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <div className="border-b border-slate-100 pb-3">
                  <h2 className="text-lg font-bold text-slate-900">Step 5 — Review Your Complaint</h2>
                  <p className="text-xs text-slate-500">
                    Verify all grievance details before final submission to local authorities.
                  </p>
                </div>

                {/* Summary Table */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 font-bold uppercase text-[10px]">Department</span>
                      <p className="font-bold text-slate-800 text-sm">{form.departmentName}</p>
                    </div>
                    <div>
                      <span className="text-slate-400 font-bold uppercase text-[10px]">Complaint Type</span>
                      <p className="font-bold text-emerald-800 text-sm">
                        {form.complaintType === "Other" ? form.customComplaintType : form.complaintType}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-400 font-bold uppercase text-[10px]">Location</span>
                      <p className="font-medium text-slate-800">
                        {form.locality}, {form.district}, {form.state} {form.pincode && `(${form.pincode})`}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-400 font-bold uppercase text-[10px]">GPS Coordinates</span>
                      <p className="font-medium text-slate-800">
                        {form.gps_lat?.toFixed(5)}, {form.gps_long?.toFixed(5)}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-slate-200 pt-2 text-xs">
                    <span className="text-slate-400 font-bold uppercase text-[10px]">Title</span>
                    <p className="font-bold text-slate-800">{form.title}</p>
                  </div>

                  <div className="text-xs">
                    <span className="text-slate-400 font-bold uppercase text-[10px]">Description</span>
                    <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">{form.description}</p>
                  </div>

                  {form.proof_image_url && (
                    <div className="border-t border-slate-200 pt-2">
                      <span className="text-slate-400 font-bold uppercase text-[10px] block mb-1.5">
                        Verified Photo Evidence
                      </span>
                      <img
                        src={form.proof_image_url}
                        alt="Evidence proof"
                        className="h-32 w-auto object-cover rounded-lg border border-slate-300 shadow-sm"
                      />
                    </div>
                  )}
                </div>

                {/* Final Confirmation Warning */}
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2.5 text-xs text-emerald-900">
                  <ShieldCheck size={18} className="text-emerald-700 shrink-0" />
                  <span>
                    Upon submission, a ticket will be registered, AI-prioritized, and auto-routed to field workers.
                  </span>
                </div>

                {/* Navigation */}
                <div className="pt-4 flex items-center justify-between border-t border-slate-100">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => setStep(4)}
                    className="btn-secondary flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
                  >
                    <ArrowLeft size={14} /> Edit Details
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleSubmit}
                    className="btn-primary flex items-center gap-2 px-8 py-2.5 text-sm font-bold shadow-md disabled:opacity-50"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="animate-spin" size={16} /> Submitting Grievance...
                      </>
                    ) : (
                      <>
                        Confirm & Submit Complaint <CheckCircle size={16} />
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 6: SUCCESS SCREEN */}
            {step === 6 && (
              <motion.div
                key="step6"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="py-6 text-center space-y-4"
              >
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                  <CheckCircle size={36} />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-slate-900">Grievance Registered Successfully!</h2>
                  <p className="mt-1 text-xs sm:text-sm text-slate-600">
                    Your complaint has been submitted with GPS verification and dispatched to the concerned department.
                  </p>
                </div>

                {submittedComplaint && (
                  <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-xs space-y-2">
                    <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                      <span className="font-semibold text-slate-500">Complaint ID:</span>
                      <span className="font-mono font-bold text-slate-900">{submittedComplaint._id || submittedComplaint.id || "Generated"}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-slate-500">Department:</span>
                      <span className="font-medium text-slate-900">{form.departmentName}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-slate-500">AI Priority Score:</span>
                      <span className="rounded bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
                        {submittedComplaint.priority || "Assigned by AI"}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-slate-500">Status:</span>
                      <span className="rounded bg-amber-100 px-2 py-0.5 font-bold text-amber-800">
                        {submittedComplaint.status || "Pending"}
                      </span>
                    </div>
                  </div>
                )}

                <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate("/user-dashboard")}
                    className="btn-primary w-full sm:w-auto px-6 py-2.5 text-xs font-bold"
                  >
                    View in Citizen Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setForm({
                        state: "",
                        district: "",
                        locality: "",
                        pincode: "",
                        departmentCode: "",
                        departmentName: "",
                        complaintType: "",
                        customComplaintType: "",
                        title: "",
                        description: "",
                        proof_image_url: "",
                        gps_lat: null,
                        gps_long: null,
                      });
                      setLocationError("");
                      setSubmittedComplaint(null);
                      setStep(1);
                    }}
                    className="btn-secondary w-full sm:w-auto px-6 py-2.5 text-xs font-bold"
                  >
                    File Another Grievance
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
