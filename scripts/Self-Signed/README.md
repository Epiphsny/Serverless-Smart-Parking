#  Self-Signed PKI for mock "Industrial IoT Parking Sensors".

(This is part of larger project. More information here: [Main README](../../README.md))

## Overview

The files in this folder are related to the (very) simplistic PKI that has been created for the establishment of a secure "SensorsAPI" involved in the mocking of this projects "IoT Parking Sensors".  It comprises a self-signed ROOT CA certificate and key, as well as a single signed client certificate (sensor-client.*).  The public facing ROOT CA certificate, in PEM format, is loaded into a 'truststore.pem' file and staged in AWS for use in establishing an mTSL (mutual Transport Layer Security) secured API gateway.  This currently resides at FQDN sensors.team10parking.online.  While initial HTTPS connections to this endpoint are _authenticated_ and _secured_ using globally recognized, AWS-signed, SSL certificates, this API Gateway endpoint in particular enforces an additional authentication step typical of industrial IoT devices whereby it will prompt the connecting party to provide a valid, signed, client certificate which it will validate before passing any requests onto other elements within the project.  This currently only secures the activities of the 'parkmonkey' simulation script, but the basic structure can be expanded to support anything else needed.

## Specific X509 Setup

Self-Signed_commands_for_reference.txt should exist in this same directory.  These are the exact commands used with the well-known FOSS utility OpenSSL that created this minimal PKI should anyone wish to review them.

## Sensitive Private Keying Material

While generally bad practice to include cryptographic keying material in github tracking, a compromise was made to ensure the entirety of this setup was/is available to all group project members via our repo.  In this case, the sensitive private key material is encrypted within password protected archive files.  Should a team member require access to this original keying material, the passphrase for these archives has been communicated out of band.

RSO - 2026-03-03