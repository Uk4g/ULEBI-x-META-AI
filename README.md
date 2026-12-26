# Ulebi

[ulebi.com](https://ulebi.com)

Ulebi is an AI agent designed for the hospital night shift. It helps the nurse
notice what needs attention first by bringing room-camera and microphone signals
into a local triage workflow, then preparing an organized morning handoff.

## What it is

During a night shift, a nurse may be responsible for several patient rooms at
once. Ulebi is designed to surface room events and patient requests in a clear
priority order, so the nurse can decide where to focus first. It supports
observation and handoff; it does not make care decisions.

## How it works

1. **Observe:** cameras in patient rooms provide video for pose and movement
   analysis.
2. **Listen:** room microphones capture speech for transcription and review.
3. **Triage locally:** the system combines pose, action, and speech signals to
   rank items that may need the nurse's attention.
4. **Hand off:** Ulebi organizes outstanding items into a concise morning
   handoff for the nurse.

## Models and pipeline

- **YOLO-Pose** estimates body pose from room video.
- **ST-GCN++** analyzes sequences of poses to identify movement and actions.
- **Whisper** transcribes speech from room microphones.
- **Local triage** brings these signals together and prioritizes items for
  nurse review. The output is an attention queue, not a diagnosis or treatment
  recommendation.

### Repository implementation note

The architecture above describes Ulebi's local-first system. The runnable app
currently in this repository is an earlier prototype: its vision, speech, and
triage paths use hosted Meta Model API services (SAM 3.1, Muse Voice Transcribe,
Muse Spark, and gated Muse Wonder). It does not yet implement the local
YOLO-Pose, ST-GCN++, and Whisper pipeline described above. The prototype should
not be treated as a local-only deployment.

## Privacy and human oversight

Ulebi's intended architecture keeps camera and microphone processing local to
the system, rather than sending room media to a third-party model service.
Access to room information should be limited to the care team.

Ulebi only surfaces what may need attention first. The nurse reviews the
information and always makes the final decision about patient care. Ulebi is
not a diagnostic or treatment tool and does not replace clinical judgment.

## Run the repository prototype

The app is in `app/` and requires Node.js 24.22.1 or later and pnpm 9, 10, or
11, as specified in [`app/package.json`](app/package.json). For full
configuration details, see [`docs/SELF-HOST.md`](docs/SELF-HOST.md).

```bash
cd app
pnpm install
pnpm payload migrate
pnpm dev
```

Before the first migration, set `PAYLOAD_SECRET` and an absolute `DATABASE_URL`
in the shell; the migration command does not load `.env` automatically. The
development server's first admin setup is at `/admin`. The current prototype's
model integrations use hosted Meta APIs, as noted above.
