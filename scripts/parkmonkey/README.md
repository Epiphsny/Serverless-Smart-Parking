# ParkMonkey - Industrial IoT Parking Sensor Simulator.

(This is part of larger project. More information here: [Main README](../../README.md))

## Overview

This python script has been created to perform the task of mocking "parking events" for Group 10s serverless architecture project ("Park Pro").  While it has many configurable parameters, practically all of them have some default values.  So long as the pre-requisites for execution are met, it should simply run and generate mock parking events within the Park Pro system.

## Pre-requisites

In addition to some minimal python dependencies in requirements.txt, the script absolutely requires both its X509 client certificate, and the corresponding private key to fascilitate secure communications with the Park Pro backend infrastructure.  The default expected location for these two files are:

./Self-Signed/sensor-client.crt
./Self-Signed/sensor-client.key

It is unlikely (and hopefully not unexpected) that the private .key file is missing directly following a clone or pull from the repository as they are not stored insecurely in source tracking.  There should be encrypted archives elsewhere in the repository that will need to be retrieved and extracted (the passphrase has been communicated out of band) in order to obtain the .key file.

## Arguments

.\parkmonkey.py -h
usage: parkmonkey.py [-h] [--rate RATE] [--num_sensors NUM_SENSORS] [--event_url EVENT_URL] [--config_url CONFIG_URL] [--client_cert CLIENT_CERT] [--client_key CLIENT_KEY]

ParkMonkey - Realistic Parking Sensor Simulator with mTLS

options:
  -h, --help            show this help message and exit
  --rate RATE           Poisson rate (events per minute) (default: 1.0)
  --num_sensors NUM_SENSORS
                        Number of simulated sensors (default: 10)
  --event_url EVENT_URL
                        API Gateway endpoint for Sensor Event Lambda (default: https://sensors.team10parking.online/sensor-event)
  --config_url CONFIG_URL
                        Full URL to parking-structure endpoint (default: https://sensors.team10parking.online/parking-structure)
  --client_cert CLIENT_CERT
                        Path to client certificate file (PEM/CRT format) (default: ./Self-Signed/sensor-client.crt)
  --client_key CLIENT_KEY
                        Path to client private key file (unencrypted PEM format) (default: ./Self-Signed/sensor-client.key)

As seen above, effectively all parameters have been pre-configured with valid defaults for this project, but can be overridden if desired.  The poisson rate of event generation is likely to be the most utilized adjustment in its operation.  As mentioned above, without explicitly specifying the rate, it will default to ~1 event per minute.

While NUM_SENSORS is mainly an artifact left over from the initial alpha version of this utlity, the user can specify the total number of 'sensors' (and their generated IDs) the simulator will use, but they will still randomly select from the entire pool of parking spots.  By default, the number of sensors generated and referenced in the simulator operation will match the number of parking spots in the system.

## Basic Operation

When the parkmonkey.py script is start, it will attempt to establish an mTLS connection to sensors.team10parking.online/parking-structure and obtain a complete listing of all available parking spots in the system.  It then checks to see if an explicit number of sensors has been request via command argument.  If not, it sets the number of simulated parking sensors equal to that of the number of parking spots retrieved from the backend. 

It currently ignores the existing status for all parking spots within Park Pro on initialization, although this could be a potential future improvement.  For simplicity and due to time constraints, it interanlly assumes all parking spots are "available", but does keep accurate track of these states throughout the duration of its runtime.

### Simulation Logic

When an event is triggered, It first checks two 'guardrail' conditions:  If there are _no occupied_ spots, the event will deterministically be an arrival event, selecting from the list of available spots randomly.  If there are _no available_ spots, it will deterministically be a departure event, selected from the list of occupied spots randomly.  Otherwise, by default, there is a 50/50 probability it will be an arrival or a departure event, selecting randomly from each respective list.

RSO - 2026-03-03