#   ParkMonkey simulation script.  Intent is to simulate 'real-world' IoT parking sensors deployed throughout 
#       a hypothetical parking lot (or a thousand) and generate pseudo-random parking events that our 
#       serverless app ingests and processes.
#
#   Required packages: pip install -r requirements.txt

import time
import random
import numpy as np
import argparse
import requests
import os
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

# Found this particular example online...
class ExplicitAction(argparse.Action):
    """Custom action that marks when an argument was explicitly provided."""
    def __call__(self, parser, namespace, values, option_string=None):
        setattr(namespace, self.dest, values)
        # Also set a companion flag: _explicit_<argname> = True
        setattr(namespace, f"_explicit_{self.dest}", True)

# Configurable parameters..?
parser = argparse.ArgumentParser(
    description="ParkMonkey - Realistic Parking Sensor Simulator with mTLS",
    formatter_class=argparse.ArgumentDefaultsHelpFormatter  # shows defaults in --help
)
parser.add_argument("--rate", type=float, default=1.0, help="Poisson rate (events per minute)")
parser.add_argument("--num_sensors", type=int, default=10, action=ExplicitAction, help="Number of simulated sensors")

# Sensor event endpoint (POST)
parser.add_argument(
    "--event_url",
    type=str,
    default="https://sensors.team10parking.online/sensor-event",
    help="API Gateway endpoint for Sensor Event Lambda"
)

# Parking structure endpoint (GET)
parser.add_argument(
    "--config_url",
    type=str,
    default="https://sensors.team10parking.online/parking-structure",
    help="Full URL to parking-structure endpoint"
)

# Client certificate and key paths..
default_cert = os.path.expanduser("./Self-Signed/sensor-client.crt")
default_key  = os.path.expanduser("./Self-Signed/sensor-client.key")

parser.add_argument(
    "--client_cert",
    type=str,
    default=default_cert,
    help="Path to client certificate file (PEM/CRT format)"
)

parser.add_argument(
    "--client_key",
    type=str,
    default=default_key,
    help="Path to client private key file (unencrypted PEM format)"
)

args = parser.parse_args()


LOTS = []
SPOTS = {}
STATUSES = ["occupied", "available"]


# ────────────────────────────────────────
# Create mTLS authenticated session for all SensorAPI interactions...
# ────────────────────────────────────────
def create_mtls_session(cert_path, key_path):
    session = requests.Session()
    retries = Retry(total=3, backoff_factor=1, status_forcelist=[429, 500, 502, 503, 504])
    session.mount("https://", HTTPAdapter(max_retries=retries))
    session.cert = (cert_path, key_path)  
    session.headers.update({"Accept": "application/json", "Content-Type": "application/json"})
    return session

mtls_session = create_mtls_session(args.client_cert, args.client_key)

# ────────────────────────────────────────
# Fetch dynamic parking structure.
# ────────────────────────────────────────
print(f"Fetching parking structure from {args.config_url} using mTLS session with cert: {args.client_cert}")

try:

    # Make the GET request with client cert + key...
    response = mtls_session.get(
        args.config_url, 
        headers={"Accept": "application/json"},
        timeout=10
    )

    response.raise_for_status()  # Raise exception on 4xx/5xx responses...

    data = response.json()

    LOTS = data.get("lots", LOTS)
    SPOTS = data.get("spots", SPOTS)
    spot_num = sum(len(s) for s in SPOTS.values())

    # Simple in-memory state tracking for spots?
    spot_status = {}  # spot_id -> "available" | "occupied"

    # Initialize all spots as available based on assumption :-/ This is already getting pretty complicated...
    for lot_id, spots in SPOTS.items():
        for spot_id in spots:
            spot_status[spot_id] = "available"

    print(f"Initialized state for {len(spot_status)} spots (all available)")

    print("Successfully loaded dynamic configuration.")
    print(f"Loaded {len(LOTS)} lots and {spot_num} spots.")

    if getattr(args, "_explicit_num_sensors", False):
        print("User explicitly provided --num_sensors")
        actual_sensor_num = args.num_sensors
    else:
        print("Using number of SPOTS for number of sensors, 1:1")
        actual_sensor_num = spot_num

except requests.exceptions.SSLError as ssl_err:
    print(f"SSL/mTLS error: {ssl_err}")
    print("Check: cert/key paths correct? Cert valid/not expired? CA trusted by API Gateway?")
except requests.exceptions.RequestException as req_err:
    print(f"Request failed: {req_err}")
except ValueError as json_err:
    print(f"Invalid JSON response: {json_err}")
except Exception as e:
    print(f"Unexpected error during fetch: {e}")

# ────────────────────────────────────────
#  Kinda not-dumb parking event generator...
# ────────────────────────────────────────
def generate_event(sensor_id):
    if not LOTS:
        return None

    # Collect current state counts (cheap to compute each time since we smol.)
    # 10s of 1000s of spots may change that assumption...
    occupied_spots = []
    available_spots = []

    for lot_id in LOTS:
        for spot_id in SPOTS.get(lot_id, []):
            current_status = spot_status.get(spot_id, "available")  # default to available if missing?
            if current_status == "occupied":
                occupied_spots.append((lot_id, spot_id))
            else:
                available_spots.append((lot_id, spot_id))

    num_occupied = len(occupied_spots)
    num_available = len(available_spots)

    if num_available == 0 and num_occupied == 0:
        print("Something is very wrong, we have no occupied OR available spots!")
        return None  # This really should never happen...

    # Guardrails first...
    if num_available == 0:
        # No free spots, so must be departure...
        lot_id, spot_id = random.choice(occupied_spots)
        status = "available"
        spot_status[spot_id] = status
    elif num_occupied == 0:
        # No occupied spots, must be arrival...
        lot_id, spot_id = random.choice(available_spots)
        status = "occupied"
        spot_status[spot_id] = status
    else:
        # Normal case: 50/50 chance?
        if random.random() < 0.5:
            # Arrival...
            lot_id, spot_id = random.choice(available_spots)
            status = "occupied"
            spot_status[spot_id] = status
        else:
            # Departure...
            lot_id, spot_id = random.choice(occupied_spots)
            status = "available"
            spot_status[spot_id] = status

    return {
        "sensorId": f"sensor-{sensor_id:04d}",
        "lotId": lot_id,
        "spotId": spot_id,
        "status": status,
        "timestamp": int(time.time()),
    }

# ────────────────────────────────────────
#  ParkMonkey Simulator Init.
# ────────────────────────────────────────
print("Starting simulator...")
print(f"Config: rate={args.rate} evt/min → ~{60/args.rate:.1f} s between events (avg)")
print(f"Available lots: {LOTS}")
print(f"Total spots across lots: {spot_num}")
print("Press Ctrl+C to stop.\n")

while True:
    # Poisson inter-arrival time (in seconds)
    inter_arrival = np.random.exponential(60 / args.rate)  # Convert rate to seconds
    time.sleep(inter_arrival)
    
    sensor_id = random.randint(1, actual_sensor_num)
    event = generate_event(sensor_id)
    if event:
        try:
            response = mtls_session.post(args.event_url, json=event, timeout=10)
            response.raise_for_status()
            print(f"Sent event: {event} | Status: {response.status_code}")
            #print(f"Sent event: {event} | Status: NOT REAL YET.")      
        except requests.exceptions.RequestException as e:
            print(f"Error sending event: {e} | Event: {event}")
