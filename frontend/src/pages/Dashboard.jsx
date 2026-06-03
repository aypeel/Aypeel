import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import Header from "@/components/Header";
import AdSlot from "@/components/AdSlot";
import SubscriptionList from "@/components/SubscriptionList";
import useSubscriptions from "@/hooks/useSubscriptions";
import api from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Plus, ScanLine, Sparkles } from "lucide-react";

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

function SummaryCards({ summary }) {
  return (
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
  );
}

function StatementScanner({ onImported }) {
  const [file, setFile] = useState(null);
  const [detected, setDetected] = useState(null);
  const [scanning, setScanning] = useState(false);

  const onScan = async () => {
    if (!file) return toast.error("Choose a file first");
    setScanning(true); setDetected(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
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

  const onImport = async () => {
    if (!detected?.length) return;
    const items = detected.map(d => ({
      name: d.name, amount: parseFloat(d.amount) || 0, currency: d.currency || "USD",
      billing_cycle: d.billing_cycle || "monthly", category: d.category || "Other",
      next_charge_date: null, cancel_url: d.cancel_url || null,
    }));
    const ok = await onImported(items);
    if (ok) { setDetected(null); setFile(null); }
  };

  return (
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
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="dash-input flex-1 min-w-[200px]"
          data-testid="scan-file-input"
        />
        <button onClick={onScan} disabled={scanning || !file} className="btn-primary flex items-center gap-2" data-testid="scan-submit-btn">
          {scanning ? "Scanning…" : "Scan with AI"}
        </button>
      </div>

      {detected && (
        <div className="mt-5 border-t border-[#E5E7EB] pt-5">
          <div className="flex justify-between items-center mb-3">
            <div className="text-sm font-medium">Detected ({detected.length})</div>
            {detected.length > 0 && (
              <button onClick={onImport} className="btn-secondary text-sm" data-testid="scan-import-btn">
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
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { subs, summary, create, update, changeStatus, remove, bulkAdd } = useSubscriptions();
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(null);

  const onSave = async (body) => {
    const ok = editing ? await update(editing.id, body) : await create(body);
    if (ok) { setShowAdd(false); setEditing(null); }
  };

  const onDelete = async (sub) => {
    if (!window.confirm(`Delete "${sub.name}"?`)) return;
    await remove(sub.id);
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7]">
      <Header />
      <main className="max-w-7xl mx-auto px-6 md:px-10 py-10">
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

        <SummaryCards summary={summary} />

        <StatementScanner onImported={bulkAdd} />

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
              onSubmit={onSave}
              onCancel={() => { setShowAdd(false); setEditing(null); }}
            />
          </div>
        )}

        <SubscriptionList
          subs={subs}
          onChangeStatus={changeStatus}
          onEdit={(s) => { setEditing(s); setShowAdd(false); }}
          onDelete={onDelete}
        />

        {!user?.is_premium && (
          <div className="mt-10">
            <AdSlot size="banner" testid="dash-ad-banner" />
          </div>
        )}
      </main>
    </div>
  );
}
