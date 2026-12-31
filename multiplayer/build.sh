#!/usr/bin/env bash
# Builds the program for 64-bit ARM Linux in Docker, after its tests have passed there. The result: build/emma-multiplayer
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p build
docker run --rm --platform linux/arm64 \
  -v "$PWD":/source:ro -v "$PWD/build":/build \
  -v emma-multiplayer-target:/target -v emma-multiplayer-cargo:/usr/local/cargo/registry \
  -e CARGO_TARGET_DIR=/target -w /source rust:1-bullseye \
  sh -c 'cargo test --release --locked && cargo build --release --locked && cp /target/release/emma-multiplayer /build/'
echo "built build/emma-multiplayer"
