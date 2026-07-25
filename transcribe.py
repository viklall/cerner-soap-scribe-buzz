#!/usr/bin/env python3
"""Offline transcription for cerner-soap-scribe — no AWS/API keys required.

Usage: python3 transcribe.py <audio-file-path>
Prints JSON to stdout: {"segments": [{"start": float, "end": float, "text": str}, ...]}
"""
import sys
import json

from faster_whisper import WhisperModel

MODEL_SIZE = "tiny.en"
# Gap between segments longer than this is treated as a likely speaker turn.
TURN_GAP_SECONDS = 1.2


def transcribe(audio_path):
    model = WhisperModel(MODEL_SIZE, device="cpu", compute_type="int8")
    segments, _info = model.transcribe(audio_path, beam_size=1)

    out = []
    prev_end = None
    speaker = 0
    for seg in segments:
        if prev_end is not None and seg.start - prev_end > TURN_GAP_SECONDS:
            speaker = 1 - speaker
        out.append({
            "start": seg.start,
            "end": seg.end,
            "text": seg.text.strip(),
            "speaker": speaker,
        })
        prev_end = seg.end
    return out


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print(json.dumps({"error": "usage: transcribe.py <audio-file-path>"}))
        sys.exit(1)
    try:
        segments = transcribe(sys.argv[1])
        print(json.dumps({"segments": segments}))
    except Exception as exc:
        print(json.dumps({"error": str(exc)}))
        sys.exit(1)
