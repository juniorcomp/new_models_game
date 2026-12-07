// =========================================================================
// MOTOR DE ÁUDIO PROCEDURAL (WEB AUDIO API)
// =========================================================================

let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) ctx = new AudioCtx();
  }
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function playTone(freq, duration, type = 'square', gainVal = 0.08, delay = 0, slideTo = null) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const now = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + duration + 0.025);
}

export const SoundFX = {
  unlock() {
    ensureCtx();
  },
  isMuted() {
    return muted;
  },
  toggleMute() {
    muted = !muted;
    return muted;
  },
  pickRipe(fromHigh = false) {
    const base = fromHigh ? 580 : 510;
    playTone(base, 0.07, 'triangle', 0.11, 0, base + 220);
    playTone(base + 270, 0.08, 'sine', 0.08, 0.05, base + 420);
  },
  pickBad() {
    playTone(230, 0.12, 'sawtooth', 0.065, 0, 140);
    playTone(160, 0.13, 'triangle', 0.065, 0.08, 110);
  },
  basketFull() {
    playTone(660, 0.11, 'sine', 0.09, 0);
    playTone(880, 0.17, 'sine', 0.09, 0.11);
  },
  deposit(closedCrate, hadBad) {
    playTone(200, 0.07, 'triangle', 0.12, 0, 120);
    playTone(340, 0.08, 'square', 0.05, 0.05, 420);
    if (closedCrate) {
      playTone(523.25, 0.09, 'triangle', 0.10, 0.10);
      playTone(659.25, 0.09, 'triangle', 0.10, 0.18);
      playTone(783.99, 0.14, 'triangle', 0.11, 0.26);
      playTone(1046.5, 0.18, 'sine', 0.08, 0.34);
    }
    if (hadBad) {
      playTone(190, 0.14, 'sawtooth', 0.05, 0.14, 130);
    }
  },
  goalReached() {
    playTone(523.25, 0.10, 'triangle', 0.10, 0.00);
    playTone(659.25, 0.10, 'triangle', 0.10, 0.10);
    playTone(783.99, 0.10, 'triangle', 0.10, 0.20);
    playTone(1046.5, 0.24, 'triangle', 0.11, 0.30);
  },
  drinkWater() {
    playTone(320, 0.08, 'sine', 0.09, 0.00, 520);
    playTone(390, 0.08, 'sine', 0.09, 0.12, 620);
    playTone(460, 0.12, 'sine', 0.10, 0.24, 740);
  },
  ladderPickup() {
    playTone(210, 0.06, 'triangle', 0.10, 0.00, 290);
    playTone(320, 0.07, 'triangle', 0.08, 0.06, 380);
  },
  ladderDrop() {
    playTone(260, 0.06, 'triangle', 0.10, 0.00, 170);
    playTone(150, 0.08, 'triangle', 0.08, 0.05, 110);
  },
  tooHigh() {
    playTone(280, 0.09, 'sine', 0.07, 0.00, 210);
  },
  cartLoad() {
    playTone(340, 0.06, 'triangle', 0.10, 0.00, 480);
    playTone(460, 0.08, 'sine', 0.08, 0.05, 580);
  },
  cartGrab(pushing) {
    if (pushing) {
      playTone(180, 0.07, 'triangle', 0.09, 0.00, 240);
    } else {
      playTone(220, 0.07, 'triangle', 0.09, 0.00, 150);
    }
  },
  weatherCue(isHot) {
    if (isHot) {
      playTone(392, 0.14, 'sine', 0.05, 0, 330);
    } else {
      playTone(523.25, 0.12, 'sine', 0.05, 0, 659.25);
    }
  },
  shiftBell(isEnd) {
    if (isEnd) {
      playTone(587.33, 0.14, 'triangle', 0.10, 0.00);
      playTone(523.25, 0.14, 'triangle', 0.10, 0.14);
      playTone(440.00, 0.26, 'triangle', 0.10, 0.28);
    } else {
      playTone(440.00, 0.10, 'triangle', 0.09, 0.00);
      playTone(554.37, 0.10, 'triangle', 0.09, 0.10);
      playTone(659.25, 0.18, 'triangle', 0.10, 0.20);
    }
  }
};
