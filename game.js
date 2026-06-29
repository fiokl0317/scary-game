const state = {
  sanity: 100,
  battery: 67,
  hasKey: false,
  hasPassword: false,
  mirrorScared: false,
  gameOver: false,
  audioOn: false,
  audioContext: null,
  audioNodes: null,
  stingerTimer: null,
  clockOffset: 0,
  timeSource: "LOCAL",
  logIndex: 0
};

const messages = {
  window: {
    title: "WINDOW",
    text: "THE GLASS IS COLD.\nSOMETHING BREATHES ON THE OTHER SIDE.",
    system: "WINDOW SENSOR ERROR.\nEXTERNAL VIEW BLOCKED.\nDO NOT OPEN."
  },
  bed: {
    title: "BED",
    text: "THE SHEETS ARE STILL WARM.\nTHE SHAPE UNDER THEM IS ONLY DUST. MAYBE.",
    system: "THERMAL TRACE DETECTED.\nRECENT OCCUPANCY: UNKNOWN."
  },
  cabinetEmpty: {
    title: "CABINET",
    text: "THE CABINET IS EMPTY NOW.\nITS HINGES KEEP WHISPERING.",
    system: "CONTAINER CHECK COMPLETE.\nNO NEW ITEMS FOUND."
  },
  computerLocked: {
    title: "ACCESS DENIED",
    text: "THE OLD COMPUTER ASKS FOR A KEY DISK.\nFIND THE KEY FIRST.",
    system: "TERMINAL LOCKED.\nPHYSICAL KEY REQUIRED."
  },
  doorLocked: {
    title: "DOOR LOCKED",
    text: "THE DOOR WILL NOT MOVE.\nA KEY AND PASSWORD ARE REQUIRED.",
    system: "EXIT SEQUENCE BLOCKED.\nMISSING CREDENTIALS."
  },
  mirrorAfter: {
    title: "MIRROR",
    text: "THE MIRROR SHOWS THE ROOM.\nIT DOES NOT SHOW YOU.",
    system: "REFLECTION STABILIZED.\nSUBJECT ABSENT."
  }
};

const els = {
  shell: document.getElementById("gameShell"),
  sanityFill: document.getElementById("sanityFill"),
  sanityText: document.getElementById("sanityText"),
  batteryFill: document.getElementById("batteryFill"),
  batteryText: document.getElementById("batteryText"),
  audioToggle: document.getElementById("audioToggle"),
  objectiveText: document.getElementById("objectiveText"),
  taskKey: document.getElementById("taskKey"),
  taskPassword: document.getElementById("taskPassword"),
  taskDoor: document.getElementById("taskDoor"),
  taskMirror: document.getElementById("taskMirror"),
  scanStatus: document.getElementById("scanStatus"),
  eventCode: document.getElementById("eventCode"),
  systemMessage: document.getElementById("systemMessage"),
  tagPresence: document.getElementById("tagPresence"),
  tagSignal: document.getElementById("tagSignal"),
  tempReadout: document.getElementById("tempReadout"),
  lockReadout: document.getElementById("lockReadout"),
  mirrorReadout: document.getElementById("mirrorReadout"),
  riskReadout: document.getElementById("riskReadout"),
  networkClock: document.getElementById("networkClock"),
  systemLog: document.getElementById("systemLog"),
  terminalLine: document.getElementById("terminalLine"),
  keyCard: document.getElementById("keyCard"),
  passwordCard: document.getElementById("passwordCard"),
  keyDetail: document.getElementById("keyDetail"),
  passwordDetail: document.getElementById("passwordDetail"),
  popup: document.getElementById("popup"),
  popupTitle: document.getElementById("popupTitle"),
  popupText: document.getElementById("popupText"),
  popupClose: document.getElementById("popupClose"),
  popupOk: document.getElementById("popupOk"),
  ending: document.getElementById("ending"),
  endingTitle: document.getElementById("endingTitle"),
  endingText: document.getElementById("endingText"),
  restartButton: document.getElementById("restartButton"),
  jumpScare: document.getElementById("jumpScare")
};

const initialLogs = [
  "SYSTEM STARTED",
  "ROOM DATA LOADED",
  "POWER SOURCE STABLE",
  "SANITY MONITORING ACTIVE",
  "AUDIO ANOMALY DETECTED"
];

