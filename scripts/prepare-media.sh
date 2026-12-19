#!/usr/bin/env bash
# Makes the web-ready stand-in media from Pieter's own TikTok footage (plan unit U3).
# Safe to run again: it overwrites only its own outputs. Never touches media/pieter-source/.
# Captions (media/site/*.vtt) are hand-corrected after a whisper draft, so this script
# does NOT overwrite them. Set DRAFT_CAPTIONS=1 to write fresh whisper drafts to a temp
# folder (printed at the end) for comparison.
set -euo pipefail
cd "$(dirname "$0")/.."

SRC=media/pieter-source/tiktok/2025-10-01_7556308991249304865.mp4
STILLS=media/pieter-source/stills
OLD=media/pieter-source/old-site
OUT_V=media/video
OUT_S=media/site

# Cut points, in seconds in the source file (3:51.47 long).
# Hero: candidate A, 1:09 to 1:53 (44 s). Story: from 1:09 (where his own story begins, after
# the opening about the podcast and his son) to the end of the file.
HERO_START=69.0
HERO_END=113.0
STORY_START=69.0
STORY_END=231.47

# Poster frames are existing stills from the same file: two different moments.
# The hero poster is his closing smile (chosen by Benjamin over the serious frame at 1:38).
HERO_POSTER_STILL=$STILLS/2025-10-01_7556308991249304865_end_t0231p05.jpg
STORY_POSTER_STILL=$STILLS/2025-10-01_7556308991249304865_t0170p00.jpg

command -v ffmpeg >/dev/null || { echo "ffmpeg missing" >&2; exit 1; }
[ -f "$SRC" ] || { echo "source missing: $SRC" >&2; exit 1; }
mkdir -p "$OUT_V" "$OUT_S"

# Gentle 80 Hz high-pass (rumble/wind) then EBU R128 loudness to -16 LUFS, mono voice.
# Video: H.264 high profile, 1080x1920, a bit-rate cap so each file stays well under 25 MiB.
cut_video() { # start end output maxrate bufsize
  ffmpeg -hide_banner -loglevel error -y -ss "$1" -to "$2" -i "$SRC" \
    -map 0:v:0 -map 0:a:0 \
    -vf "scale=1080:1920,format=yuv420p" \
    -c:v libx264 -preset slow -crf 25 -maxrate "$4" -bufsize "$5" -profile:v high -r 30 \
    -af "highpass=f=80,loudnorm=I=-16:TP=-1.5:LRA=11" -ar 44100 -ac 1 \
    -c:a aac -b:a 96k -movflags +faststart "$3"
}
cut_video "$HERO_START" "$HERO_END" "$OUT_V/hero.mp4" 1100k 2200k
# Story is 2:42 long, so a lower cap keeps it well under 25 MiB (the source itself is only 0.47 Mbit/s).
cut_video "$STORY_START" "$STORY_END" "$OUT_V/story.mp4" 750k 1500k

# Posters: 720 px wide.
ffmpeg -hide_banner -loglevel error -y -i "$HERO_POSTER_STILL" -vf "scale=720:-2" -q:v 3 -update 1 "$OUT_S/hero-poster.jpg"
ffmpeg -hide_banner -loglevel error -y -i "$STORY_POSTER_STILL" -vf "scale=720:-2" -q:v 3 -update 1 "$OUT_S/story-poster.jpg"

# Portraits: at most 1200 px on the long side, never upscaled.
portrait() { # input output
  ffmpeg -hide_banner -loglevel error -y -i "$1" \
    -vf "scale='if(gt(iw,ih),min(1200,iw),-2)':'if(gt(iw,ih),-2,min(1200,ih))'" -q:v 3 -update 1 "$2"
}
portrait "$STILLS/2025-10-01_7556308991249304865_end_t0231p05.jpg" "$OUT_S/portrait-1.jpg"
portrait "$OLD/about-me-vierkant.jpg" "$OUT_S/portrait-2.jpg"
portrait media/pieter-source/profile-picture.jpg "$OUT_S/portrait-3.jpg"

# Panel stills for the page layout (plan unit U9). Each frame was looked at by eye.
# Story panel (4:5): his closing smile on the golf course, 2025-10-09 clip at 0:52.70. The crop
# starts 260 px down so the burned-in title at the top of that clip is cut off.
ffmpeg -hide_banner -loglevel error -y -i "$STILLS/2025-10-09_7559178347876551968_end_t0052p70.jpg" \
  -vf "crop=720:900:0:260" -q:v 3 -update 1 "$OUT_S/story-still.jpg"
# How-it-works cards (2:3): three of his own scenic frames, no text in the picture.
# 1: Setubal bay and fort hill, 2025-10-02 clip at 0:08. 2: tidal flat with gulls, 2025-10-11 clip
# at 0:05. 3: open sand and sky, 2025-10-11 clip at 0:25.
ffmpeg -hide_banner -loglevel error -y -i "$STILLS/2025-10-02_7556590784376605985_scenic_t0008p00.jpg" \
  -vf "scale=720:1280,crop=720:1080:0:100" -q:v 4 -update 1 "$OUT_S/how-1.jpg"
ffmpeg -hide_banner -loglevel error -y -i "$STILLS/2025-10-11_7560014468755787041_scenic_t0005p00.jpg" \
  -vf "crop=720:1080:0:200" -q:v 4 -update 1 "$OUT_S/how-2.jpg"
ffmpeg -hide_banner -loglevel error -y -i "$STILLS/2025-10-11_7560014468755787041_scenic_t0025p00.jpg" \
  -vf "crop=720:1080:0:200" -q:v 4 -update 1 "$OUT_S/how-3.jpg"
