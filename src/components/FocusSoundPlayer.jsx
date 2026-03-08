import React, { useState, useRef, useEffect, useCallback } from 'react';

// ─── Noise buffer factories ─────────────────────────────────────────────────
// Use long buffers (≥10 s) so the loop point is imperceptible

function makeWhiteBuffer(ctx) {
    const len = ctx.sampleRate * 10;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
}

function makeBrownBuffer(ctx) {
    const len = ctx.sampleRate * 10;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        d[i] = (last + 0.02 * w) / 1.02;
        last = d[i];
        d[i] *= 3.5;
    }
    return buf;
}

function makePinkBuffer(ctx) {
    const len = ctx.sampleRate * 10;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
    }
    return buf;
}

function makeSource(ctx, buffer) {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    return src;
}

// ─── Sound definitions ──────────────────────────────────────────────────────
const SOUNDS = [
    { id: 'rain', emoji: '�️', name: 'Drizzle', desc: 'Soft light rain' },
    { id: 'ocean', emoji: '🌊', name: 'Ocean', desc: 'Rolling waves' },
    { id: 'forest', emoji: '🌿', name: 'Forest', desc: 'Wind in trees' },
    { id: 'fire', emoji: '🏕️', name: 'Campfire', desc: 'Gentle camp fire' },
    { id: 'white', emoji: '🤍', name: 'White Noise', desc: 'Pure focus noise' },
    { id: 'cafe', emoji: '☕', name: 'Café', desc: 'Ambient chatter' },
];

