// Paste your Lambda Function URL here once it's created (see infra/setup.md).
const API_BASE = "https://REPLACE-ME.lambda-url.ap-south-1.on.aws/";

async function call(action, payload = {}) {
  const res = await fetch(API_BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...payload }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data.result;
}

export const api = {
  createEvent: (payload) => call("create_event", payload),
  getEvent: (eventId) => call("get_event", { eventId }),
  addFood: (payload) => call("add_food", payload),
  listFood: (eventId) => call("list_food", { eventId }),
  logTemperature: (eventId, foodId, temperatureC) =>
    call("log_temperature", { eventId, foodId, temperatureC }),
};
