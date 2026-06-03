import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import api from "@/lib/api";

const EMPTY_SUMMARY = { monthly_total: 0, yearly_total: 0, active_count: 0, total_count: 0 };

export default function useSubscriptions() {
  const [subs, setSubs] = useState([]);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);

  const load = useCallback(async () => {
    const [s, sum] = await Promise.all([
      api.get("/subscriptions"),
      api.get("/subscriptions/summary"),
    ]);
    setSubs(s.data);
    setSummary(sum.data);
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = useCallback(async (body) => {
    try {
      await api.post("/subscriptions", body);
      toast.success("Subscription added");
      await load();
      return true;
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Failed");
      return false;
    }
  }, [load]);

  const update = useCallback(async (id, body) => {
    try {
      await api.patch(`/subscriptions/${id}`, body);
      toast.success("Updated");
      await load();
      return true;
    } catch {
      toast.error("Failed to update");
      return false;
    }
  }, [load]);

  const changeStatus = useCallback(async (id, status) => {
    try {
      await api.patch(`/subscriptions/${id}/status`, { status });
      toast.success(`Marked ${status}`);
      await load();
    } catch {
      toast.error("Failed");
    }
  }, [load]);

  const remove = useCallback(async (id) => {
    await api.delete(`/subscriptions/${id}`);
    toast.success("Deleted");
    await load();
  }, [load]);

  const bulkAdd = useCallback(async (items) => {
    try {
      const { data } = await api.post("/subscriptions/bulk-add", items);
      toast.success(`Imported ${data.count} subscriptions`);
      await load();
      return true;
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Import failed");
      return false;
    }
  }, [load]);

  return { subs, summary, load, create, update, changeStatus, remove, bulkAdd };
}
