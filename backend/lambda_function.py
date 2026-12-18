"""
FestiSafe API — single Lambda, routed by body["action"].
No framework, no API Gateway — invoked directly via a Lambda Function URL.

Actions implemented in this base version:
  - create_event      { eventName, eventDate, location, hostName }
  - add_food          { eventId, foodName, category, storageType,
                         isPerishable, preparedAt, servingStartedAt,
                         temperatureC }
  - list_food         { eventId }
  - log_temperature   { eventId, foodId, temperatureC }
  - get_event         { eventId }

Everything safety-related lives in `evaluate_food_status()` — pure
functions, no ML, easy to unit test and easy to extend per food category.
"""

import json
import uuid
import time
import boto3
from decimal import Decimal
from boto3.dynamodb.conditions import Key

dynamodb = boto3.resource("dynamodb")
events_table = dynamodb.Table("FestiSafe_Events")
food_table = dynamodb.Table("FestiSafe_FoodItems")

CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "*",
    "Access-Control-Allow-Methods": "*",
    "Content-Type": "application/json",
}

# ---------------------------------------------------------------------------
# Safety rule engine — time + temperature based. No ML, documented limits
# only. Values are deliberately conservative placeholders; swap in the
# FSSAI/FDA figures you cite in your demo before the real presentation.
# ---------------------------------------------------------------------------

# Elapsed-time limits in minutes, by storageType. Tune per category later —
# e.g. rice/biryani dishes spoil faster than dry snacks.
TIME_LIMITS_MIN = {
    "hot": {"warning": 60, "critical": 120},   # hot-held food, e.g. curry
    "cold": {"warning": 90, "critical": 180},  # cold-held food, e.g. salad
    "ambient": {"warning": 30, "critical": 60},  # left at room temp, e.g. mayo-based
}

# Temperature thresholds in Celsius (FSSAI catering guidance: hot >=63C,
# cold <=5C holding).
HOT_HOLD_MIN_C = 63
COLD_HOLD_MAX_C = 5


def evaluate_food_status(item):
    """
    Returns one of: "normal", "monitor", "urgent".
    Combines elapsed serving time with the most recent logged temperature
    (if any). Time limit is never overridden by a single good temperature
    reading — both checks apply independently and the worse one wins.
    """
    storage_type = item.get("storageType", "ambient")
    limits = TIME_LIMITS_MIN.get(storage_type, TIME_LIMITS_MIN["ambient"])

    served_at = item.get("servingStartedAt")
    elapsed_min = None
    if served_at:
        elapsed_min = (time.time() - int(served_at)) / 60.0

    status_by_time = "normal"
    if elapsed_min is not None:
        if elapsed_min >= limits["critical"]:
            status_by_time = "urgent"
        elif elapsed_min >= limits["warning"]:
            status_by_time = "monitor"

    status_by_temp = "normal"
    temp_c = item.get("temperatureC")
    if temp_c is not None:
        temp_c = float(temp_c)
        if storage_type == "hot" and temp_c < HOT_HOLD_MIN_C:
            status_by_temp = "urgent"
        elif storage_type == "cold" and temp_c > COLD_HOLD_MAX_C:
            status_by_temp = "urgent"

    order = {"normal": 0, "monitor": 1, "urgent": 2}
    worst = max([status_by_time, status_by_temp], key=lambda s: order[s])

    reason = []
    if elapsed_min is not None:
        reason.append(f"served {int(elapsed_min)} min ago (limit {limits['warning']}/{limits['critical']} min)")
    if temp_c is not None:
        reason.append(f"last reading {temp_c}°C")

    return {
        "status": worst,
        "elapsedMinutes": None if elapsed_min is None else int(elapsed_min),
        "reason": "; ".join(reason) if reason else "no data logged yet",
    }


# ---------------------------------------------------------------------------
# Handlers
# ---------------------------------------------------------------------------

def create_event(body):
    event_id = "EVT" + uuid.uuid4().hex[:8].upper()
    item = {
        "eventId": event_id,
        "eventName": body["eventName"],
        "eventDate": body.get("eventDate", ""),
        "location": body.get("location", ""),
        "hostName": body.get("hostName", ""),
        "createdAt": int(time.time()),
    }
    events_table.put_item(Item=item)
    return item


def get_event(body):
    resp = events_table.get_item(Key={"eventId": body["eventId"]})
    return resp.get("Item")


def add_food(body):
    food_id = "FOOD" + uuid.uuid4().hex[:8].upper()
    item = {
        "eventId": body["eventId"],
        "foodId": food_id,
        "foodName": body["foodName"],
        "category": body.get("category", "Veg"),
        "storageType": body.get("storageType", "ambient"),  # hot | cold | ambient
        "isPerishable": body.get("isPerishable", True),
        "preparedAt": body.get("preparedAt", int(time.time())),
        "servingStartedAt": body.get("servingStartedAt", int(time.time())),
        "temperatureC": body.get("temperatureC"),
    }
    # DynamoDB doesn't accept float — store temperature as Decimal
    if item["temperatureC"] is not None:
        item["temperatureC"] = Decimal(str(item["temperatureC"]))
    food_table.put_item(Item=item)
    return item


def list_food(body):
    resp = food_table.query(KeyConditionExpression=Key("eventId").eq(body["eventId"]))
    items = resp.get("Items", [])
    out = []
    for item in items:
        evaluation = evaluate_food_status(item)
        merged = {**item, **evaluation}
        out.append(merged)
    return out


def log_temperature(body):
    food_table.update_item(
        Key={"eventId": body["eventId"], "foodId": body["foodId"]},
        UpdateExpression="SET temperatureC = :t",
        ExpressionAttributeValues={":t": Decimal(str(body["temperatureC"]))},
    )
    resp = food_table.get_item(Key={"eventId": body["eventId"], "foodId": body["foodId"]})
    item = resp.get("Item")
    return {**item, **evaluate_food_status(item)}


ROUTES = {
    "create_event": create_event,
    "get_event": get_event,
    "add_food": add_food,
    "list_food": list_food,
    "log_temperature": log_temperature,
}


class DecimalEncoder(json.JSONEncoder):
    def default(self, o):
        if isinstance(o, Decimal):
            return int(o) if o % 1 == 0 else float(o)
        return super().default(o)


def lambda_handler(event, context):
    # Function URLs send OPTIONS preflight requests — answer them directly.
    method = event.get("requestContext", {}).get("http", {}).get("method", "POST")
    if method == "OPTIONS":
        return {"statusCode": 204, "headers": CORS_HEADERS, "body": ""}

    try:
        body = json.loads(event.get("body") or "{}")
        action = body.get("action")
        handler = ROUTES.get(action)
        if not handler:
            return _response(400, {"error": f"unknown action '{action}'"})
        result = handler(body)
        return _response(200, {"result": result})
    except KeyError as e:
        return _response(400, {"error": f"missing field: {e}"})
    except Exception as e:  # noqa: BLE001 — want every error visible in the demo
        return _response(500, {"error": str(e)})


def _response(status, payload):
    return {
        "statusCode": status,
        "headers": CORS_HEADERS,
        "body": json.dumps(payload, cls=DecimalEncoder),
    }
