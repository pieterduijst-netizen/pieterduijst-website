# Pieter Duijst source media: inventory

Collected 2026-12-18 from his own TikTok account (https://www.tiktok.com/@pduijst) and the Wayback Machine copies of his old site (pieterduijst.com). Paths are relative to the project root.

**Read this first: everything from TikTok is vertical phone video (9:16).** Typical size 720x1280, a few at 1080x1920. The page design has to be built around vertical video (phone-shaped player, or a centred portrait column with a coloured or blurred background on desktop). Using it full-width as a 16:9 hero would crop it heavily and soften it. The only horizontal pictures are the old-site photos, and those are small.

Totals: 14 videos (180 MB), 22 stills (3 MB), 5 old-site images (2 MB), 1 profile picture. About 186 MB in all. No file was over 200 MB.

## How the files were checked

- Every video was probed with `ffprobe` (size, frame rate, codec, bit rate, audio stream).
- Contact sheets of frames (start, middle, end) were extracted with `ffmpeg` and looked at by eye, to check lighting, framing, burned-in text and watermark. No TikTok watermark was visible in any file. The no-watermark renditions were chosen, and the end frames of all 14 videos were looked at.
- Sound was measured, not listened to: `ffmpeg volumedetect` for level, and a 120 Hz low-pass level to flag rumble (wind). I cannot hear the audio, so "sound" notes below are measurements only. Listen to the hero clip before using it.
- Transcript timings (hero clips) come from local `whisper-cli` (small.en) plus `silencedetect` to find the pauses between sentences. I re-transcribed each proposed cut to check its first and last words. Treat times as accurate to about +/- 1 second.

## Important technical notes

1. **Codec: most videos are HEVC (H.265).** Safari plays it; Chrome and Firefox only on some machines. Before putting on the web, make an H.264 (MP4) copy of every video that goes on the page. Only two files are H.264: the Sintra and Sardinia clips.
2. **Sound on the long talking videos:** TikTok serves the HD (HEVC) versions without sound for these. For six files I put the sound from TikTok's own 540p H.264 version onto the HD picture with `ffmpeg -c copy` (nothing re-encoded, picture untouched, durations match within 0.03 s). For the part-3 video (7560654892730240288) the only version with sound that downloaded was the watermarked one, so the sound comes from it; the picture does not come from it and has no watermark.
3. **Burned-in text.** Many videos have captions or titles burned into the picture (word-by-word subtitles at the bottom, and a blue title at the top). Those cannot be removed. Cleanest talking video: `2025-10-01_7556308991249304865.mp4` (no text at all).
4. TikTok resolution is capped at 1080x1920. For 720x1280 files, do not show larger than about 400 px wide on a desktop screen, or they look soft.

## 1. Every file

### Videos (media/pieter-source/tiktok/)

Source URL is `https://www.tiktok.com/@pduijst/video/<id>`, the id is in the file name. Frame rate is 30 fps unless noted. All are vertical.

| File | Date | Size (px) | Length | MB | Bit rate | Audio | Watermark | Burned-in text | What it is and quality note |
|---|---|---|---|---|---|---|---|---|---|
| `media/pieter-source/tiktok/2025-10-01_7556308991249304865.mp4` | 2025-10-01 | 1080x1920 | 3:51 | 13.5 | 0.47 Mbps | yes (mean -29 dB) | none | none | "My son told me his generation is struggling with finding meaning". Face fills the frame, steady, soft overcast daylight, plain pale wall and window behind him, dark T-shirt. Voice level normal, no extra rumble. Ends with a warm smile. Best overall file. |
| `media/pieter-source/tiktok/2025-10-02_7556590784376605985.mp4` | 2025-10-02 | 1080x1920 | 1:20 | 12.3 | 1.2 Mbps | yes, voice-over (mean -20 dB) | none | none | "Meaning of life part 2": a slow pan over the fort and bay at Setubal, Portugal, with him speaking over it (no face on screen). 60 fps. Clean sunny blue sky and sea. Good as a calm background, but it carries a voice. |
| `media/pieter-source/tiktok/2025-10-03_7557046324730907936.mp4` | 2025-10-03 | 480x848 | 0:05 | 0.7 | 1.0 Mbps | yes, very quiet (mean -48 dB) | none | "Sintra beauty" in the first 3 s | Moorish castle wall and view over Sintra. Low resolution (480 wide): only usable small or as a blurred background. H.264. |
| `media/pieter-source/tiktok/2025-10-07_7558470998480227617.mp4` | 2025-10-07 | 1080x1920 | 7:19 | 26.0 | 0.47 Mbps | yes, quiet (mean -35 dB) | none | word-by-word captions at the bottom, throughout | "Reaction to Diary of a CEO" (75k views, the most viewed). Shirtless on a white-sand beach at Troia, turquoise sea, cap, bright sun in the frame (lens flare, face partly in shadow under the cap). Voice is quiet, beach so likely some wind: check. Not "under three minutes": it is 7:19; the story part is about 1:20 to 3:10. |
| `media/pieter-source/tiktok/2025-10-08_7558907356579400993.mp4` | 2025-10-08 | 720x1280 | 8:13 | 25.0 | 0.41 Mbps | yes (mean -28 dB) | none | "My Life Journey Part 1" title, plus captions | Life story part 1 (family, childhood, church). Outdoors by a hotel pool with palms, bright low sun, harsh light and squinting, cap worn backwards, camera held low (looks up at him). Not flattering framing. |
| `media/pieter-source/tiktok/2025-10-09_7559169093413260577.mp4` | 2025-10-09 | 720x1280 | 10:02 | 22.6 | 0.30 Mbps | yes (mean -29 dB) | none | "Wealth & Health my Truth" title, plus captions | Calm talk on money, health and wealth, on a marina quay with yachts, grey sky. Even soft light, steady, light fleece. Longest file. Lowest bit rate, so a bit soft. |
| `media/pieter-source/tiktok/2025-10-09_7559178347876551968.mp4` | 2025-10-09 | 720x1280 | 0:53 | 2.6 | 0.39 Mbps | yes (mean -34 dB) | none | "This is the meaning of life" title | Short: coffee and pastry on a golf course in Troia. Grey sky, green grass, pine trees. Calm, relaxed, big smile at the end. Short enough for a loop. |
| `media/pieter-source/tiktok/2025-10-11_7559959909140401441.mp4` | 2025-10-11 | 720x1280 | 8:14 | 33.6 | 0.54 Mbps | yes (mean -29 dB) | none | "My life yourney part 2" title (sic), plus captions | Life story part 2 (career, money, divorce). Sitting on a dune, strong sun and deep blue sky. He turns his head and adjusts his cap often, and the cap shades his eyes. Spelling "yourney" in the burned-in title. |
| `media/pieter-source/tiktok/2025-10-11_7560014468755787041.mp4` | 2025-10-11 | 720x1280 | 0:49 | 2.6 | 0.42 Mbps | yes (mean -14 dB, loud: likely music or sea) | none | none | "Serenity, nature": empty sandy tidal flat at Troia with gulls, blue sky, hills on the horizon. Very clean background. Check the sound before use. |
| `media/pieter-source/tiktok/2025-10-13_7560654892730240288.mp4` | 2025-10-13 | 720x1280 | 9:55 | 34.9 | 0.47 Mbps | yes (mean -24 dB) | none | "My life yourney part 3" title, plus captions | Life story part 3 (spiritual journey). Shirtless on a sun lounger in bright sun with green pines. Sharp, well-lit, face centred. Sound from the watermarked rendition (see note 2). |
| `media/pieter-source/tiktok/2025-10-15_7561487324488535329.mp4` | 2025-10-15 | 720x1282 | 0:25 | 2.0 | 0.63 Mbps | yes (mean -16 dB, waves) | none | "Alvor morning" title | Waves on rocks at dawn in Alvor, pink-purple sky. **The picture is a horizontal clip placed inside a vertical black frame** (black bars above and below). Needs cropping to the picture area (about 720x405) and is small. The one landscape-shaped scenic clip, but low resolution. |
| `media/pieter-source/tiktok/2025-10-18_7562595344685600033.mp4` | 2025-10-18 | 720x1280 | 0:30 | 1.9 | 0.51 Mbps | yes (mean -15 dB) | none | "Quinta do Lago" title, throughout | Walk on a boardwalk through dunes at Quinta do Lago, Algarve. Blue sky. Title is burned in over the whole clip, so it is poor for backgrounds. |
| `media/pieter-source/tiktok/2025-10-24_7564813914358238496.mp4` | 2025-10-24 | 720x1280 | 2:00 | 8.1 | 0.54 Mbps | yes (mean -26 dB, low-frequency level higher than the others: probably wind) | none | "You are always safe, protected and loved" in large white text, throughout | Motorbike stop in the Algarve hills: white beard, light riding jacket, motorbike behind. Blue sky, sunny, shaky hand-held. Cuts between landscape and his face. |
| `media/pieter-source/tiktok/2026-10-02_7692106808726424864.mp4` | 2026-10-02 | 576x1024 | 0:12 | 2.7 | 1.86 Mbps | yes (mean -38 dB) | none | "Pink beach Sardinie" in the first 3 s | Clear shallow turquoise water at La Pelosa, Sardinia, with a tower on the horizon. H.264. Small, but the cleanest "sea" image. Short (12 s). Taken a year later than the others. |

All 14 are vertical. The size column is the pixel size of the video as downloaded.

### Profile picture

| File | Source | Size | Note |
|---|---|---|---|
| `media/pieter-source/profile-picture.jpg` | TikTok profile page of @pduijst, `avatarLarger` image, fetched 2026-12-18 | 920x920 JPEG | His current avatar: a sharp, warm, smiling close-up (blue eyes, light-blue fleece), blurred cafe background, no text. Square and very tight on the face, so it works for a round avatar or a small "about" thumbnail, not as a hero. Best smiling face in the whole collection; the only limit is the 920 px size. |

### Stills (media/pieter-source/stills/)

JPEG at the full size of the source video (quality -q:v 2). File name = `<video file>_<timestamp in seconds, p = decimal point>.jpg`. I checked each one by eye: eyes open, mouth closed or nearly closed, sharp. "Text" means burned-in text in the picture.

| File (in `media/pieter-source/stills/`) | Size | Note |
|---|---|---|
| `2025-10-01_7556308991249304865_end_t0231p05.jpg` | 1080x1920 | **Best portrait.** Closing smile, eyes open, plain wall behind, no text. Slightly mid-"bye" but reads as a smile. |
| `2025-10-01_7556308991249304865_t0098p35.jpg` | 1080x1920 | Serious, mouth closed, eyes open, no text. Good poster for the hero clip. |
| `2025-10-01_7556308991249304865_t0111p90.jpg` | 1080x1920 | Same, mouth closed, intense look, no text. Inside the hero clip. |
| `2025-10-01_7556308991249304865_t0060p00.jpg` | 1080x1920 | Neutral, mouth closed, no text. |
| `2025-10-01_7556308991249304865_t0163p96.jpg` | 1080x1920 | Neutral, mouth closed, no text. |
| `2025-10-01_7556308991249304865_t0170p00.jpg` | 1080x1920 | Neutral, mouth closed, no text. |
| `2025-10-01_7556308991249304865_t0183p24.jpg` | 1080x1920 | Neutral, lips together, no text. |
| `2025-10-07_7558470998480227617_t0201p42.jpg` | 1080x1920 | Beach, cap, sun flare, mouth closed. Text: caption at the bottom. |
| `2025-10-07_7558470998480227617_t0311p29.jpg` | 1080x1920 | Beach, cap, mouth closed. Text: caption at the bottom. Face is darker (sun behind). |
| `2025-10-09_7559169093413260577_t0225p87.jpg` | 720x1280 | Marina, mouth nearly closed. Text: title at the top and a caption. |
| `2025-10-09_7559178347876551968_end_t0052p70.jpg` | 720x1280 | **Big natural smile** on the golf course. Text: title at the top. |
| `2025-10-09_7559178347876551968_t0019p91.jpg` | 720x1280 | Golf course, mouth closed. Text: title at the top. |
| `2025-10-09_7559178347876551968_t0046p46.jpg` | 720x1280 | Golf course, mouth closed. Text: title at the top. |
| `2025-10-13_7560654892730240288_end_t0594p50.jpg` | 720x1280 | Calm closed-mouth smile, bright green background. Text: title at the top. |
| `2025-10-13_7560654892730240288_t0570p14.jpg` | 720x1280 | Mouth slightly open, eyes open. Text: title and caption. Weaker. |
| `2025-10-24_7564813914358238496_end_t0119p40.jpg` | 720x1280 | Soft smile, white beard, blue sky. Text: the big white quote at the top. |
| `2025-10-02_7556590784376605985_scenic_t0008p00.jpg` | 1080x1920 | Scenic: bay and fort, Setubal. No text. |
| `2025-10-02_7556590784376605985_scenic_t0030p00.jpg` | 1080x1920 | Scenic: fort walls with the city and harbour. No text. |
| `2025-10-03_7557046324730907936_scenic_t0004p00.jpg` | 480x848 | Scenic: Sintra, small and soft. No text. |
| `2025-10-11_7560014468755787041_scenic_t0005p00.jpg` | 720x1280 | Scenic: sandy flat with gulls, hills, blue sky. No text. |
| `2025-10-11_7560014468755787041_scenic_t0025p00.jpg` | 720x1280 | Scenic: wide empty sand and sky. No text. |
| `2026-10-02_7692106808726424864_scenic_t0006p00.jpg` | 576x1024 | Scenic: turquoise water, Sardinia. No text. |

Not kept: stills where he was mid-word, squinting or had a hand on his cap.

### Old site (media/pieter-source/old-site/)

Fetched from the Wayback Machine as the raw image (`im_` capture). Capture date = the date of the archived copy of that file, not the date the photo was taken. The Exif of the 2019 files says Samsung NX3000, original 5472x3080, but only the cropped web versions were archived.

| File | Original URL | Wayback capture | Size | Note |
|---|---|---|---|---|
| `media/pieter-source/old-site/about-me-vierkant.jpg` | https://www.pieterduijst.com/wp-content/uploads/2019/12/about-me-vierkant.jpg | 2023-02-03 (web/20230203034850) | 771x550, landscape | **Best old portrait.** He smiles, looking off to the side, grey leather jacket, blue water and clear sky behind. Sharp, well lit. About 2019. Same photo session as the others. |
| `media/pieter-source/old-site/header-contact.jpg` | https://www.pieterduijst.com/wp-content/uploads/2019/12/header-contact.jpg | 2022-09-27 (web/20220927070538) | 1920x721, wide | He sits in autumn leaves, grey jacket, looking at the camera, relaxed. Wide banner shape, useful as a horizontal header (the face is on the left, the right side is empty leaves). Large file for this site (0.98 MB). |
| `media/pieter-source/old-site/home-vierkant-3.jpg` | https://www.pieterduijst.com/wp-content/uploads/2019/11/home-vierkant-3.jpg | 2023-02-03 (web/20230203030937) | 770x550 | Autumn avenue of beech trees. No person. Usable as a background (warm). |
| `media/pieter-source/old-site/homepage-vierkant-1.jpg` | https://www.pieterduijst.com/wp-content/uploads/2019/11/homepage-vierkant-1.jpg | 2023-02-03 (web/20230203033429) | 770x547 | Close-up of golden autumn leaves. No person. Background only. |
| `media/pieter-source/old-site/2011-pieter1.png` | http://www.pieterduijst.com/pieter1.png | 2011-10-08 (web/20111008062635) | 990x338 | From the 2011 "Living by Heart" site. Smiling in a salmon shirt, but placed between orange ornaments on white. It is a banner graphic, not a clean portrait. He is clearly younger (about 2011). Only useful for a timeline. |

**Could not get** (Wayback answered 404 / "not archived" twice for each, and the Wayback index (CDX) search was down with a 503 when I tried to list all images):
- `about-me-header.jpg` (https://www.pieterduijst.com/wp-content/uploads/2019/11/about-me-header.jpg, named on the 2025 home page)
- `home-header.jpg` (same folder)
- `Pieterlowres.JPG` from the 2010 "Wiebenik2" page (http://www.pieterduijst.com/Pieterlowres.JPG), the 2010 portrait
- Not checked: the testimonial pages (no photos according to `research/website.md`), the old 2009 pages, and `sharing.pieterduijst.com`. A retry later, once the Wayback index is back, may find more.

## 2. Which file for which slot

| Slot | First choice | Second choice | Why |
|---|---|---|---|
| Hero clip (30 to 45 s, talking to camera) | `tiktok/2025-10-01_7556308991249304865.mp4`, cut 1:09 to 1:53 (candidate A) | `tiktok/2025-10-07_7558470998480227617.mp4`, cut 2:33 to 3:10 (candidate D) | A is the only talking video with no text in the picture, 1080p, steady, calm light. D has a better hook but has captions and a quiet voice. |
| Story video (about 3 min) | `tiktok/2025-10-01_7556308991249304865.mp4` (3:51) | `tiktok/2025-10-07_7558470998480227617.mp4` (7:19, 75k views) | See section 3. |
| Poster image for the hero / story video | `stills/2025-10-01_7556308991249304865_t0098p35.jpg` (from inside the hero cut) | `stills/2025-10-01_7556308991249304865_t0111p90.jpg` | Same pictures as the video, so there is no jump when it starts. |
| Portrait / "about" photo (vertical) | `stills/2025-10-01_7556308991249304865_end_t0231p05.jpg` | `profile-picture.jpg` (920x920, tight close-up, best smile, but square and small) | Only 1080x1920 smile without text. |
| Portrait (horizontal) | `old-site/about-me-vierkant.jpg` (771x550) | `old-site/header-contact.jpg` (1920x721) | The only landscape pictures of him. About 2019. The first is small: use it at most about 770 px wide. |
| Section backgrounds: sea | `stills/2026-10-02_7692106808726424864_scenic_t0006p00.jpg` (576 px, soft) and the clip `tiktok/2026-10-02_7692106808726424864.mp4` | `stills/2025-10-02_7556590784376605985_scenic_t0008p00.jpg` and clip `tiktok/2025-10-02_7556590784376605985.mp4` (1080p, 60 fps, but has voice-over: mute it) | Clean turquoise water; the Setubal bay is the sharper of the two. |
| Section backgrounds: beach / open space | `stills/2025-10-11_7560014468755787041_scenic_t0025p00.jpg` and the clip `tiktok/2025-10-11_7560014468755787041.mp4` | `stills/2025-10-11_7560014468755787041_scenic_t0005p00.jpg` | Calm, mostly sky and sand, no text. |
| Section backgrounds: view / history | `stills/2025-10-02_7556590784376605985_scenic_t0030p00.jpg` | `stills/2025-10-03_7557046324730907936_scenic_t0004p00.jpg` (low resolution) | Fort and city. |
| Section backgrounds: autumn / warm | `old-site/home-vierkant-3.jpg` | `old-site/homepage-vierkant-1.jpg` | Both 770 px: fine only under a dark overlay or blurred. |
| Timeline photos (past) | `old-site/2011-pieter1.png` (2011) and `old-site/about-me-vierkant.jpg` (about 2019) | `old-site/header-contact.jpg` | Only two or three time points exist. There is nothing from before 2011 and nothing of the CEO years. |
| Road / motorbike | **Nothing usable.** | `tiktok/2025-10-24_7564813914358238496.mp4` (motorbike and hills, but with a big text quote burned in and hand-held) | The brief asked for a road or motorbike background. All the clips with a bike have text burned in. See the shot list. |
| Extra: "life story" section | Parts 1, 2, 3: `tiktok/2025-10-08_7558907356579400993.mp4`, `tiktok/2025-10-11_7559959909140401441.mp4`, `tiktok/2025-10-13_7560654892730240288.mp4` (each 8 to 10 min) | | For people who want the long version. Link, do not autoplay. |
| Extra: money vs happiness | `tiktok/2025-10-09_7559169093413260577.mp4` (10 min, calm, marina) and `tiktok/2025-10-09_7559178347876551968.mp4` (53 s, golf, short) | | |

## 3. Hero-clip candidates (do not cut the files yet, just timings)

How the times were found: transcript by `whisper-cli`, cut points set at pauses between sentences found with `silencedetect`, then each proposed cut was transcribed again to check its first and last words. Times are in minutes:seconds in the **video file** and are accurate to about 1 s. Words are the machine transcript, not proofread.

**A. "From a poor family to burnout and the search" (best), 1:09.0 to 1:53.0 (44 s)**
Video: `tiktok/2025-10-01_7556308991249304865.mp4` (no burned-in text, 1080x1920, calm light).
Words: "Personally, I come from a poor family. I've worked myself up as a businessman, as a CEO, made good money, were lucky enough to have five children and beautiful families, and then hit a burnout at 42. And the reason was I've been going to church for over 20 years to try to find the meaning of life and the truth. And going through all these different religions and different churches did not bring me the answers. And then I went on a spiritual journey and I went through all the gurus in India and America, spent time with most of the spiritual leaders for the last, again, 20 years. And I didn't get the answers either. Now I did find myself."
Why: his whole story in miniature (poor start, CEO, five children, burnout at 42, the search). It does not refer to anything the viewer has not seen. The first sentence is plain and personal. The cut starts at "Personally"; the word "Now," just before it (which came after a pause) is left out. It ends on "Now I did find myself", which works as a cliffhanger; there is a pause right after.

**C. "Money was not the way to be happy", 1:22.7 to 1:58.8 (36 s)**
Video: `tiktok/2025-10-07_7558470998480227617.mp4` (1080x1920, bottom captions burned in, beach, quiet voice).
Words: "So I would say that the thing that I've done in my life is that at 42 when I reached my burnout, I had a poor upbringing. I went for a career. I went for a lot of money and the Porsche and the big house and the swimming pool. And it destroyed my first family because my wife was a lot smarter and she didn't appreciate all these things and we grew apart. So then I found a separate family with a lady who really loves high scale living like I did. And then I found out after several years hitting my burnout that actually money and that whole lifestyle is also not the way to be happy."
Why: clear message, and very much a "money versus happiness" story. The start "So I would say" is a little talky, and "my first family" is personal, so check that Pieter is comfortable with it on a public page. Burned-in captions mean it cannot be used with the new site's own subtitles.

**D. "Five times CEO, and the trip is what counts", 2:33.1 to 3:10.3 (37 s)**
Video: `tiktok/2025-10-07_7558470998480227617.mp4` (same file, same burned-in captions).
Words: "I've been a CEO five times. I've made a million dollars once. I lost it a year later. I've been fired as a CEO. So when you look back, it actually doesn't mean anything unless the trip itself, the journey itself wasn't the fun. I've decided to travel the world. I've decided to make a lot of money so I could buy what I wanted. And once you've done it, it is actually enough. And then it's like, okay, so why do I work? Because I like to be with people. I love to do business with people, with partners, with customers. I work with colleagues and make friendships and a little bit share some of the knowledge and experience that I have with younger people."
Why: strongest first sentence of the three ("I've been a CEO five times."). The end time is the least certain (the last words are "younger people", which fall just after my last verified word, so check by ear). Captions burned in.

**Note on the three:** A is the only one without burned-in text and is my recommendation. C and D are alternatives; they come from the same captioned file. If Pieter records the proper story video later, use A's content as a script.

## 4. Best stand-in for the 3-minute story video

`media/pieter-source/tiktok/2025-10-01_7556308991249304865.mp4` (id 7556308991249304865, 3:51, 1080x1920, 13.5 MB). Reasons:
- It is the only long one with no text burned in, so subtitles or a title can be added freely.
- 1080p, steady, plain pale background, soft even light: it looks the cleanest of all.
- It tells the whole story, start to end, in 3:51: poor family, CEO, five children, burnout at 42, 20 years of church and gurus, "the answer is inside", "the meaning of life is life itself", and ends with an invitation ("leave me a message") and a smile.
- Weak points: it starts by explaining a podcast and his son ("Diary of a CEO", "my son Benjamin") for the first minute, and the personal story only starts at 1:09. A page could start the player at 1:09 (A) and let the viewer scroll back. The text of the opening is about a podcast, not about him.
- The brief said id 7558470998480227617 (75k views) tells his story "in under three minutes": it does not, the file is 7:19, with captions. It is the second choice, and it is the one with the most views.

## 5. What is missing: shot list for Pieter with a phone

All shots on a phone held **horizontally (landscape, 16:9)** unless stated, in 4K or 1080p, with the phone on something steady (tripod, a wall, a stack of books), not hand-held. Face the light.

1. **Hero clip, 30 to 45 seconds, talking to camera.** Phone on a stand at eye height, landscape, one single take. Soft daylight from a window or in shade, plain wall or a calm view behind him. Say his story in about 40 seconds: where he started, what happened at 42, what he found. No caption and no title burned in: the site will add its own.
2. **The proper story video, about 3 minutes, landscape.** Same set-up, indoors in a quiet room with no wind, calm background (a bookshelf or a plain wall). Clip-on microphone if possible. Look at the lens, not at the screen.
3. **Portrait photos.** Horizontal and vertical, from the same session: (a) looking at the camera with a calm smile, (b) laughing, (c) looking away into the distance, (d) a close-up of hands or him walking. Outdoors in soft light (cloudy or one hour after sunrise), no cap, no sunglasses, a plain jacket or shirt, a simple background. Ask someone to take them, not a selfie.
4. **Wide-angle nature, landscape, 10 to 15 seconds each, no text, no talking, phone on a steady surface:** the sea (waves, slowly), a beach at morning or evening, forest or trees moving in the wind, a hill view or path.
5. **Motorbike / road:** the bike parked with a view behind it (a still photo and a 10 s clip), the road ahead through the windscreen or helmet camera, his hands on the handlebars. Landscape. No text.
6. **Detail shots for a mood board:** coffee in the morning, his boots, a notebook, his hands, a golf ball and club, sauna steam. Each 5 to 8 seconds.
7. **Family / people (only if he wants it, and with permission):** him with one of his sons (he has five), as a photo, landscape and vertical.
8. **Old photos:** scan or photograph prints from his CEO years (a conference, a work trip, a family photo) for the timeline; also a decent photo from each decade. None of these exist digitally in this folder.
9. **Short vertical clips are still useful:** 3 to 5 phone clips of 15 to 30 s of him talking in the same plain spot, for a section that shows them as a phone-shaped carousel. These can be the same as the TikTok style but without burned-in captions.
10. **Ask Pieter:** the original, full-size file of the `about-me` / `header-contact` photos from 2019 (the camera was a Samsung NX3000; the originals are 5472x3080), and the one from the 2010 site (`Pieterlowres.JPG`), and the `about-me-header.jpg`.

## 6. Spend

treg was not used. Spend $0.00. yt-dlp worked for every download.
