#!/usr/bin/env bash
# Checks the prepared media (plan unit U3). Exits non-zero on any failure.
set -uo pipefail
cd "$(dirname "$0")/.."

FAIL=0
ok()   { echo "ok    $1"; }
fail() { echo "FAIL  $1"; FAIL=1; }
MAX_BYTES=$((25 * 1024 * 1024))

check_video() { # file expected_seconds
  local f=$1 want=$2
  if [ ! -f "$f" ]; then fail "$f missing"; return; fi
  local v a pix dur w h size
  v=$(ffprobe -v error -select_streams v:0 -show_entries stream=codec_name -of csv=p=0 "$f")
  pix=$(ffprobe -v error -select_streams v:0 -show_entries stream=pix_fmt -of csv=p=0 "$f")
  w=$(ffprobe -v error -select_streams v:0 -show_entries stream=width -of csv=p=0 "$f")
  h=$(ffprobe -v error -select_streams v:0 -show_entries stream=height -of csv=p=0 "$f")
  a=$(ffprobe -v error -select_streams a:0 -show_entries stream=codec_name -of csv=p=0 "$f")
  dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")
  size=$(wc -c < "$f" | tr -d ' ')
  [ "$v" = h264 ]    && ok "$f video codec h264"    || fail "$f video codec is '$v', want h264"
  [ "$pix" = yuv420p ] && ok "$f pixel format yuv420p" || fail "$f pixel format is '$pix', want yuv420p"
  [ "$a" = aac ]     && ok "$f audio codec aac"     || fail "$f audio codec is '$a', want aac"
  if [ -n "$h" ] && [ -n "$w" ] && [ "$h" -gt "$w" ]; then ok "$f vertical ${w}x${h}"; else fail "$f not vertical (${w}x${h})"; fi
  if awk -v d="$dur" -v w="$want" 'BEGIN{x=d-w; if(x<0)x=-x; exit !(x<=1)}'; then ok "$f duration ${dur}s (want ${want}s +-1)"; else fail "$f duration ${dur}s, want ${want}s +-1"; fi
  [ "$size" -lt "$MAX_BYTES" ] && ok "$f size $size bytes (< 25 MiB)" || fail "$f size $size bytes, over 25 MiB"
  # faststart: the moov atom must come before the media data
  if [ "$(head -c 65536 "$f" | grep -c moov)" -ge 1 ]; then ok "$f faststart"; else fail "$f moov atom not at the start (no +faststart)"; fi
}

check_video media/video/hero.mp4 44
check_video media/video/story.mp4 162.47

for f in media/site/hero-poster.jpg media/site/story-poster.jpg media/site/portrait-1.jpg; do
  [ -s "$f" ] && ok "$f exists" || fail "$f missing or empty"
done
for f in media/site/portrait-2.jpg media/site/portrait-3.jpg; do   # optional extras
  [ -s "$f" ] && ok "$f exists" || echo "note  $f not present (optional)"
done
if cmp -s media/site/hero-poster.jpg media/site/story-poster.jpg; then fail "the two posters are identical"; else ok "posters differ"; fi

for f in media/site/hero.vtt media/site/story.vtt; do
  if [ ! -s "$f" ]; then fail "$f missing or empty"; continue; fi
  head -c 6 "$f" | grep -q '^WEBVTT' && ok "$f starts with WEBVTT" || fail "$f does not start with WEBVTT"
  grep -q -- '-->' "$f" && ok "$f has cues" || fail "$f has no cues"
done

[ "$FAIL" = 0 ] && echo "ALL CHECKS PASSED" || echo "SOME CHECKS FAILED"
exit "$FAIL"
