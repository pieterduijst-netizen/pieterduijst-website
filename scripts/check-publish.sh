#!/bin/sh
# Local part of the plan's "Publish check". Lists the build folder (dist/ by default, or the folder
# given as the first argument) and fails when anything should not be published:
#   - a file outside the allowlist (page, styles.css, site.js, favicon.svg, fonts with licence files,
#     images and .vtt captions in media/site/)
#   - any dotfile or dotfolder, .dev.vars, .env*, source map, or .mp4
#   - a video address in index.html that is not https:
# It calls no Cloudflare command. The R2 bucket listing and the dry-run deploy are separate steps.
# Run it from anywhere: npm run check:publish

cd "$(dirname "$0")/.." || exit 2
dir="${1:-dist}"

if [ ! -d "$dir" ]; then
  echo "check-publish: $dir/ does not exist. Run npm run build first." >&2
  exit 1
fi

failures=0
fail() {
  echo "FAIL  $1"
  failures=$((failures + 1))
}

echo "Files in $dir/:"
find "$dir" -mindepth 1 | sort | sed 's/^/  /'
echo

# The loops read from files, not pipes, so the failure count survives them.
list="${TMPDIR:-/tmp}/check-publish-list.$$"
find "$dir" -mindepth 1 | sort | sed "s|^$dir/||" > "$list"

while IFS= read -r rel; do
  [ -n "$rel" ] || continue
  full="$dir/$rel"
  base="${rel##*/}"

  # Anything with a dot at the start of any path part (.env, .dev.vars, .DS_Store, .git ...)
  case "/$rel" in
    */.*) fail "$rel is a dotfile or sits in a dotfolder"; continue ;;
  esac
  case "$base" in
    *.map) fail "$rel is a source map"; continue ;;
    *.mp4) fail "$rel is a video; videos are served from the separate video host"; continue ;;
  esac
  if [ -L "$full" ]; then
    fail "$rel is a symbolic link"
    continue
  fi
  if [ -d "$full" ]; then
    case "$rel" in
      fonts | media | media/site) ;;
      *) fail "$rel is a folder outside the allowlist" ;;
    esac
    continue
  fi

  ok=0
  case "$rel" in
    index.html | styles.css | site.js | favicon.svg) ok=1 ;;
    */*.pdf) ok=0 ;;
    *.pdf) ok=1 ;; # the book PDF linked from the story, at the root only
    fonts/*/* | media/site/*/*) ok=0 ;;
    fonts/*.woff2 | fonts/*.woff | fonts/*.ttf | fonts/*.otf) ok=1 ;;
    fonts/OFL* | fonts/LICENSE* | fonts/LICENCE* | fonts/COPYING* | fonts/AUTHORS*) ok=1 ;;
    media/site/*.jpg | media/site/*.jpeg | media/site/*.png | media/site/*.webp | media/site/*.avif | media/site/*.vtt) ok=1 ;;
  esac
  [ "$ok" -eq 1 ] || fail "$rel is not on the allowlist"
done < "$list"
rm -f "$list"

# Video addresses in the page must be https:
if [ -f "$dir/index.html" ]; then
  srcs="${TMPDIR:-/tmp}/check-publish-src.$$"
  grep -oE '<(video|source)[^>]*[[:space:]]src="[^"]*"' "$dir/index.html" | sed -E 's/.*[[:space:]]src="([^"]*)"/\1/' > "$srcs"
  while IFS= read -r src; do
    [ -n "$src" ] || continue
    case "$src" in
      https://*) ;;
      *) fail "index.html has a video address that is not https: $src" ;;
    esac
  done < "$srcs"
  rm -f "$srcs"
else
  fail "index.html is missing"
fi

if [ "$failures" -gt 0 ]; then
  echo
  echo "check-publish: $failures problem(s). Do not publish."
  exit 1
fi
echo "check-publish: OK. Nothing outside the allowlist, all video addresses are https:."
