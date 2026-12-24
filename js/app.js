(function () {
  'use strict';

  var MESSAGES = [
    'May this Christmas season bring you closer to all those that you treasure in your heart. Have a Merry Christmas and a Happy New Year!',
    'May the joy of the holiday season fill your heart with warmth and bring you closer to cherished moments. Wishing you a Merry Christmas and a Happy New Year!',
    'May this festive season draw you nearer to the ones you hold dear. Have a joyful Christmas and a prosperous New Year!',
    'May the spirit of Christmas draw you closer to the people who matter most. Wishing you a Merry Christmas and a Happy New Year filled with love and laughter!',
    'May the bonds of love and friendship grow stronger this Christmas. Have a Merry Christmas and a Happy New Year filled with precious moments and shared joy!',
    'May this holiday season bring you closer to the ones who make your heart glow. Wishing you a Merry Christmas and a New Year filled with love, laughter, and lasting memories!'
  ];

  function titleCase(str) {
    return str
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
      .map(function (word) {
        return word.charAt(0).toUpperCase() + word.slice(1);
      })
      .join(' ');
  }

  function cleanParam(value) {
    if (!value) return '';
    return value.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function parseQueryParams() {
    var params = new URLSearchParams(window.location.search);
    var rawName = params.get('n') || params.get('name') || '';
    var rawFrom = params.get('from') || '';
    var rawMsg = params.get('msg') || '';

    return {
      name: rawName ? titleCase(cleanParam(rawName)) : '',
      from: rawFrom ? cleanParam(rawFrom) : '',
      msg: rawMsg ? rawMsg.trim() : ''
    };
  }

  function fadeInAudio(audioEl, targetVolume, durationMs) {
    audioEl.volume = 0;
    var playPromise = audioEl.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(function () {
        // Ignore autoplay rejection if blocked by browser policy
      });
    }

    var start = performance.now();
    function step(now) {
      var progress = Math.min(1, (now - start) / durationMs);
      audioEl.volume = targetVolume * progress;
      if (progress < 1 && !audioEl.paused && !audioEl.muted) {
        window.requestAnimationFrame(step);
      }
    }
    window.requestAnimationFrame(step);
  }

  function init() {
    var data = parseQueryParams();

    var envelopeStage = document.getElementById('envelope-stage');
    var openBtn = document.getElementById('open-envelope-btn');
    var waxSeal = document.getElementById('wax-seal');
    var envelopeEyebrow = document.getElementById('envelope-eyebrow');
    var envelopeRecipient = document.getElementById('envelope-recipient');

    var cardStage = document.getElementById('card-stage');
    var nameEl = document.getElementById('name');
    var messageEl = document.getElementById('message');
    var fromEl = document.getElementById('from');

    var audioEl = document.getElementById('music');
    var audioToggle = document.getElementById('audio-toggle');

    // Populate personalized wish content safely via textContent
    var chosenMessage = data.msg || MESSAGES[Math.floor(Math.random() * MESSAGES.length)];
    messageEl.textContent = chosenMessage;

    if (data.name) {
      nameEl.textContent = data.name + '!';
      envelopeEyebrow.textContent = 'A Christmas Wish For';
      envelopeRecipient.textContent = data.name;
      envelopeRecipient.hidden = false;

      var personalizedTitle = 'Merry Christmas ' + data.name + '!';
      document.title = personalizedTitle;
      var descMeta = document.querySelector('meta[name="description"]');
      if (descMeta) {
        descMeta.setAttribute('content', personalizedTitle);
      }
    }

    if (data.from) {
      fromEl.textContent = data.from;
    }

    var isOpened = false;

    function updateAudioButton() {
      var muted = audioEl.muted || audioEl.paused;
      audioToggle.classList.toggle('is-muted', muted);
      audioToggle.setAttribute('aria-pressed', String(muted));
      audioToggle.setAttribute('aria-label', muted ? 'Unmute holiday music' : 'Mute holiday music');
    }

    function openCard() {
      if (isOpened) return;
      isOpened = true;
      openBtn.disabled = true;

      // Emit celebratory golden burst from the wax seal coordinates
      if (window.WinterScene && waxSeal) {
        var rect = waxSeal.getBoundingClientRect();
        window.WinterScene.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 60);
      }

      // Start music with a gentle fade-in directly from the user gesture
      if (audioEl) {
        fadeInAudio(audioEl, 0.55, 1800);
      }

      envelopeStage.classList.add('is-opening');

      window.setTimeout(function () {
        envelopeStage.classList.add('is-leaving');
      }, 520);

      window.setTimeout(function () {
        envelopeStage.hidden = true;
        cardStage.hidden = false;
        audioToggle.hidden = false;

        // Force layout before adding transition classes
        void cardStage.offsetWidth;
        cardStage.classList.add('is-visible');
        audioToggle.classList.add('is-visible');
        updateAudioButton();
      }, 940);
    }

    openBtn.addEventListener('click', openCard);

    audioToggle.addEventListener('click', function () {
      if (!audioEl) return;
      if (audioEl.paused) {
        audioEl.muted = false;
        fadeInAudio(audioEl, 0.55, 600);
      } else {
        audioEl.muted = !audioEl.muted;
      }
      updateAudioButton();
    });

    // Keyboard shortcut: 'M' toggles music once opened
    document.addEventListener('keydown', function (e) {
      if (!isOpened || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'm' || e.key === 'M') {
        audioToggle.click();
      }
    });

    // Gentle gold sparkle burst on scene click after card is open
    document.addEventListener('click', function (e) {
      if (!isOpened || !window.WinterScene) return;
      if (e.target.closest('button')) return;
      window.WinterScene.burst(e.clientX, e.clientY, 18);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
