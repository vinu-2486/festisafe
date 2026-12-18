import { Flame, Snowflake, AlertTriangle, Clock } from "lucide-react";

const STATUS_STYLES = {
  normal: "border-l-4 border-emerald-500 bg-white",
  monitor: "border-l-4 border-ember bg-orange-50",
  urgent: "border-l-4 border-red-600 bg-red-50",
};

const STATUS_LABEL = {
  normal: "Normal",
  monitor: "Monitor",
  urgent: "Urgent",
};

export default function FoodCard({ food, onLogTemperature }) {
  const Icon = food.storageType === "hot" ? Flame : food.storageType === "cold" ? Snowflake : Clock;

  return (
    <div className={`rounded-lg p-4 shadow-sm ${STATUS_STYLES[food.status] || STATUS_STYLES.normal}`}>
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <Icon size={18} className="text-slate" />
          <h3 className="font-semibold text-spruce">{food.foodName}</h3>
        </div>
        <span
          className={`text-xs font-medium px-2 py-1 rounded-full ${
            food.status === "urgent"
              ? "bg-red-600 text-white"
              : food.status === "monitor"
              ? "bg-ember text-white"
              : "bg-emerald-500 text-white"
          }`}
        >
          {STATUS_LABEL[food.status] || "Normal"}
        </span>
      </div>

      <p className="text-sm text-slate mt-2">
        {food.elapsedMinutes != null
          ? `Served ${food.elapsedMinutes} min ago`
          : "Not yet served"}
      </p>
      <p className="text-xs text-slate/80 mt-1">{food.reason}</p>

      {food.status === "urgent" && (
        <div className="flex items-center gap-1 text-red-700 text-xs mt-2">
          <AlertTriangle size={14} />
          <span>Exceeds safe handling guidance — check before serving more.</span>
        </div>
      )}

      <div className="flex items-center gap-2 mt-3">
        <input
          type="number"
          placeholder="Log temp °C"
          className="border rounded px-2 py-1 text-sm w-28"
          onKeyDown={(e) => {
            if (e.key === "Enter" && e.target.value) {
              onLogTemperature(food.foodId, Number(e.target.value));
              e.target.value = "";
            }
          }}
        />
        <span className="text-xs text-slate/60">press Enter to log</span>
      </div>
    </div>
  );
}
