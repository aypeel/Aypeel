import { Pause, Play, X as XIcon, ExternalLink, Trash2, PencilLine } from "lucide-react";

const STATUS_STYLES = {
  active: "bg-[#E8F0E9] text-[#4A7C59]",
  paused: "bg-[#FBF1DC] text-[#9A7818]",
  cancelled: "bg-[#FBE4E3] text-[#9F3A37]",
};

function StatusBadge({ status }) {
  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${STATUS_STYLES[status] || STATUS_STYLES.active}`}>
      {status}
    </span>
  );
}

function SubscriptionRow({ sub, onChangeStatus, onEdit, onDelete }) {
  return (
    <div className="card-soft flex flex-wrap items-center justify-between gap-4" data-testid={`sub-row-${sub.id}`}>
      <div className="flex-1 min-w-[200px]">
        <div className="flex items-center gap-2">
          <div className="font-semibold text-lg">{sub.name}</div>
          <StatusBadge status={sub.status} />
          {sub.detected_from === "statement" && (
            <span className="text-[10px] uppercase tracking-widest text-[#748C70]">scanned</span>
          )}
        </div>
        <div className="text-sm text-[#5C6B61] mt-1">
          {sub.category} • {sub.billing_cycle}
          {sub.next_charge_date ? ` • next ${sub.next_charge_date}` : ""}
          {sub.card_last4 ? ` • •••${sub.card_last4}` : ""}
        </div>
      </div>
      <div className="text-right">
        <div className="text-xl font-semibold" style={{ fontFamily: "Manrope" }}>
          ${sub.amount.toFixed(2)}
        </div>
        <div className="text-xs text-[#5C6B61]">{sub.currency}</div>
      </div>
      <div className="flex items-center gap-2">
        {sub.cancel_url && (
          <a
            href={sub.cancel_url}
            target="_blank"
            rel="noreferrer"
            className="text-xs flex items-center gap-1 text-[#D06D4D] hover:underline"
            data-testid={`sub-cancel-link-${sub.id}`}
          >
            Cancel page <ExternalLink className="w-3 h-3" />
          </a>
        )}
        {sub.status !== "paused" ? (
          <button
            onClick={() => onChangeStatus(sub.id, "paused")}
            className="p-2 rounded-full hover:bg-[#F5EFE5]"
            title="Pause"
            data-testid={`sub-pause-${sub.id}`}
          >
            <Pause className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={() => onChangeStatus(sub.id, "active")}
            className="p-2 rounded-full hover:bg-[#F5EFE5]"
            title="Resume"
            data-testid={`sub-resume-${sub.id}`}
          >
            <Play className="w-4 h-4" />
          </button>
        )}
        {sub.status !== "cancelled" && (
          <button
            onClick={() => onChangeStatus(sub.id, "cancelled")}
            className="p-2 rounded-full hover:bg-[#FBE4E3] text-[#9F3A37]"
            title="Mark cancelled"
            data-testid={`sub-cancel-${sub.id}`}
          >
            <XIcon className="w-4 h-4" />
          </button>
        )}
        <button
          onClick={() => onEdit(sub)}
          className="p-2 rounded-full hover:bg-[#F5EFE5]"
          title="Edit"
          data-testid={`sub-edit-${sub.id}`}
        >
          <PencilLine className="w-4 h-4" />
        </button>
        <button
          onClick={() => onDelete(sub)}
          className="p-2 rounded-full hover:bg-[#FBE4E3] text-[#9F3A37]"
          title="Delete"
          data-testid={`sub-delete-${sub.id}`}
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default function SubscriptionList({ subs, onChangeStatus, onEdit, onDelete }) {
  if (subs.length === 0) {
    return (
      <div className="card-soft text-center py-12 text-[#5C6B61]" data-testid="empty-subs">
        No subscriptions yet. Add one above or scan a statement.
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 gap-3">
      {subs.map((s) => (
        <SubscriptionRow
          key={s.id}
          sub={s}
          onChangeStatus={onChangeStatus}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}