# Closing band (wide): he sits in autumn leaves, old-site header photo (about 2019), 1280 px wide; shown under a dark overlay, so a strong compression is fine.
ffmpeg -hide_banner -loglevel error -y -i "$OLD/header-contact.jpg" \
  -vf "scale=1280:-2" -q:v 8 -update 1 "$OUT_S/closing.jpg"

# --- BEGIN reference-layout stills (section-by-section rebuild, R1 to R14) ---
# Every crop below was checked by eye; none shows burned-in text. Sizes are about 2x the size the
# page shows them at, never more than the source has. Each file stays under about 250 KB.
still() { # input crop-filter output quality
  ffmpeg -hide_banner -loglevel error -y -i "$1" -vf "$2" -q:v "$4" -update 1 "$3"
}
# R3 cards (2:3, shown 300 x 450), one per "does this sound like you" line:
# 1 the plain-wall talk (2025-10-01, 2:43.96); 2 tidal flat with gulls (2025-10-11, 0:05);
# 3 golf course, serious, title cut off (2025-10-09, 0:46.46); 4 Sintra view (2025-10-03, 0:04, small
# source, shown small); 5 motorbike stop, soft smile, the quote at the top cut off (2025-10-24, 1:59.40);
# 6 clear water, Sardinia (2026-10-02, 0:06).
# First card: the stage photo Benjamin supplied on 2026-12-18 (media/pieter-source/provided/).
still "media/pieter-source/provided/stage-portrait.png" "crop=iw:iw*1.5:0:60,scale=720:1080" "$OUT_S/recognise-1.jpg" 4
still "$STILLS/2025-10-11_7560014468755787041_scenic_t0005p00.jpg" "crop=720:1080:0:200,scale=600:900" "$OUT_S/recognise-2.jpg" 4
still "$STILLS/2025-10-09_7559178347876551968_t0046p46.jpg" "crop=672:1008:24:272,scale=600:900" "$OUT_S/recognise-3.jpg" 4
still "$STILLS/2025-10-03_7557046324730907936_scenic_t0004p00.jpg" "crop=480:720:0:64" "$OUT_S/recognise-4.jpg" 4
still "$STILLS/2025-10-24_7564813914358238496_end_t0119p40.jpg" "crop=640:960:40:320,scale=600:900" "$OUT_S/recognise-5.jpg" 4
still "$STILLS/2026-10-02_7692106808726424864_scenic_t0006p00.jpg" "crop=576:864:0:120" "$OUT_S/recognise-6.jpg" 4
# R4 statement band (about 2:1): fort wall and the city of Setubal (2025-10-02, 0:30).
still "$STILLS/2025-10-02_7556590784376605985_scenic_t0030p00.jpg" "crop=1080:528:0:760" "$OUT_S/statement.jpg" 4
# R7 videos tile (16:9): the plain-wall talk, mid-sentence (2025-10-01, 1:00).
still "$STILLS/2025-10-01_7556308991249304865_t0060p00.jpg" "crop=1080:608:0:600,scale=906:510" "$OUT_S/videos.jpg" 4
# R8 cards (2:3, shown 380 x 570): 1 calm smile in the sun, title and caption cut off (2025-10-13,
# 9:54.50); 2 golf course, title cut off (2025-10-09, 0:19.91); 3 the plain-wall talk (2025-10-01,
# 3:03.24); 4 wide empty sand and sky (2025-10-11, 0:25).
still "$STILLS/2025-10-13_7560654892730240288_end_t0594p50.jpg" "crop=440:660:140:300" "$OUT_S/facts-1.jpg" 4
still "$STILLS/2025-10-09_7559178347876551968_t0019p91.jpg" "crop=672:1008:24:272" "$OUT_S/facts-2.jpg" 4
still "$STILLS/2025-10-01_7556308991249304865_t0183p24.jpg" "crop=1080:1620:0:150,scale=760:1140" "$OUT_S/facts-3.jpg" 4
still "$STILLS/2025-10-11_7560014468755787041_scenic_t0025p00.jpg" "crop=720:1080:0:200" "$OUT_S/facts-4.jpg" 4
# R9 booking card (16:9): the bay at Setubal from the fort hill (2025-10-02, 0:08).
still "$STILLS/2025-10-02_7556590784376605985_scenic_t0008p00.jpg" "crop=1080:608:0:630" "$OUT_S/booking.jpg" 4
# R10 call panel (16:9): the plain-wall talk, looking into the lens (2025-10-01, 1:38.35).
still "$STILLS/2025-10-01_7556308991249304865_t0098p35.jpg" "crop=1080:608:0:640,scale=906:510" "$OUT_S/call-wide.jpg" 4
# R12 timeline, "now" (square, shown 256 x 256): his closing smile (2025-10-01, 3:51.05).
still "$STILLS/2025-10-01_7556308991249304865_end_t0231p05.jpg" "crop=900:900:90:280,scale=512:512" "$OUT_S/timeline-now.jpg" 4
# --- END reference-layout stills ---

if [ "${DRAFT_CAPTIONS:-0}" = 1 ]; then
  MODEL=$HOME/.cache/whisper-modeller/ggml-small.en.bin
  TMP=$(mktemp -d)
  for n in hero story; do
    ffmpeg -hide_banner -loglevel error -y -i "$OUT_V/$n.mp4" -ar 16000 -ac 1 "$TMP/$n.wav"
    whisper-cli -m "$MODEL" -f "$TMP/$n.wav" -l en -ovtt -ml 40 -of "$TMP/$n-draft" >/dev/null 2>&1
  done
  echo "whisper drafts in $TMP (compare with $OUT_S/*.vtt; not overwritten)"
fi
echo "done"
