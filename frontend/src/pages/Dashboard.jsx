import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import Header from "@/components/Header";
import AdSlot from "@/components/AdSlot";
import api from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Plus, ScanLine, Pause, Play, X as XIcon, ExternalLink, Sparkles, Trash2, PencilLine } from "lucide-react";

const CATEGORIES = ["Streaming", "Software", "Music", "News", "Fitness", "Cloud", "Other"];
const CYCLES = ["monthly", "yearly", "weekly"];

function SubForm({ initial, onSubmit, onCancel }) {
  const [f, setF] = useState({
    name: "", amount: "", currency: "USD", billing_cycle: "monthly",
    next_charge_date: "", category: "Other", card_last4: "", cancel_url: "", notes: "",
    ...initial,
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); onSubmit({ ...f, amount: parseFloat(f.amount) }); }}
      className="grid grid-cols-1 md:grid-cols-2 gap-3"
    >
      <input required placeholder="Name (e.g. Netflix)" value={f.name} onChange={set("name")} className="dash-input" data-testid="sub-form-name" />
      <input required type="number" step="0.01" placeholder="Amount" value={f.amount} onChange={set("amount")} className="dash-input" data-testid="sub-form-amount" />
      <select value={f.billing_cycle} onChange={set("billing_cycle")} className="dash-input" data-testid="sub-form-cycle">
        {CYCLES.map(c => <option key={c} value={c}>{c}</option>)}
      </select>
      <select value={f.category} onChange={set("category")} className="dash-input" data-testid="sub-form-category">
        {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
      </select>
      <input type="date" placeholder="Next charge" value={f.next_charge_date || ""} onChange={set("next_charge_date")} className="dash-input" data-testid="sub-form-next-charge" />
      <input placeholder="Card last 4 (optional)" maxLength={4} value={f.card_last4 || ""} onChange={set("card_last4")} className="dash-input" data-testid="sub-form-card" />
      <input placeholder="Cancel URL (optional)" value={f.cancel_url || ""} onChange={set("cancel_url")} className="dash-input md:col-span-2" data-testid="sub-form-cancel-url" />
      <textarea placeholder="Notes" value={f.notes || ""} onChange={set("notes")} className="dash-input md:col-span-2" rows={2} data-testid="sub-form-notes" />
      <div className="md:col-span-2 flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} className="btn-secondary" data-testid="sub-form-cancel">Cancel</button>
        <button type="submit" className="btn-primary" data-testid="sub-form-submit">Save</button>
      </div>
    </form>
  );
}