// ─── Build sound graph, return ALL stoppable nodes ──────────────────────────
function buildSound(ctx, id, masterGain) {
    const allNodes = []; // everything that needs .stop() on cleanup

    const startSrc = (src) => { src.start(); allNodes.push(src); return src; };
    const startOsc = (osc) => { osc.start(); allNodes.push(osc); return osc; };

    switch (id) {
        case 'rain': {
            // Soft drizzle: pink noise → gentle highpass → narrow bandpass
            // at lower freq than heavy rain, low gain, subtle LFO breath
            const pinkBuf = makePinkBuffer(ctx);
            const src = makeSource(ctx, pinkBuf);

            // Gentle highpass — keep only the hiss, cut the boom
            const hp = ctx.createBiquadFilter();
            hp.type = 'highpass'; hp.frequency.value = 800;

            // Soft bandpass around 1400 Hz (light drizzle texture)
            const bp = ctx.createBiquadFilter();
            bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 1.2;

            // Low shelf to soften harsh highs
            const shelf = ctx.createBiquadFilter();
            shelf.type = 'highshelf'; shelf.frequency.value = 5000; shelf.gain.value = -8;

            // Low master gain — drizzle is quiet
            const g = ctx.createGain(); g.gain.value = 0.9;

            // Gentle breathing LFO (~0.08 Hz = ~12 s) — rain intensity varies slightly
            const lfo = ctx.createOscillator();
            lfo.type = 'sine'; lfo.frequency.value = 0.08;
            const lfoG = ctx.createGain(); lfoG.gain.value = 0.15;
            lfo.connect(lfoG); lfoG.connect(g.gain);

            src.connect(hp); hp.connect(bp); bp.connect(shelf); shelf.connect(g); g.connect(masterGain);
            startSrc(src); startOsc(lfo);
            break;
        }

        case 'ocean': {
            const brownBuf = makeBrownBuffer(ctx);
            const src = makeSource(ctx, brownBuf);

            const lp = ctx.createBiquadFilter();
            lp.type = 'lowpass'; lp.frequency.value = 600;

            const amp = ctx.createGain(); amp.gain.value = 1.6;

            // Slow LFO (~0.12 Hz = ~8 s cycle) → wave rhythm
            const lfo = ctx.createOscillator();
            lfo.type = 'sine'; lfo.frequency.value = 0.12;
            const lfoG = ctx.createGain(); lfoG.gain.value = 0.55;
            lfo.connect(lfoG); lfoG.connect(amp.gain);

            src.connect(lp); lp.connect(amp); amp.connect(masterGain);
            startSrc(src); startOsc(lfo);
            break;
        }

        case 'forest': {
            // Wind layer: pink noise bandpassed
            const pinkBuf = makePinkBuffer(ctx);
            const wind = makeSource(ctx, pinkBuf);
            const windF = ctx.createBiquadFilter();
            windF.type = 'bandpass'; windF.frequency.value = 700; windF.Q.value = 0.35;
            const windG = ctx.createGain(); windG.gain.value = 1.3;

            // Gust LFO (~0.06 Hz = ~17 s)
            const gustLfo = ctx.createOscillator();
            gustLfo.type = 'sine'; gustLfo.frequency.value = 0.06;
            const gustG = ctx.createGain(); gustG.gain.value = 0.35;
            gustLfo.connect(gustG); gustG.connect(windG.gain);

            wind.connect(windF); windF.connect(windG); windG.connect(masterGain);
            startSrc(wind); startOsc(gustLfo);

            // High shimmer (leaves rustling) — separate white noise source
            const whiteBuf = makeWhiteBuffer(ctx);
            const shimmer = makeSource(ctx, whiteBuf);
            const shF = ctx.createBiquadFilter();
            shF.type = 'highpass'; shF.frequency.value = 5000;
            const shG = ctx.createGain(); shG.gain.value = 0.15;
            shimmer.connect(shF); shF.connect(shG); shG.connect(masterGain);
            startSrc(shimmer);
            break;
        }

        case 'fire': {
            // ── Gentle campfire ──

            // Warm low base: heavy lowpass on brown noise
            const brownBuf = makeBrownBuffer(ctx);
            const base = makeSource(ctx, brownBuf);
            const baseLp = ctx.createBiquadFilter();
            baseLp.type = 'lowpass'; baseLp.frequency.value = 400;
            const baseG = ctx.createGain(); baseG.gain.value = 1.0;
            // Very slow flame flicker LFO (~0.07 Hz = 14 s)
            const flameLfo = ctx.createOscillator();
            flameLfo.type = 'sine'; flameLfo.frequency.value = 0.07;
            const flameG = ctx.createGain(); flameG.gain.value = 0.2;
            flameLfo.connect(flameG); flameG.connect(baseG.gain);
            base.connect(baseLp); baseLp.connect(baseG); baseG.connect(masterGain);
            startSrc(base); startOsc(flameLfo);

            // Warm mid tone: pink noise softly bandpassed around 350 Hz
            const pinkBuf = makePinkBuffer(ctx);
            const mid = makeSource(ctx, pinkBuf);
            const midF = ctx.createBiquadFilter();
            midF.type = 'bandpass'; midF.frequency.value = 350; midF.Q.value = 0.8;
            const midG = ctx.createGain(); midG.gain.value = 0.55;
            mid.connect(midF); midF.connect(midG); midG.connect(masterGain);
            startSrc(mid);

            // Rare gentle crackle: triangle LFO (slow, smooth) — no harsh sawtooth
            const whiteBuf = makeWhiteBuffer(ctx);
            const crackle = makeSource(ctx, whiteBuf);
            const crF = ctx.createBiquadFilter();
            crF.type = 'bandpass'; crF.frequency.value = 1800; crF.Q.value = 8;
            const crG = ctx.createGain(); crG.gain.value = 0;  // starts silent
            // Triangle LFO at ~1.8 Hz — slow, occasional soft pops
            const crLfo = ctx.createOscillator();
            crLfo.type = 'triangle'; crLfo.frequency.value = 1.8;
            const crLfoG = ctx.createGain(); crLfoG.gain.value = 0.08; // very quiet
            crLfo.connect(crLfoG); crLfoG.connect(crG.gain);
            crackle.connect(crF); crF.connect(crG); crG.connect(masterGain);
            startSrc(crackle); startOsc(crLfo);
            break;
        }

        case 'white': {
            const whiteBuf = makeWhiteBuffer(ctx);
            const src = makeSource(ctx, whiteBuf);
            const g = ctx.createGain(); g.gain.value = 0.5;
            src.connect(g); g.connect(masterGain);
            startSrc(src);
            break;
        }

        case 'cafe': {
            // Low murmur: multiple brown noise sources at different frequencies
            const freqs = [280, 420, 560, 780, 1050];
            freqs.forEach((freq, i) => {
                const brownBuf = makeBrownBuffer(ctx);
                const src = makeSource(ctx, brownBuf);
                const f = ctx.createBiquadFilter();
                f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 4;
                const g = ctx.createGain(); g.gain.value = 0.35 + i * 0.04;

                // Slow per-lane LFO
                const lfo = ctx.createOscillator();
                lfo.frequency.value = 0.07 + i * 0.025;
                const lfoG = ctx.createGain(); lfoG.gain.value = 0.1;
                lfo.connect(lfoG); lfoG.connect(g.gain);

                src.connect(f); f.connect(g); g.connect(masterGain);
                startSrc(src); startOsc(lfo);
            });

            // Very soft high tinkle
            const whiteBuf = makeWhiteBuffer(ctx);
            const clink = makeSource(ctx, whiteBuf);
            const clF = ctx.createBiquadFilter();
            clF.type = 'bandpass'; clF.frequency.value = 4000; clF.Q.value = 10;
            const clG = ctx.createGain(); clG.gain.value = 0.08;
            clink.connect(clF); clF.connect(clG); clG.connect(masterGain);
            startSrc(clink);
            break;
        }

        default: break;
    }

    return allNodes;
}

