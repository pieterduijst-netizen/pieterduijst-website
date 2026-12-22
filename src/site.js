// Video (unit U5), booking (unit U6) and contact form behaviour. No dependencies; loaded with `defer`.
//
// Video: no bytes load before a tap (preload="none" in the markup). The markup carries
// `controls` so a page without scripts can still play; this script removes them and puts
// the play pill on top instead. A tap starts playback inline with sound and captions and
// hands over to the browser's own controls. One video at a time. When a clip ends, its
// poster and play control come back. A load or play error keeps the poster and shows the
// [data-video-error] line. While a clip is in its playing state (.is-playing on its panel), its
// section carries .has-playing-video too, so the CSS can move other things out of the way without
// needing :has().
//
// Booking: nothing happens until the visitor taps [data-booking-load]. Then Cal.com's own
// embed script is loaded from Cal.com and the inline calendar is put in the reserved area.
// States (written to data-booking-state on the section, see the plan's state table):
//   idle -> loading -> ready -> booked
//   loading -> timedout (no "linkReady" within 8 s, "linkFailed", or the script is blocked)
//   timedout -> ready (a calendar that reports ready late still appears)
//   timedout -> loading (the "Show available times" button comes back, so the visitor can retry;
//   a retry never adds a second embed script, a second set of listeners or a second timer)
// Only cal.com and app.cal.com are accepted. Cal.com's EU host (cal.eu) is not supported: its
// official embed documentation does not name the EU script host or the origin setting.
// The fallback block (direct link, email) is never touched, so it shows in every state.
//
// Contact form: a real <form method="post" action="/api/contact"> that works without this script.
// With the script, the submit is taken over: the button is disabled while it sends, the body goes
// as JSON to the form's own relative address, and every outcome is shown. Success replaces the form
// with the confirmation; {ok:false,error:'invalid',field} puts a line next to that field;
// 'rate_limited' says to try later; 'check_failed' says the Turnstile check is not finished;
// anything else, a network failure or an answer that is not the expected JSON (the static preview answers 405) says it was not sent. The failure messages carry
// the TikTok link. Typed values are never cleared on failure. Every message is written with
// textContent, never as markup. All wording comes from data-text-* attributes set from content.json.
// Cal.com embed API used (help pages "Embed Events", "UTM Parameter Tracking in Embeds",
// "Embed instructions"): Cal("init"), Cal("on", { action, callback }), Cal("inline", { elementOrSelector,
// calLink, config }); events linkReady, linkFailed, bookingSuccessfulV2.
(function () {
  'use strict';

  var root = document.body;
  root.classList.remove('no-js');
  root.classList.add('js');

  // ------------------------------------------------------------------ video

  function showCaptions(video) {
    var tracks = video.textTracks || [];
    for (var i = 0; i < tracks.length; i++) {
      if (tracks[i].kind === 'captions' || tracks[i].kind === 'subtitles') {
        tracks[i].mode = 'showing';
        return;
      }
    }
  }

  function setupVideos() {
    var panels = document.querySelectorAll('.media-panel[data-video]');
    var videos = [];

    Array.prototype.forEach.call(panels, function (panel) {
      var video = panel.querySelector('video');
      var button = panel.querySelector('[data-video-play]');
      if (!video || !button) return;
      var id = panel.getAttribute('data-video');
      var errorLine = null;
      document.querySelectorAll('[data-video-error]').forEach(function (el) {
        if (el.getAttribute('data-video-error') === id) errorLine = el;
      });
      var host = panel.closest ? panel.closest('[data-section]') : null;
      var sources = video.querySelectorAll('source');
      var lastSource = sources[sources.length - 1];

      video.removeAttribute('controls');
      videos.push(video);

      function toPoster() {
        panel.classList.remove('is-playing');
        if (host) host.classList.remove('has-playing-video');
        video.removeAttribute('controls');
      }

      function fail() {
        var hadFocus = document.activeElement === video;
        if (!video.paused) video.pause();
        toPoster();
        if (errorLine) errorLine.hidden = false;
        if (hadFocus) button.focus();
      }

      // A <source> that cannot load fires "error" on the source, not on the video.
      if (lastSource) lastSource.addEventListener('error', fail);
      video.addEventListener('error', fail);

      // Starting one video (by the pill or by the browser's controls) pauses the others.
      video.addEventListener('play', function () {
        videos.forEach(function (other) {
          if (other !== video && !other.paused) other.pause();
        });
      });

      video.addEventListener('ended', function () {
        var hadFocus = document.activeElement === video;
        toPoster();
        video.load(); // resets to the start and shows the poster again (the browser may re-read the start of the file)
        if (hadFocus) button.focus();
      });

      button.addEventListener('click', function () {
        if (errorLine) errorLine.hidden = true;
        // After an earlier error, start the source selection again.
        if (video.error || video.networkState === video.NETWORK_NO_SOURCE) video.load();
        panel.classList.add('is-playing');
        if (host) host.classList.add('has-playing-video');
        video.setAttribute('controls', '');
        video.muted = false;
        showCaptions(video);
        video.focus({ preventScroll: true });
        // If the clip is partly below the screen, bring it in so its controls and captions show.
        if (video.scrollIntoView) {
          video.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
        }
        var playing;
        try {
          playing = video.play();
        } catch (e) {
          fail();
          return;
        }
        if (playing && typeof playing.catch === 'function') {
          playing.catch(function (err) {
            var name = err && err.name;
            // AbortError: paused or reloaded before it started (for example by the other video).
            if (name === 'AbortError') return;
            // NotAllowedError: the browser refused to start with sound; its own controls stay
            // visible so the visitor can press play there.
            if (name === 'NotAllowedError') return;
            fail();
          });
        }
      });
    });
  }

  // ---------------------------------------------------------------- booking

  var CAL_ORIGIN = 'https://app.cal.com';
  var CAL_SCRIPT = 'https://app.cal.com/embed/embed.js';
  var CAL_HOSTS = ['cal.com', 'app.cal.com'];
  var TIMEOUT_MS = 8000;
  var SOURCE_TAGS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];

  /** "https://cal.com/user/event" -> "user/event"; null for anything that is not a Cal.com address. */
  function calLinkFrom(href) {
    var url;
    try { url = new URL(href); } catch (e) { return null; }
    if (url.protocol !== 'https:' || CAL_HOSTS.indexOf(url.hostname) === -1) return null;
    var path = url.pathname.replace(/^\/+|\/+$/g, '');
    return path === '' ? null : path;
  }

  /** The source tags from the page address, to be stored with the booking. */
  function sourceTags() {
    var out = {};
    var params;
    try { params = new URLSearchParams(window.location.search); } catch (e) { return out; }
    SOURCE_TAGS.forEach(function (key) {
      var value = params.get(key);
      if (value) out[key] = value.slice(0, 200);
    });
    return out;
  }

  var calScript = null;
  var scriptFailed = false;

  /** The queue Cal.com's embed snippet sets up: calls wait in Cal.q until embed.js has loaded.
   *  Called again on a retry: an existing queue (and its script) is reused, never loaded twice.
   *  Only after the script itself failed to load is the queue thrown away and built again. */
  function installCal(onScriptError) {
    if (window.Cal && !scriptFailed) return window.Cal;
    if (calScript && calScript.parentNode) calScript.parentNode.removeChild(calScript);
    scriptFailed = false;
    var cal = function () { cal.q.push(arguments); };
    cal.q = [];
    cal.ns = {};
    cal.loaded = true;
    window.Cal = cal;
    var script = document.createElement('script');
    script.src = CAL_SCRIPT;
    script.async = true;
    script.addEventListener('error', function () { scriptFailed = true; onScriptError(); });
    calScript = script;
    document.head.appendChild(script);
    return cal;
  }

  function setupBooking() {
    var section = document.querySelector('[data-section="booking"]');
    if (!section) return;
    var load = section.querySelector('[data-booking-load]');
    var direct = section.querySelector('[data-booking-direct]');
    // No booking link in the content: the section stays in Idle and nothing is requested.
    if (!load || !direct) return;
    var calLink = calLinkFrom(direct.href);
    if (!calLink) {
      // Not a Cal.com address: the direct link (and the fallback block) stay visible, a load
      // control could not work, so it is hidden, and one warning says why.
      load.hidden = true;
      if (window.console && console.warn) {
        console.warn('Booking link is not on cal.com or app.cal.com, so the calendar is not loaded. The direct link stays.');
      }
      return;
    }
    var calendar = section.querySelector('[data-booking-calendar]');
    var loading = section.querySelector('[data-booking-loading]');
    var timeoutLine = section.querySelector('[data-booking-timeout]');
    if (!calendar || !loading || !timeoutLine) return;

    var state = 'idle';
    var timer = null;
    var listening = false;   // Cal("on") handlers are registered once
    var inlineQueued = false; // a Cal("inline") call is waiting for, or answered by, embed.js
    function setState(next) {
      state = next;
      section.setAttribute('data-booking-state', next);
    }
    setState('idle');
    loading.setAttribute('role', 'status');
    timeoutLine.setAttribute('role', 'status');

    function ready() {
      if (state === 'ready' || state === 'booked') return;
      clearTimeout(timer);
      var hadFocus = document.activeElement === timeoutLine;
      loading.hidden = true;
      timeoutLine.hidden = true;
      load.hidden = true;
      calendar.hidden = false;
      setState('ready');
      if (hadFocus) calendar.focus({ preventScroll: true });
    }

    function timedOut() {
      if (state !== 'loading') return;
      clearTimeout(timer);
      var hadFocus = document.activeElement === calendar;
      loading.hidden = true;
      calendar.hidden = true;
      timeoutLine.hidden = false;
      load.hidden = false; // the visitor can try again
      setState('timedout');
      if (hadFocus) timeoutLine.focus({ preventScroll: true });
    }

    function failedToLoad() {
      // linkFailed: the calendar answered but could not show the page. A retry asks again.
      inlineQueued = false;
      timedOut();
    }

    function start() {
      if (state === 'loading' || state === 'ready' || state === 'booked') return;
      clearTimeout(timer); // never two timers
      load.hidden = true;
      timeoutLine.hidden = true;
      calendar.hidden = false;
      loading.hidden = false;
      calendar.tabIndex = -1;
      timeoutLine.tabIndex = -1;
      calendar.focus({ preventScroll: true });
      setState('loading');
      timer = setTimeout(timedOut, TIMEOUT_MS);
      try {
        var hadScript = !!window.Cal && !scriptFailed;
        var Cal = installCal(function () { inlineQueued = false; listening = false; timedOut(); });
        if (!hadScript) { listening = false; inlineQueued = false; }
        if (!listening) {
          Cal('init', { origin: CAL_ORIGIN });
          Cal('on', { action: 'linkReady', callback: ready });
          Cal('on', { action: 'linkFailed', callback: failedToLoad });
          Cal('on', { action: 'bookingSuccessfulV2', callback: function () { setState('booked'); } });
          listening = true;
        }
        if (!inlineQueued) {
          // Remove what an earlier, failed attempt left in the area before asking again.
          Array.prototype.slice.call(calendar.children).forEach(function (child) {
            if (child !== loading) calendar.removeChild(child);
          });
          var config = sourceTags();
          config.theme = 'light';
          Cal('inline', { elementOrSelector: calendar, calLink: calLink, config: config });
          inlineQueued = true;
        }
      } catch (e) {
        timedOut();
      }
    }

    load.addEventListener('click', start);
  }

  // ----------------------------------------------------------- contact form

  function setupContactForm() {
    var section = document.querySelector('[data-section="booking"]');
    var form = section && section.querySelector('[data-contact-form]');
    if (!form || !window.fetch) return; // no fetch: the plain browser post still works
    var status = form.querySelector('[data-form-status]');
    var button = form.querySelector('button[type="submit"]');
    var done = section.querySelector('[data-form-done]');
    var tiktok = section.querySelector('[data-booking-tiktok]');
    if (!status || !button || !done) return;
    var FIELDS = ['name', 'email', 'message'];
    var sendLabel = button.textContent;
    var sending = false;
    var check = form.querySelector('[data-form-check]'); // the Turnstile check; it adds its answer to the form
    var CHECK_FIELD = 'cf-turnstile-response';

    function text(name) { return form.getAttribute('data-text-' + name) || ''; }

    function clearMessages() {
      status.textContent = '';
      FIELDS.forEach(function (name) {
        var line = form.querySelector('[data-form-error="' + name + '"]');
        var input = form.elements[name];
        if (line) { line.textContent = ''; line.hidden = true; }
        if (input) input.removeAttribute('aria-invalid');
      });
    }

    /** One message in the status line, with the TikTok link after it when there is one. */
    function say(message, withLink) {
      status.textContent = message;
      if (withLink && tiktok) {
        var link = document.createElement('a');
        link.href = tiktok.href;
        link.textContent = tiktok.textContent;
        status.appendChild(document.createTextNode(' '));
        status.appendChild(link);
      }
    }

    /** Bring an element into view when it is not fully inside the window (with some room under the
        sticky header and above the bottom edge); centre it, smoothly unless reduced motion. */
    function reveal(el) {
      if (!el || !el.getBoundingClientRect || !el.scrollIntoView) return;
      var box = el.getBoundingClientRect();
      var height = window.innerHeight || (document.documentElement && document.documentElement.clientHeight) || 0;
      var header = document.querySelector('.site-header');
      var top = (header && header.offsetHeight ? header.offsetHeight : 0) + 8;
      if (box.top >= top && box.bottom <= height - 24) return;
      el.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
    }

    function fieldError(field) {
      var line = form.querySelector('[data-form-error="' + field + '"]');
      var input = form.elements[field];
      if (!line || !input) return false;
      line.textContent = text('error-' + field);
      line.hidden = false;
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      reveal(line);
      return true;
    }

    /** An answer of the check works once, so ask for a new one after every try. */
    function renewCheck() {
      try { if (check && window.turnstile) window.turnstile.reset(); } catch (e) { /* the next try says the check is not finished */ }
    }

    function finish() {
      sending = false;
      button.disabled = false;
      button.textContent = sendLabel;
    }

    function show(result) {
      var data = result && result.data;
      if (data && data.ok === true && result.status === 200) {
        form.reset();
        form.hidden = true;
        done.hidden = false;
        done.focus();
        reveal(done);
      } else if (data && data.ok === false && data.error === 'invalid' && fieldError(data.field)) {
        return;
      } else if (data && data.ok === false && data.error === 'rate_limited') {
        say(text('rate-limited'), true);
        reveal(status);
      } else if (data && data.ok === false && data.error === 'check_failed') {
        say(text('check-failed'), true);
        reveal(status);
      } else {
        say(text('failed'), true);
        reveal(status);
      }
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return; // a second submit while one is in progress does nothing
      clearMessages();
      var answer = form.elements[CHECK_FIELD];
      if (check && !(answer && answer.value)) {
        say(text('check-failed'), true);
        reveal(status);
        return;
      }
      sending = true;
      var body = {};
      ['name', 'email', 'message', 'hp_x'].forEach(function (name) {
        body[name] = form.elements[name] ? form.elements[name].value : '';
      });
      if (answer) body[CHECK_FIELD] = answer.value;
      button.disabled = true;
      button.textContent = text('sending');
      fetch(form.getAttribute('action'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(body)
      }).then(function (response) {
        return response.json().then(
          function (data) { return { status: response.status, data: data }; },
          function () { return null; } // not JSON
        );
      }, function () { return null; } // network failure
      ).then(function (result) {
        finish();
        show(result);
        renewCheck();
      }).catch(function () {
        finish();
        renewCheck();
        say(text('failed'), true);
        reveal(status);
      });
    });

    // A field message goes away as soon as the visitor edits that field.
    FIELDS.forEach(function (name) {
      var input = form.elements[name];
      if (!input) return;
      input.addEventListener('input', function () {
        var line = form.querySelector('[data-form-error="' + name + '"]');
        if (line) { line.textContent = ''; line.hidden = true; }
        input.removeAttribute('aria-invalid');
      });
    });
  }

  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  // ------------------------------------------------------------ phone menu (R1)
  // Under 1200px the header links sit in a panel opened by the menu button. Escape or choosing a
  // link closes it and puts focus back on the button. Without this script the button stays hidden
  // and the links show as a row under the bar (CSS, .no-js).

  function setupMenu() {
    var header = document.querySelector('.site-header');
    var button = header && header.querySelector('[data-menu-toggle]');
    var nav = header && header.querySelector('.site-nav');
    if (!button || !nav) return;
    button.hidden = false;

    function set(open) {
      header.classList.toggle('is-open', open);
      document.documentElement.classList.toggle('menu-open', open);
      button.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    button.addEventListener('click', function () {
      set(button.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a')) set(false);
    });
    // While the panel is open, Tab cycles through the header (booking pill, menu button, links).
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab' || button.getAttribute('aria-expanded') !== 'true') return;
      var items = Array.prototype.filter.call(header.querySelectorAll('a[href], button'), function (el) {
        return el.offsetParent !== null;
      });
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      if (!header.contains(document.activeElement)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
        set(false);
        button.focus();
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth >= 1200 && button.getAttribute('aria-expanded') === 'true') set(false);
    });
  }

  setupVideos();
  setupBooking();
  setupContactForm();
  setupMenu();
})();