document.querySelectorAll(".hotspot").forEach((button) => {
  button.addEventListener("click", () => handleItemClick(button.dataset.item));
});

els.popupClose.addEventListener("click", hidePopup);
els.popupOk.addEventListener("click", hidePopup);
els.restartButton.addEventListener("click", () => window.location.reload());
els.audioToggle.addEventListener("click", toggleAudio);

startClock();
syncNetworkTime();
initialLogs.forEach((entry) => addLog(entry));
showPopup("SYSTEM WARNING", "YOU ARE NOT ALONE.\nSOMETHING IS WATCHING YOU.");
render();

function handleItemClick(item) {
  if (state.gameOver) {
    return;
  }

  reduceSanity(12);
  drainBattery(2);
  playClick();

  if (state.sanity <= 0) {
    failEnding();
    return;
  }

  const actions = {
    cabinet: inspectCabinet,
    computer: inspectComputer,
    door: inspectDoor,
    mirror: inspectMirror,
    bed: () => simpleInspect("bed"),
    window: () => simpleInspect("window")
  };

  actions[item]();
  render();
}

function inspectCabinet() {
  if (state.hasKey) {
    simpleMessage(messages.cabinetEmpty);
    addLog("CABINET EMPTY");
    return;
  }

  state.hasKey = true;
  simpleMessage({
    title: "ITEM FOUND",
    text: "YOU FOUND A RUSTED KEY.\nIT FEELS WARM IN YOUR HAND.",
    system: "KEY SIGNATURE ACCEPTED.\nNEXT: ACCESS OLD COMPUTER."
  });
  addLog("ITEM ACQUIRED: KEY");
  els.terminalLine.textContent = "C:\\StrangeRoom> Key found. The old computer is waiting.";
}

function inspectComputer() {
  if (!state.hasKey) {
    simpleMessage(messages.computerLocked);
    addLog("COMPUTER ACCESS DENIED", true);
    return;
  }

  if (state.hasPassword) {
    simpleMessage({
      title: "OLD COMPUTER",
      text: "THE SCREEN REPEATS: 9847.\nTHE CURSOR BLINKS LIKE AN EYE.",
      system: "PASSWORD CACHE CONFIRMED.\nEXIT DOOR READY."
    });
    addLog("PASSWORD ALREADY STORED");
    return;
  }

  state.hasPassword = true;
  simpleMessage({
    title: "PASSWORD FOUND",
    text: "THE TERMINAL PRINTS ONE LINE:\nPASSWORD: 9847",
    system: "PASSWORD RECOVERED.\nEXIT SEQUENCE PARTIALLY RESTORED."
  });
  addLog("PASSWORD ACQUIRED: 9847");
  els.terminalLine.textContent = "C:\\StrangeRoom> Password recovered. The door lock is listening.";
}

function inspectDoor() {
  if (state.hasKey && state.hasPassword) {
    successEnding();
    return;
  }

  simpleMessage(messages.doorLocked);
  addLog("EXIT ATTEMPT FAILED", true);
}

function inspectMirror() {
  if (state.mirrorScared) {
    simpleMessage(messages.mirrorAfter);
    addLog("MIRROR SIGNAL QUIET");
    return;
  }

  state.mirrorScared = true;
  addLog("MIRROR REFLECTION MISMATCH", true);
  els.eventCode.textContent = "BREACH";
  els.systemMessage.innerHTML = "MIRROR FEED CORRUPTED.<br>FACE DETECTED WHERE NONE SHOULD EXIST.<br>RUN.";
  triggerJumpScare();
  showPopup("SYSTEM ERROR", "REFLECTION BREACH.\nDO NOT LOOK AGAIN.");
}

function simpleInspect(name) {
  simpleMessage(messages[name]);
  addLog(`${name.toUpperCase()} INSPECTED`);
}

function simpleMessage(message) {
  els.eventCode.textContent = message.title.replaceAll(" ", "_").slice(0, 12);
  els.systemMessage.innerHTML = message.system.replaceAll("\n", "<br>");
  showPopup(message.title, message.text);
  els.terminalLine.textContent = `C:\\StrangeRoom> ${message.text.replaceAll("\n", " ")}`;
}

