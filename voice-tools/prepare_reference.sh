#!/usr/bin/env bash
# Converts any recording (m4a, mp3, ogg, wav...) to a clean 24 kHz mono WAV for cloning.
# Uses the ffmpeg bundled with Remotion, so nothing else needs installing.
# Usage: bash prepare_reference.sh <input-audio> <output.wav>
set -euo pipefail
in="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
out="$(cd "$(dirname "$2")" && pwd)/$(basename "$2")"
cd "$(dirname "$0")/../studio"
npx remotion ffmpeg -hide_banner -loglevel error -y -i "$in" -ac 1 -ar 24000 -c:a pcm_s16le "$out"
echo "Prepared $out"
