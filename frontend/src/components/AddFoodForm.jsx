import { useState } from "react";
import { Plus } from "lucide-react";

export default function AddFoodForm({ onAdd }) {
  const [foodName, setFoodName] = useState("");
  const [storageType, setStorageType] = useState("hot");
  const [category, setCategory] = useState("Veg");

  function submit(e) {
    e.preventDefault();
    if (!foodName.trim()) return;
    onAdd({
      foodName,
      storageType,
      category,
      servingStartedAt: Math.floor(Date.now() / 1000),
    });
    setFoodName("");
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap gap-2 items-end bg-white rounded-lg p-4 shadow-sm">
      <div>
        <label className="block text-xs text-slate mb-1">Food name</label>
        <input
          value={foodName}
          onChange={(e) => setFoodName(e.target.value)}
          placeholder="e.g. Chicken curry"
          className="border rounded px-2 py-1 text-sm"
        />
      </div>
      <div>
        <label className="block text-xs text-slate mb-1">Storage</label>
        <select
          value={storageType}
          onChange={(e) => setStorageType(e.target.value)}
          className="border rounded px-2 py-1 text-sm"
        >
          <option value="hot">Hot-held</option>
          <option value="cold">Cold-held</option>
          <option value="ambient">Ambient</option>
        </select>
      </div>
      <div>
        <label className="block text-xs text-slate mb-1">Category</label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="border rounded px-2 py-1 text-sm"
        >
          <option>Veg</option>
          <option>Non-Veg</option>
        </select>
      </div>
      <button
        type="submit"
        className="flex items-center gap-1 bg-spruce text-white text-sm px-3 py-2 rounded"
      >
        <Plus size={14} /> Add food
      </button>
    </form>
  );
}