function reduceSanity(amount) {
  state.sanity = Math.max(0, state.sanity - amount);
  document.body.style.setProperty("--shake", `${(100 - state.sanity) / 100}`);
}

function drainBattery(amount) {
  state.battery = Math.max(0, state.battery - amount);
}

function render() {
  els.sanityFill.style.width = `${state.sanity}%`;
  els.sanityText.textContent = `${state.sanity}%`;
  els.batteryFill.style.width = `${state.battery}%`;
  els.batteryText.textContent = `${state.battery}%`;

  if (state.sanity <= 32) {
    els.sanityFill.style.filter = "brightness(1.6)";
    els.shell.classList.add("low-sanity");
  }

  updateInventoryCard(els.keyCard, state.hasKey, "KEY", "FOUND");
  updateInventoryCard(els.passwordCard, state.hasPassword, "9847", "FOUND");
  updateSidePanelState();

  if (state.hasKey && state.hasPassword) {
    els.objectiveText.textContent = "Open the door. Leave before the room notices.";
  } else if (state.hasKey) {
    els.objectiveText.textContent = "Use the key on the old computer. Recover the password.";
  }
}

function updateSidePanelState() {
  els.taskKey.classList.toggle("complete", state.hasKey);
  els.taskPassword.classList.toggle("complete", state.hasPassword);
  els.taskDoor.classList.toggle("complete", state.hasKey && state.hasPassword);
  els.taskMirror.classList.toggle("alert", state.mirrorScared);

  els.keyDetail.textContent = state.hasKey ? "Rusted brass. Still warm." : "No metal signature.";
  els.passwordDetail.textContent = state.hasPassword ? "Recovered from CRT: 9847." : "Terminal locked.";

  const temperature = (9.4 - (100 - state.sanity) * 0.038).toFixed(1);
  els.tempReadout.textContent = `${temperature} C`;

  if (state.hasKey && state.hasPassword) {
    els.lockReadout.textContent = "READY";
  } else if (state.hasKey) {
    els.lockReadout.textContent = "KEYED";
  } else {
    els.lockReadout.textContent = "SEALED";
  }

  els.mirrorReadout.textContent = state.mirrorScared ? "CORRUPT" : "LIVE";
  els.mirrorReadout.classList.toggle("danger", state.mirrorScared);

  let risk = "LOW";
  if (state.sanity <= 20) {
    risk = "CRITICAL";
  } else if (state.sanity <= 40) {
    risk = "SEVERE";
  } else if (state.sanity <= 70) {
    risk = "ELEVATED";
  }
  els.riskReadout.textContent = risk;
  els.riskReadout.classList.toggle("danger", state.sanity <= 40);

  els.scanStatus.textContent = state.mirrorScared ? "BREACH" : state.sanity <= 32 ? "NOISY" : "UNSTABLE";
  els.tagPresence.textContent = state.mirrorScared ? "PRESENCE: INSIDE" : state.sanity <= 50 ? "PRESENCE: NEAR" : "PRESENCE: LOW";
  els.tagSignal.textContent = state.sanity <= 32 ? "SIGNAL: FAILING" : "SIGNAL: DIRTY";
  els.tagPresence.classList.toggle("danger", state.mirrorScared || state.sanity <= 40);
  els.tagSignal.classList.toggle("danger", state.sanity <= 32);
}

function updateInventoryCard(card, found, value, status) {
  card.classList.toggle("found", found);
  card.querySelector("strong").textContent = found ? value : "?";
  card.querySelector("small").textContent = found ? status : "NOT FOUND";
}

function showPopup(title, text) {
  els.popupTitle.textContent = title;
  els.popupText.innerHTML = text.replaceAll("\n", "<br>");
  els.popup.classList.remove("hidden");
}

function hidePopup() {
  els.popup.classList.add("hidden");
}

function addLog(text, red = false) {
  state.logIndex += 1;
  const li = document.createElement("li");
  const time = formatCurrentTime();
  li.textContent = `[${time}] ${text}`;
  if (red) {
    li.classList.add("red");
  }
  els.systemLog.appendChild(li);
  els.systemLog.scrollTop = els.systemLog.scrollHeight;
}

function startClock() {
  updateClock();
  window.setInterval(updateClock, 1000);
}