// ─── Component ──────────────────────────────────────────────────────────────
export default function FocusSoundPlayer() {
    const [isOpen, setIsOpen] = useState(false);
    const [activeId, setActiveId] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [volume, setVolume] = useState(0.6);

    const ctxRef = useRef(null);
    const gainRef = useRef(null);
    const nodesRef = useRef([]);
    const popupRef = useRef(null);
    const fabRef = useRef(null);

    // Close popup on outside click
    useEffect(() => {
        const handler = (e) => {
            if (
                popupRef.current && !popupRef.current.contains(e.target) &&
                fabRef.current && !fabRef.current.contains(e.target)
            ) setIsOpen(false);
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    // Cleanup on unmount
    useEffect(() => () => {
        nodesRef.current.forEach((n) => { try { n.stop(); } catch (_) { } });
        if (ctxRef.current) ctxRef.current.close();
    }, []);

    const ensureCtx = useCallback(() => {
        if (!ctxRef.current) {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const master = ctx.createGain();
            master.gain.value = volume;
            master.connect(ctx.destination);
            ctxRef.current = ctx;
            gainRef.current = master;
        }
        if (ctxRef.current.state === 'suspended') ctxRef.current.resume();
        return ctxRef.current;
    }, [volume]);

    const killAll = useCallback(() => {
        nodesRef.current.forEach((n) => { try { n.stop(); } catch (_) { } });
        nodesRef.current = [];
    }, []);

    const playSound = useCallback((id) => {
        killAll();
        const ctx = ensureCtx();
        gainRef.current.gain.value = volume;
        nodesRef.current = buildSound(ctx, id, gainRef.current);
        setActiveId(id);
        setIsPlaying(true);
    }, [killAll, ensureCtx, volume]);

    const handleSoundClick = (id) => {
        if (activeId === id) {
            if (isPlaying) {
                ctxRef.current?.suspend();
                setIsPlaying(false);
            } else {
                ctxRef.current?.resume();
                setIsPlaying(true);
            }
        } else {
            playSound(id);
        }
    };

    const handleTogglePlay = () => {
        if (!activeId) return;
        if (isPlaying) { ctxRef.current?.suspend(); setIsPlaying(false); }
        else { ctxRef.current?.resume(); setIsPlaying(true); }
    };

    const handleStop = () => {
        killAll();
        ctxRef.current?.suspend();
        setActiveId(null);
        setIsPlaying(false);
    };

    const handleVolume = (e) => {
        const v = parseFloat(e.target.value);
        setVolume(v);
        if (gainRef.current) gainRef.current.gain.value = v;
    };

    const activeSound = SOUNDS.find((s) => s.id === activeId);

    return (
        <>
            {/* ── FAB ── */}
            <button
                ref={fabRef}
                id="focus-sound-btn"
                className={[
                    'sound-fab',
                    isPlaying ? 'sound-fab--playing' : '',
                    isOpen ? 'sound-fab--open' : '',
                ].join(' ').trim()}
                onClick={() => setIsOpen((p) => !p)}
                title="Focus Sounds"
                aria-label="Focus Sounds"
            >
                <svg className="sound-fab__icon" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z" />
                </svg>
                {isPlaying && (
                    <>
                        <span className="ripple ripple--1" />
                        <span className="ripple ripple--2" />
                    </>
                )}
            </button>

            {/* ── Popup ── */}
            <div
                ref={popupRef}
                id="focus-sound-popup"
                className={`sound-popup${isOpen ? ' sound-popup--open' : ''}`}
                aria-hidden={!isOpen}
            >
                {/* Header */}
                <div className="sound-popup__header">
                    <div className="sound-popup__title">
                        <span className="sound-popup__title-icon">♪</span>
                        Focus Sounds
                    </div>
                    {activeId && (
                        <button className="sound-stop-btn" onClick={handleStop}>■ Stop</button>
                    )}
                </div>

                {/* Now playing */}
                {activeSound && (
                    <div className="sound-now-playing">
                        <div className="sound-now-playing__info">
                            <span className="sound-now-playing__emoji">{activeSound.emoji}</span>
                            <div>
                                <div className="sound-now-playing__name">{activeSound.name}</div>
                                <div className="sound-now-playing__desc">{activeSound.desc}</div>
                            </div>
                        </div>
                        <button
                            className={`sound-play-btn${!isPlaying ? '' : ' sound-play-btn--pause'}`}
                            onClick={handleTogglePlay}
                            aria-label={isPlaying ? 'Pause' : 'Play'}
                        >
                            {isPlaying
                                ? <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
                                    <rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" />
                                </svg>
                                : <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
                                    <path d="M8 5v14l11-7z" />
                                </svg>}
                        </button>
                    </div>
                )}

                {/* Volume */}
                <div className="sound-volume">
                    <span className="sound-volume__icon">
                        <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14">
                            <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z" />
                        </svg>
                    </span>
                    <input
                        type="range" min="0" max="1" step="0.01" value={volume}
                        onChange={handleVolume}
                        className="sound-volume__slider"
                        aria-label="Volume"
                    />
                    <span className="sound-volume__val">{Math.round(volume * 100)}</span>
                </div>

                {/* Sound list */}
                <div className="sound-list">
                    {SOUNDS.map((s) => {
                        const active = s.id === activeId;
                        const playing = active && isPlaying;
                        return (
                            <button
                                key={s.id}
                                className={`sound-item${active ? ' sound-item--active' : ''}`}
                                onClick={() => handleSoundClick(s.id)}
                                aria-pressed={active}
                            >
                                <span className="sound-item__emoji">{s.emoji}</span>
                                <div className="sound-item__info">
                                    <span className="sound-item__name">{s.name}</span>
                                    <span className="sound-item__desc">{s.desc}</span>
                                </div>
                                {playing && (
                                    <span className="sound-item__bars" aria-hidden="true">
                                        <span /><span /><span />
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>
        </>
    );
}
