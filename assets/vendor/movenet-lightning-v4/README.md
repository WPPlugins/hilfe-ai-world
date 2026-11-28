# MoveNet SinglePose Lightning v4 model data

This directory contains the unmodified TensorFlow.js export of Google MoveNet
SinglePose Lightning v4.

`model.json` describes the model graph and references both binary weight shards:

- `group1-shard1of2.bin`
- `group1-shard2of2.bin`

Both `.bin` files are required data files. TensorFlow.js reads them when camera
play starts. Removing either file prevents the pose model from loading and
therefore disables the plugin's camera game. They are bundled so pose detection
runs in the visitor's browser without uploading camera frames or downloading
model data from a third-party service.

Upstream model and terms:
https://www.kaggle.com/models/google/movenet/tfJs/singlepose-lightning/4

The model is published under the Apache License, Version 2.0. The full license,
third-party notices, provenance, and checksums are in the parent vendor
directory.