async function syncNetworkTime() {
  if (!window.fetch) {
    state.timeSource = "LOCAL";
    updateClock();
    return;
  }

  try {
    const response = await fetch("https://worldtimeapi.org/api/ip", { cache: "no-store" });
    if (!response.ok) {
      throw new Error("network time unavailable");
    }

    const data = await response.json();
    if (typeof data.unixtime !== "number") {
      throw new Error("invalid network time");
    }

    state.clockOffset = data.unixtime * 1000 - Date.now();
    state.timeSource = "NET";
    updateClock();
    addLog("NETWORK TIME SYNCED");
  } catch (error) {
    state.clockOffset = 0;
    state.timeSource = "LOCAL";
    updateClock();
    addLog("NETWORK TIME FAILED - LOCAL CLOCK ACTIVE", true);
  }
}

function updateClock() {
  els.networkClock.textContent = `${state.timeSource} ${formatCurrentTime()}`;
}

function formatCurrentTime() {
  const now = new Date(Date.now() + state.clockOffset);
  return now.toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
}

function triggerJumpScare() {
  els.jumpScare.classList.remove("hidden");
  els.jumpScare.setAttribute("aria-hidden", "false");
  playScare();

  window.setTimeout(() => {
    els.jumpScare.classList.add("hidden");
    els.jumpScare.setAttribute("aria-hidden", "true");
  }, 920);
}

function successEnding() {
  state.gameOver = true;
  addLog("EXIT SEQUENCE ACCEPTED");
  playSuccess();
  showEnding(
    "SUCCESS ENDING",
    "The key turns. The password burns across the lock: 9847. The door opens into a corridor of green terminal light. You escaped the strange room."
  );
}

function failEnding() {
  state.gameOver = true;
  addLog("SANITY LEVEL ZERO", true);
  playScare();
  showEnding(
    "FAILURE ENDING",
    "Your thoughts flatten into static. The room keeps the door, the key, the password, and finally your name."
  );
}

function showEnding(title, text) {
  els.shell.classList.add("game-over");
  els.endingTitle.textContent = title;
  els.endingText.textContent = text;
  els.ending.classList.remove("hidden");
}

function toggleAudio() {
  state.audioOn = !state.audioOn;
  els.audioToggle.setAttribute("aria-pressed", String(state.audioOn));
  els.audioToggle.textContent = state.audioOn ? "AUDIO ON" : "AUDIO OFF";

  if (state.audioOn) {
    startAmbience();
  } else {
    stopAmbience();
  }
}

function startAmbience() {
  if (state.audioNodes) {
    return;
  }

  if (!state.audioContext) {
    state.audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }

  const ctx = state.audioContext;
  if (ctx.state === "suspended") {
    ctx.resume();
  }

  const drone = ctx.createOscillator();
  const tremor = ctx.createOscillator();
  const droneGain = ctx.createGain();
  const tremorGain = ctx.createGain();
  const master = ctx.createGain();

  drone.type = "sawtooth";
  drone.frequency.value = 42;
  droneGain.gain.value = 0.035;

  tremor.type = "sine";
  tremor.frequency.value = 89;
  tremorGain.gain.value = 0.018;

  master.gain.value = 0.75;
  drone.connect(droneGain).connect(master);
  tremor.connect(tremorGain).connect(master);
  master.connect(ctx.destination);

  drone.start();
  tremor.start();

  state.audioNodes = { drone, tremor, master };
}

function stopAmbience() {
  if (!state.audioNodes) {
    return;
  }

  const nodes = state.audioNodes;
  const { drone, tremor, master } = nodes;
  const ctx = state.audioContext;
  state.audioNodes = null;
  window.clearTimeout(state.stingerTimer);
  state.stingerTimer = null;
  master.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
  window.setTimeout(() => {
    drone.stop();
    tremor.stop();
  }, 120);
}

function createNoiseBuffer(ctx, duration) {
  const frameCount = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, frameCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;

  for (let i = 0; i < frameCount; i += 1) {
    const white = Math.random() * 2 - 1;
    last = last * 0.82 + white * 0.18;
    data[i] = last;
  }

  return buffer;
}

function scheduleStinger() {
  window.clearTimeout(state.stingerTimer);
  state.stingerTimer = window.setTimeout(() => {
    playRandomStinger();
    if (state.audioOn && state.audioNodes) {
      scheduleStinger();
    }
  }, 2600 + Math.random() * 5200);
}