function StatusBadge({ status }) {
  const map = {
    active: "bg-[#E8F0E9] text-[#4A7C59]",
    paused: "bg-[#FBF1DC] text-[#9A7818]",
    cancelled: "bg-[#FBE4E3] text-[#9F3A37]",
  };
  return <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${map[status] || map.active}`}>{status}</span>;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [subs, setSubs] = useState([]);
  const [summary, setSummary] = useState({ monthly_total: 0, yearly_total: 0, active_count: 0, total_count: 0 });
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(null);
  const [scanFile, setScanFile] = useState(null);
  const [detected, setDetected] = useState(null);
  const [scanning, setScanning] = useState(false);

  const load = useCallback(async () => {
    const [s, sum] = await Promise.all([api.get("/subscriptions"), api.get("/subscriptions/summary")]);
    setSubs(s.data); setSummary(sum.data);
  }, []);

  useEffect(() => { load(); }, [load]);

  const addOne = async (body) => {
    try {
      await api.post("/subscriptions", body);
      toast.success("Subscription added");
      setShowAdd(false);
      load();
    } catch (e) { toast.error(e?.response?.data?.detail || "Failed"); }
  };

  const updateOne = async (body) => {
    try {
      await api.patch(`/subscriptions/${editing.id}`, body);
      toast.success("Updated");
      setEditing(null);
      load();
    } catch (e) { toast.error("Failed to update"); }
  };

  const setStatus = async (sub, status) => {
    try {
      await api.patch(`/subscriptions/${sub.id}/status`, { status });
      toast.success(`Marked ${status}`);
      load();
    } catch (e) { toast.error("Failed"); }
  };

  const remove = async (sub) => {
    if (!window.confirm(`Delete "${sub.name}"?`)) return;
    await api.delete(`/subscriptions/${sub.id}`);
    toast.success("Deleted");
    load();
  };

  const onScan = async () => {
    if (!scanFile) return toast.error("Choose a file first");
    setScanning(true); setDetected(null);
    try {
      const fd = new FormData();
      fd.append("file", scanFile);
      const { data } = await api.post("/scan/statement", fd, { headers: { "Content-Type": "multipart/form-data" } });
      setDetected(data.detected || []);
      if ((data.detected || []).length === 0) toast.info("No recurring charges detected");
      else toast.success(`Found ${data.detected.length} recurring charges`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Scan failed");
    } finally {
      setScanning(false);
    }
  };

  const importDetected = async () => {
    if (!detected || detected.length === 0) return;
    try {
      const items = detected.map(d => ({
        name: d.name, amount: parseFloat(d.amount) || 0, currency: d.currency || "USD",
        billing_cycle: d.billing_cycle || "monthly", category: d.category || "Other",
        next_charge_date: null, cancel_url: d.cancel_url || null,
      }));
      const { data } = await api.post("/subscriptions/bulk-add", items);
      toast.success(`Imported ${data.count} subscriptions`);
      setDetected(null); setScanFile(null);
      load();
    } catch (e) { toast.error(e?.response?.data?.detail || "Import failed"); }
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7]">
      <Header />

      <main className="max-w-7xl mx-auto px-6 md:px-10 py-10">
        {/* Greeting + summary */}
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-[#748C70]">Your subscriptions</div>
            <h1 className="text-3xl md:text-4xl font-semibold mt-1" style={{fontFamily:'Manrope'}}>Hi {user?.name?.split(" ")[0] || "there"} 👋</h1>
          </div>
          {!user?.is_premium && (
            <Link to="/premium" className="btn-primary flex items-center gap-2" data-testid="dash-upgrade-btn">
              <Sparkles className="w-4 h-4" /> Upgrade to Premium
            </Link>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="card-soft" data-testid="summary-monthly">
            <div className="text-xs uppercase tracking-[0.2em] text-[#5C6B61]">Monthly spend</div>
            <div className="text-3xl mt-2 font-semibold" style={{fontFamily:'Manrope'}}>${summary.monthly_total}</div>
          </div>
          <div className="card-soft" data-testid="summary-yearly">
            <div className="text-xs uppercase tracking-[0.2em] text-[#5C6B61]">Yearly spend</div>
            <div className="text-3xl mt-2 font-semibold" style={{fontFamily:'Manrope'}}>${summary.yearly_total}</div>
          </div>
          <div className="card-soft" data-testid="summary-active">
            <div className="text-xs uppercase tracking-[0.2em] text-[#5C6B61]">Active</div>
            <div className="text-3xl mt-2 font-semibold" style={{fontFamily:'Manrope'}}>{summary.active_count}</div>
          </div>
          <div className="card-soft" data-testid="summary-total">
            <div className="text-xs uppercase tracking-[0.2em] text-[#5C6B61]">Total tracked</div>
            <div className="text-3xl mt-2 font-semibold" style={{fontFamily:'Manrope'}}>{summary.total_count}</div>
          </div>
        </div>

        {/* Bank scan */}
        <div className="card-soft mb-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-xl font-semibold flex items-center gap-2" style={{fontFamily:'Manrope'}}>
                <ScanLine className="w-5 h-5 text-[#D06D4D]" /> Scan a bank statement
              </h2>
              <p className="text-sm text-[#5C6B61] mt-1">Upload a PDF or CSV. Our AI will pinpoint recurring payments.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="file" accept=".pdf,.csv,.txt"
              onChange={(e) => setScanFile(e.target.files?.[0] || null)}
              className="dash-input flex-1 min-w-[200px]"
              data-testid="scan-file-input"
            />
            <button onClick={onScan} disabled={scanning || !scanFile} className="btn-primary flex items-center gap-2" data-testid="scan-submit-btn">
              {scanning ? "Scanning…" : <>Scan with AI</>}
            </button>
          </div>

          {detected && (
            <div className="mt-5 border-t border-[#E5E7EB] pt-5">
              <div className="flex justify-between items-center mb-3">
                <div className="text-sm font-medium">Detected ({detected.length})</div>
                {detected.length > 0 && (
                  <button onClick={importDetected} className="btn-secondary text-sm" data-testid="scan-import-btn">
                    Import all
                  </button>
                )}
              </div>
              {detected.length === 0 && <div className="text-sm text-[#5C6B61]">No recurring charges found in this statement.</div>}
              <div className="space-y-2">
                {detected.map((d, i) => (
                  <div key={`${d.name || "detected"}-${i}`} className="flex flex-wrap items-center justify-between gap-2 p-3 bg-[#F8F4EC] rounded-lg" data-testid={`detected-row-${i}`}>
                    <div>
                      <div className="font-medium">{d.name}</div>
                      <div className="text-xs text-[#5C6B61]">{d.category} • {d.billing_cycle}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold">${parseFloat(d.amount || 0).toFixed(2)}</div>
                      <div className="text-xs text-[#5C6B61]">{d.currency || "USD"}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Subscriptions list */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-semibold" style={{fontFamily:'Manrope'}}>Subscriptions</h2>
          <button onClick={() => { setShowAdd(true); setEditing(null); }} className="btn-primary flex items-center gap-2" data-testid="add-sub-btn">
            <Plus className="w-4 h-4" /> Add
          </button>
        </div>

        {(showAdd || editing) && (
          <div className="card-soft mb-6" data-testid="sub-form-card">
            <h3 className="text-lg font-semibold mb-4">{editing ? "Edit subscription" : "New subscription"}</h3>
            <SubForm
              initial={editing || {}}
              onSubmit={editing ? updateOne : addOne}
              onCancel={() => { setShowAdd(false); setEditing(null); }}
            />
          </div>
        )}

        <div className="grid grid-cols-1 gap-3">
          {subs.length === 0 && (
            <div className="card-soft text-center py-12 text-[#5C6B61]" data-testid="empty-subs">
              No subscriptions yet. Add one above or scan a statement.
            </div>
          )}
          {subs.map((s) => (
            <div key={s.id} className="card-soft flex flex-wrap items-center justify-between gap-4" data-testid={`sub-row-${s.id}`}>
              <div className="flex-1 min-w-[200px]">
                <div className="flex items-center gap-2">
                  <div className="font-semibold text-lg">{s.name}</div>
                  <StatusBadge status={s.status} />
                  {s.detected_from === "statement" && <span className="text-[10px] uppercase tracking-widest text-[#748C70]">scanned</span>}
                </div>
                <div className="text-sm text-[#5C6B61] mt-1">
                  {s.category} • {s.billing_cycle}
                  {s.next_charge_date ? ` • next ${s.next_charge_date}` : ""}
                  {s.card_last4 ? ` • •••${s.card_last4}` : ""}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xl font-semibold" style={{fontFamily:'Manrope'}}>${s.amount.toFixed(2)}</div>
                <div className="text-xs text-[#5C6B61]">{s.currency}</div>
              </div>
              <div className="flex items-center gap-2">
                {s.cancel_url && (
                  <a href={s.cancel_url} target="_blank" rel="noreferrer" className="text-xs flex items-center gap-1 text-[#D06D4D] hover:underline" data-testid={`sub-cancel-link-${s.id}`}>
                    Cancel page <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {s.status !== "paused" ? (
                  <button onClick={() => setStatus(s, "paused")} className="p-2 rounded-full hover:bg-[#F5EFE5]" title="Pause" data-testid={`sub-pause-${s.id}`}>
                    <Pause className="w-4 h-4" />
                  </button>
                ) : (
                  <button onClick={() => setStatus(s, "active")} className="p-2 rounded-full hover:bg-[#F5EFE5]" title="Resume" data-testid={`sub-resume-${s.id}`}>
                    <Play className="w-4 h-4" />
                  </button>
                )}
                {s.status !== "cancelled" && (
                  <button onClick={() => setStatus(s, "cancelled")} className="p-2 rounded-full hover:bg-[#FBE4E3] text-[#9F3A37]" title="Mark cancelled" data-testid={`sub-cancel-${s.id}`}>
                    <XIcon className="w-4 h-4" />
                  </button>
                )}
                <button onClick={() => { setEditing(s); setShowAdd(false); }} className="p-2 rounded-full hover:bg-[#F5EFE5]" title="Edit" data-testid={`sub-edit-${s.id}`}>
                  <PencilLine className="w-4 h-4" />
                </button>
                <button onClick={() => remove(s)} className="p-2 rounded-full hover:bg-[#FBE4E3] text-[#9F3A37]" title="Delete" data-testid={`sub-delete-${s.id}`}>
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {!user?.is_premium && (
          <div className="mt-10">
            <AdSlot size="banner" testid="dash-ad-banner" />
          </div>
        )}
      </main>
    </div>
  );
}
