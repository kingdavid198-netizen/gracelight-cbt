// Game sounds for all GraceLight games, made in the browser (no audio files to download).
// Students can turn them off with the button whose id is "soundBtn"; the choice is remembered.
const Sound = (() => {
  let ctx = null;
  let on = (localStorage.getItem("gameSound") || localStorage.getItem("millionaireSound")) !== "off";
  function audio(){
    if (!on) return null;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    } catch { return null; }
  }
  // One note: frequency in Hz, start offset and length in seconds.
  function note(freq, start, length, { type = "sine", volume = 0.18, slideTo = null } = {}){
    const c = audio(); if (!c) return;
    const t = c.currentTime + start;
    const osc = c.createOscillator(), gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + length);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(c.destination);
    osc.start(t); osc.stop(t + length + 0.05);
  }
  const play = {
    start(){ [392, 523, 659, 784].forEach((f, i) => note(f, i * 0.13, 0.35, { type:"triangle" })); note(1047, 0.55, 0.7, { type:"triangle", volume:0.2 }); },
    question(){ note(220, 0, 0.5, { type:"sine", volume:0.12, slideTo:330 }); note(330, 0.35, 0.6, { volume:0.08 }); },
    lock(){ note(440, 0, 0.12, { type:"square", volume:0.06 }); note(440, 0.25, 0.12, { type:"square", volume:0.06 }); note(440, 0.5, 0.12, { type:"square", volume:0.06 }); },
    correct(){ [523, 659, 784].forEach((f, i) => note(f, i * 0.1, 0.4, { type:"triangle", volume:0.2 })); note(1047, 0.32, 0.6, { type:"triangle", volume:0.16 }); },
    wrong(){ note(196, 0, 0.45, { type:"sawtooth", volume:0.12, slideTo:150 }); note(147, 0.4, 0.7, { type:"sawtooth", volume:0.12, slideTo:98 }); },
    timeUp(){ [880, 880, 880].forEach((f, i) => note(f, i * 0.22, 0.15, { type:"square", volume:0.08 })); note(220, 0.7, 0.8, { type:"sawtooth", volume:0.1, slideTo:110 }); },
    tick(){ note(1200, 0, 0.05, { type:"square", volume:0.05 }); },
    lifeline(){ note(660, 0, 0.18, { type:"sine", slideTo:990 }); note(990, 0.15, 0.25, { volume:0.12 }); },
    safe(){ [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.12, 0.5, { type:"triangle", volume:0.2 })); [659, 784, 1047].forEach(f => note(f, 0.55, 0.9, { type:"triangle", volume:0.12 })); },
    walk(){ [784, 659, 523].forEach((f, i) => note(f, i * 0.16, 0.4, { type:"triangle", volume:0.16 })); note(392, 0.5, 0.8, { type:"triangle", volume:0.14 }); },
    quickRight(){ note(784, 0, 0.12, { type:"triangle", volume:0.18 }); note(1047, 0.08, 0.2, { type:"triangle", volume:0.16 }); },
    quickWrong(){ note(180, 0, 0.25, { type:"sawtooth", volume:0.1, slideTo:120 }); },
    streak(){ [659, 784, 988, 1319].forEach((f, i) => note(f, i * 0.06, 0.18, { type:"triangle", volume:0.16 })); },
    buzzer(){ note(330, 0, 0.9, { type:"square", volume:0.09 }); note(247, 0, 0.9, { type:"square", volume:0.07 }); },
    win(){
      const tune = [523, 523, 523, 698, 880, 784, 880, 1047];
      tune.forEach((f, i) => note(f, i * 0.16, 0.3, { type:"triangle", volume:0.2 }));
      [523, 659, 784, 1047].forEach(f => note(f, 1.35, 1.6, { type:"triangle", volume:0.1 }));
    }
  };
  return {
    play(name){ try { play[name] && play[name](); } catch {} },
    get on(){ return on; },
    toggle(){ on = !on; localStorage.setItem("gameSound", on ? "on" : "off"); if (on) audio(); return on; }
  };
})();

function paintSoundButton(){
  const b = document.getElementById("soundBtn");
  if (!b) return;
  b.innerHTML = Sound.on ? '🔊 <span class="word">Sound on</span>' : '🔇 <span class="word">Sound off</span>';
  b.setAttribute("aria-label", Sound.on ? "Turn sound off" : "Turn sound on");
}
document.addEventListener("DOMContentLoaded", () => {
  const b = document.getElementById("soundBtn");
  if (b) b.onclick = () => { Sound.toggle(); paintSoundButton(); };
  paintSoundButton();
});