function playRandomStinger() {
  if (!state.audioOn || !state.audioContext) {
    return;
  }

  const ctx = state.audioContext;
  const start = ctx.currentTime;
  const hit = ctx.createOscillator();
  const hitGain = ctx.createGain();
  const burst = ctx.createBufferSource();
  const burstFilter = ctx.createBiquadFilter();
  const burstGain = ctx.createGain();

  hit.type = Math.random() > 0.5 ? "sawtooth" : "square";
  hit.frequency.setValueAtTime(45 + Math.random() * 50, start);
  hit.frequency.exponentialRampToValueAtTime(170 + Math.random() * 260, start + 0.11);
  hit.frequency.exponentialRampToValueAtTime(30 + Math.random() * 20, start + 0.7);
  hitGain.gain.setValueAtTime(0.001, start);
  hitGain.gain.exponentialRampToValueAtTime(0.075, start + 0.025);
  hitGain.gain.exponentialRampToValueAtTime(0.001, start + 0.82);

  burst.buffer = createNoiseBuffer(ctx, 0.45);
  burstFilter.type = "highpass";
  burstFilter.frequency.value = 1400;
  burstGain.gain.setValueAtTime(0.001, start);
  burstGain.gain.exponentialRampToValueAtTime(0.04, start + 0.018);
  burstGain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);

  hit.connect(hitGain).connect(ctx.destination);
  burst.connect(burstFilter).connect(burstGain).connect(ctx.destination);
  hit.start(start);
  burst.start(start);
  hit.stop(start + 0.86);
  burst.stop(start + 0.28);
}

function playClick() {
  if (!state.audioOn || !state.audioContext) {
    return;
  }

  const ctx = state.audioContext;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "square";
  osc.frequency.value = 160;
  gain.gain.value = 0.04;
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.09);
}

function playScare() {
  if (!state.audioOn || !state.audioContext) {
    return;
  }

  const ctx = state.audioContext;
  const start = ctx.currentTime;
  const scream = ctx.createOscillator();
  const sub = ctx.createOscillator();
  const noise = ctx.createBufferSource();
  const screamGain = ctx.createGain();
  const subGain = ctx.createGain();
  const noiseFilter = ctx.createBiquadFilter();
  const noiseGain = ctx.createGain();

  scream.type = "sawtooth";
  scream.frequency.setValueAtTime(880, start);
  scream.frequency.exponentialRampToValueAtTime(74, start + 0.58);
  scream.detune.setValueAtTime(-22, start);
  screamGain.gain.setValueAtTime(0.001, start);
  screamGain.gain.exponentialRampToValueAtTime(0.16, start + 0.025);
  screamGain.gain.exponentialRampToValueAtTime(0.001, start + 0.72);

  sub.type = "sine";
  sub.frequency.setValueAtTime(36, start);
  subGain.gain.setValueAtTime(0.001, start);
  subGain.gain.exponentialRampToValueAtTime(0.22, start + 0.018);
  subGain.gain.exponentialRampToValueAtTime(0.001, start + 0.38);

  noise.buffer = createNoiseBuffer(ctx, 0.8);
  noiseFilter.type = "bandpass";
  noiseFilter.frequency.value = 1800;
  noiseFilter.Q.value = 1.8;
  noiseGain.gain.setValueAtTime(0.001, start);
  noiseGain.gain.exponentialRampToValueAtTime(0.11, start + 0.012);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, start + 0.46);

  scream.connect(screamGain).connect(ctx.destination);
  sub.connect(subGain).connect(ctx.destination);
  noise.connect(noiseFilter).connect(noiseGain).connect(ctx.destination);
  scream.start(start);
  sub.start(start);
  noise.start(start);
  scream.stop(start + 0.74);
  sub.stop(start + 0.42);
  noise.stop(start + 0.5);
}

function playSuccess() {
  if (!state.audioOn || !state.audioContext) {
    return;
  }

  const ctx = state.audioContext;
  [220, 277, 330].forEach((frequency, index) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0.001, ctx.currentTime + index * 0.12);
    gain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + index * 0.12 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + index * 0.12 + 0.16);
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + index * 0.12);
    osc.stop(ctx.currentTime + index * 0.12 + 0.18);
  });
}
