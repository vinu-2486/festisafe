import { useEffect, useState, useCallback } from "react";
import { api } from "./lib/api";
import FoodCard from "./components/FoodCard";
import AddFoodForm from "./components/AddFoodForm";

export default function App() {
  const [event, setEvent] = useState(null);
  const [foodItems, setFoodItems] = useState([]);
  const [error, setError] = useState(null);
  const [eventName, setEventName] = useState("Christmas Celebration 2026");

  const refreshFood = useCallback(async (eventId) => {
    try {
      const items = await api.listFood(eventId);
      setFoodItems(items);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  // Auto-refresh every 15s so elapsed-time statuses stay current without a manual reload.
  useEffect(() => {
    if (!event) return;
    const id = setInterval(() => refreshFood(event.eventId), 15000);
    return () => clearInterval(id);
  }, [event, refreshFood]);

  async function createEvent() {
    try {
      const newEvent = await api.createEvent({ eventName, location: "Chennai" });
      setEvent(newEvent);
      setFoodItems([]);
    } catch (e) {
      setError(e.message);
    }
  }

  async function addFood(payload) {
    try {
      await api.addFood({ ...payload, eventId: event.eventId });
      refreshFood(event.eventId);
    } catch (e) {
      setError(e.message);
    }
  }

  async function logTemperature(foodId, temperatureC) {
    try {
      await api.logTemperature(event.eventId, foodId, temperatureC);
      refreshFood(event.eventId);
    } catch (e) {
      setError(e.message);
    }
  }

  const counts = {
    total: foodItems.length,
    monitoring: foodItems.filter((f) => f.status !== "normal").length,
  };

  return (
    <div className="min-h-screen p-6 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-spruce mb-1">FestiSafe</h1>
      <p className="text-sm text-slate mb-6">Smart food monitoring for safer winter celebrations</p>

      {error && (
        <div className="bg-red-50 text-red-700 text-sm rounded p-3 mb-4">{error}</div>
      )}

      {!event ? (
        <div className="bg-white rounded-lg p-4 shadow-sm flex gap-2 items-end">
          <div className="flex-1">
            <label className="block text-xs text-slate mb-1">Event name</label>
            <input
              value={eventName}
              onChange={(e) => setEventName(e.target.value)}
              className="border rounded px-2 py-1 text-sm w-full"
            />
          </div>
          <button
            onClick={createEvent}
            className="bg-spruce text-white text-sm px-4 py-2 rounded"
          >
            Create event
          </button>
        </div>
      ) : (
        <>
          <div className="flex gap-4 mb-4">
            <div className="bg-white rounded-lg px-4 py-3 shadow-sm">
              <div className="text-2xl font-bold text-spruce">{counts.total}</div>
              <div className="text-xs text-slate">Food items</div>
            </div>
            <div className="bg-white rounded-lg px-4 py-3 shadow-sm">
              <div className="text-2xl font-bold text-ember">{counts.monitoring}</div>
              <div className="text-xs text-slate">Being monitored</div>
            </div>
          </div>

          <div className="mb-4">
            <AddFoodForm onAdd={addFood} />
          </div>

          <div className="grid gap-3">
            {foodItems.map((food) => (
              <FoodCard key={food.foodId} food={food} onLogTemperature={logTemperature} />
            ))}
            {foodItems.length === 0 && (
              <p className="text-sm text-slate/70">No food items yet — add one above.</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
