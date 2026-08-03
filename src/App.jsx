import React, { useState, useRef, useCallback, useMemo } from 'react';

/* ============================================================
   BU YERGA O'ZINGIZNI SO'ZLARINGIZNI YOZING
   4 tadan 12 tagacha kichik so'z + oxirida chiqadigan bitta
   KATTA so'zni shu yerda o'zgartiring
   ============================================================ */
const WORDS = [
    "Милая", "добрая", "ревнивая", "умная",
    "позитивная", "необычная", "с детским характером ", "капризная",
    "но главное — у тебя невероятно доброе сердце", "строгая"
];

const FINAL_WORD = "очень комфортная";

const SPARK_COLORS = ['#fbbf24', '#ff8a3d', '#ff5252', '#f9a8d4', '#c4b5fd', '#67e8f9'];

const PLANETS = [
    { size: 9, radius: 20, dur: 6, color: '#f472b6', glow: 'rgba(244,114,182,0.6)' },
    { size: 13, radius: 30, dur: 9, color: '#67e8f9', glow: 'rgba(103,232,249,0.55)' },
    { size: 8, radius: 39, dur: 13, color: '#c4b5fd', glow: 'rgba(196,181,253,0.55)' },
    { size: 15, radius: 48, dur: 18, color: '#fbbf24', glow: 'rgba(251,191,36,0.5)' },
    { size: 7, radius: 56, dur: 24, color: '#fda4af', glow: 'rgba(253,164,175,0.5)' },
];

const SUN_DOT_COUNT = 80;
const INNER_RING_VMIN = 27;
const OUTER_RING_VMIN = 42;

/* Quyoshni QIZIL/OLTIN NUQTALARDAN yasaymiz — markazga yaqin
   nuqtalar yorqinroq (sariq-oq), chetga borgan sari to'q qizil */
function makeSunDots(count) {
    const colors = ['#fff3c4', '#ffd166', '#ff8a3d', '#ff5252', '#ff1744', '#c60023'];
    return Array.from({ length: count }).map((_, i) => {
        const r = Math.sqrt(Math.random()) * 46; // bir tekis to'ldirilgan doira
        const angle = Math.random() * Math.PI * 2;
        const depth = r / 46; // 0 = markaz, 1 = chekka
        const colorIdx = Math.min(colors.length - 1, Math.floor(depth * colors.length));
        return {
            id: i,
            x: 50 + r * Math.cos(angle),
            y: 50 + r * Math.sin(angle),
            size: 1.4 + (1 - depth) * 3.2 + Math.random() * 1.2,
            color: colors[colorIdx],
            delay: (Math.random() * 3).toFixed(2),
            dur: (1.6 + Math.random() * 1.8).toFixed(2),
        };
    });
}

/* So'zlarni ikkita halqaga (ichki/tashqi) taqsimlaymiz — bu usul
   4 tadan 12+ tagacha so'z bilan ham teng va mobil-mos ishlaydi */
function layoutWords(words) {
    const ringOf = words.map((_, i) => (i % 2 === 0 ? 'inner' : 'outer'));
    const innerIdxs = words.map((_, i) => i).filter((i) => ringOf[i] === 'inner');
    const outerIdxs = words.map((_, i) => i).filter((i) => ringOf[i] === 'outer');

    return words.map((_, i) => {
        const ring = ringOf[i];
        const idxs = ring === 'inner' ? innerIdxs : outerIdxs;
        const posInRing = idxs.indexOf(i);
        const count = idxs.length || 1;
        const angleStep = 360 / count;
        const offset = ring === 'outer' ? angleStep / 2 : 0;
        const angle = posInRing * angleStep + offset - 90;
        const R = ring === 'inner' ? INNER_RING_VMIN : OUTER_RING_VMIN;
        const rad = (angle * Math.PI) / 180;
        return {
            dx: (R * Math.cos(rad)).toFixed(2),
            dy: (R * Math.sin(rad)).toFixed(2),
        };
    });
}

/* Uzun matnlar (masalan to'liq gap bo'lgan so'zlar) qo'shni
   kartochkalar bilan "yopishib qolmasligi" uchun — uzunligiga
   qarab karta kengligi va shrift o'lchami avtomatik kichrayadi */
function sizeForWord(word) {
    const len = word.trim().length;
    if (len <= 10) return { maxW: 'clamp(88px, 26vw, 150px)', font: 'clamp(14px, 3.4vw, 20px)' };
    if (len <= 22) return { maxW: 'clamp(110px, 32vw, 190px)', font: 'clamp(12px, 2.9vw, 17px)' };
    if (len <= 40) return { maxW: 'clamp(140px, 42vw, 240px)', font: 'clamp(10.5px, 2.4vw, 14px)' };
    return { maxW: 'clamp(160px, 56vw, 300px)', font: 'clamp(9.5px, 2.1vw, 12.5px)' };
}

const App = () => {
    const [stage, setStage] = useState('idle'); // idle -> distant -> flying -> arrived -> words
    const [finale, setFinale] = useState(false);
    const [particles, setParticles] = useState([]);
    const idRef = useRef(0);
    const timersRef = useRef([]);

    const sunDots = useMemo(() => makeSunDots(SUN_DOT_COUNT), []);
    const positions = useMemo(() => layoutWords(WORDS), []);
    const sizes = useMemo(() => WORDS.map(sizeForWord), []);

    const clearTimers = () => {
        timersRef.current.forEach(clearTimeout);
        timersRef.current = [];
    };

    const burstAtCenter = useCallback(() => {
        const isSmall = window.innerWidth < 600;
        const count = isSmall ? 26 : 42;
        const spread = isSmall ? 320 : 520;
        const x = window.innerWidth / 2;
        const y = window.innerHeight / 2;

        const batch = Array.from({ length: count }).map(() => {
            idRef.current += 1;
            return {
                id: idRef.current,
                x,
                y,
                dx: (Math.random() - 0.5) * spread,
                dy: (Math.random() - 0.5) * spread,
                color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
                size: 3 + Math.random() * 5,
                dur: 1.1 + Math.random() * 0.9,
            };
        });

        setParticles((prev) => [...prev, ...batch]);
        const ids = new Set(batch.map((p) => p.id));
        const t = setTimeout(() => {
            setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
        }, 2200);
        timersRef.current.push(t);
    }, []);

    const startJourney = () => {
        if (stage !== 'idle') return;
        clearTimers();
        setStage('distant');

        const distantMs = 1600;
        const flyMs = 3200;
        const t1 = setTimeout(() => setStage('flying'), distantMs);
        const t2 = setTimeout(() => {
            setStage('arrived');
            burstAtCenter();
        }, distantMs + flyMs);
        const t3 = setTimeout(() => setStage('words'), distantMs + flyMs + 350);

        // oxirgi kichik so'z chiqib bo'lgach, o'rtada bitta katta so'z chiqadi
        const lastWordDelay = (WORDS.length - 1) * 220 + 900 + 500;
        const t4 = setTimeout(() => setFinale(true), distantMs + flyMs + 350 + lastWordDelay);

        timersRef.current.push(t1, t2, t3, t4);
    };

    const replay = () => {
        clearTimers();
        setFinale(false);
        setStage('idle');
    };

    return (
        <div className="app">
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Libre+Baskerville:ital,wght@0,400;1,400;1,700&family=Outfit:wght@400;500;600;700&display=swap');

                * { margin: 0; padding: 0; box-sizing: border-box; }
                html, body, #root { height: 100%; font-family: 'Outfit', 'Segoe UI', sans-serif; }

                .app {
                    position: relative;
                    min-height: 100dvh;
                    width: 100%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: radial-gradient(ellipse at 50% 40%, #170b22 0%, #0c0716 45%, #030207 100%);
                    overflow: hidden;
                    user-select: none;
                }

                /* ================= FON ================= */

                .space-bg { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }

                .stars { position: absolute; inset: 0; animation: starTwinkle 4s ease-in-out infinite alternate; }

                .stars.layer-1 {
                    background-image:
                        radial-gradient(2px 2px at 15% 20%, #fff, transparent),
                        radial-gradient(2px 2px at 30% 65%, #fff, transparent),
                        radial-gradient(1.5px 1.5px at 48% 15%, #fff, transparent),
                        radial-gradient(2px 2px at 60% 40%, #fde68a, transparent),
                        radial-gradient(1.5px 1.5px at 72% 80%, #fff, transparent),
                        radial-gradient(2px 2px at 85% 25%, #f9a8d4, transparent),
                        radial-gradient(1.5px 1.5px at 90% 70%, #fff, transparent),
                        radial-gradient(2px 2px at 8% 85%, #fff, transparent),
                        radial-gradient(1.5px 1.5px at 40% 90%, #fff, transparent),
                        radial-gradient(2px 2px at 55% 55%, #fef9c3, transparent),
                        radial-gradient(1.5px 1.5px at 25% 45%, #fff, transparent),
                        radial-gradient(1.5px 1.5px at 65% 8%, #fff, transparent);
                }

                .stars.layer-2 {
                    background-image:
                        radial-gradient(1px 1px at 22% 32%, #fff, transparent),
                        radial-gradient(1px 1px at 36% 8%, #fff, transparent),
                        radial-gradient(1.5px 1.5px at 52% 78%, #fff, transparent),
                        radial-gradient(1px 1px at 66% 12%, #fff, transparent),
                        radial-gradient(1.5px 1.5px at 78% 55%, #fff, transparent),
                        radial-gradient(1px 1px at 12% 50%, #fff, transparent),
                        radial-gradient(1.5px 1.5px at 88% 45%, #fff, transparent),
                        radial-gradient(1px 1px at 45% 35%, #fff, transparent),
                        radial-gradient(1px 1px at 5% 15%, #fff, transparent),
                        radial-gradient(1px 1px at 95% 90%, #fff, transparent);
                    animation-duration: 2.6s;
                    animation-delay: -1.3s;
                }

                .stars.layer-3 {
                    background-image:
                        radial-gradient(1px 1px at 18% 60%, #f9a8d4, transparent),
                        radial-gradient(1px 1px at 62% 22%, #c4b5fd, transparent),
                        radial-gradient(1px 1px at 80% 62%, #67e8f9, transparent),
                        radial-gradient(1px 1px at 33% 80%, #fbbf24, transparent),
                        radial-gradient(1px 1px at 92% 15%, #f9a8d4, transparent),
                        radial-gradient(1px 1px at 4% 30%, #c4b5fd, transparent);
                    animation-duration: 3.4s;
                    animation-delay: -0.6s;
                }

                @keyframes starTwinkle { 0% { opacity: 0.3; } 100% { opacity: 1; } }

                .nebula { position: absolute; border-radius: 50%; filter: blur(70px); mix-blend-mode: screen; animation: nebulaDrift 20s ease-in-out infinite alternate; }
                .nebula-1 { width: min(520px, 70vw); height: min(420px, 60vw); background: radial-gradient(circle, rgba(244, 114, 182, 0.3), transparent 70%); top: -10%; left: -8%; }
                .nebula-2 { width: min(480px, 65vw); height: min(460px, 62vw); background: radial-gradient(circle, rgba(196, 181, 253, 0.28), transparent 70%); bottom: -12%; right: -6%; animation-delay: -7s; }
                .nebula-3 { width: min(380px, 55vw); height: min(340px, 50vw); background: radial-gradient(circle, rgba(103, 232, 249, 0.2), transparent 70%); top: 45%; left: 55%; animation-delay: -13s; }

                @keyframes nebulaDrift {
                    0% { transform: translate(0, 0) scale(1) rotate(0deg); }
                    100% { transform: translate(60px, -50px) scale(1.25) rotate(20deg); }
                }

                .shooting-star { position: absolute; width: 2px; height: 2px; background: #fff; border-radius: 50%; box-shadow: 0 0 6px 1px #fff, 0 0 20px 4px rgba(255, 138, 61, 0.6); opacity: 0; }
                .shooting-star.s1 { top: 12%; left: 8%; animation: shoot1 9s ease-in infinite; animation-delay: 2s; }
                .shooting-star.s2 { top: 65%; left: 88%; animation: shoot2 11s ease-in infinite; animation-delay: 6.5s; }
                .shooting-star.s3 { top: 30%; left: 70%; animation: shoot1 13s ease-in infinite; animation-delay: 4.2s; }

                @keyframes shoot1 {
                    0% { opacity: 0; transform: translate(0, 0); }
                    2% { opacity: 1; }
                    14% { opacity: 0; transform: translate(38vw, 26vh); }
                    100% { opacity: 0; transform: translate(38vw, 26vh); }
                }
                @keyframes shoot2 {
                    0% { opacity: 0; transform: translate(0, 0); }
                    2% { opacity: 1; }
                    13% { opacity: 0; transform: translate(-34vw, -22vh); }
                    100% { opacity: 0; transform: translate(-34vw, -22vh); }
                }

                /* ================= ZARRACHALAR ================= */

                .particles { position: fixed; inset: 0; pointer-events: none; z-index: 8; }
                .particle { position: absolute; border-radius: 50%; transform: translate(-50%, -50%); animation: flyOut ease-out forwards; }
                @keyframes flyOut {
                    0% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
                    100% { transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(0.1); opacity: 0; }
                }

                /* ================= BOSHLASH TUGMASI ================= */

                .center-stage { position: relative; z-index: 10; display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; }

                .start-wrap { display: flex; flex-direction: column; align-items: center; gap: clamp(16px, 4vw, 24px); }

                .for-you-badge {
                    position: relative;
                    padding: clamp(10px, 3vw, 16px) clamp(26px, 7vw, 42px);
                    border-radius: 999px;
                    background: linear-gradient(135deg, rgba(255, 138, 61, 0.14), rgba(255, 82, 82, 0.1));
                    border: 1px solid rgba(255, 138, 61, 0.45);
                    box-shadow: 0 0 30px rgba(255, 90, 40, 0.35), inset 0 0 18px rgba(255, 255, 255, 0.06);
                    animation: glowPulse 3s ease-in-out infinite alternate;
                }

                @keyframes glowPulse { 0% { transform: scale(1); } 100% { transform: scale(1.06); } }

                .for-you-text {
                    display: block;
                    font-family: 'Libre Baskerville', serif;
                    font-style: italic;
                    font-size: clamp(20px, 5.8vw, 32px);
                    font-weight: 700;
                    line-height: 1;
                    background: linear-gradient(90deg, #ffd166, #fff3c4, #ff8a3d, #ff5252, #ffd166);
                    background-size: 300% 100%;
                    -webkit-background-clip: text;
                    background-clip: text;
                    color: transparent;
                    animation: wordShimmer 3.5s linear infinite;
                    filter: drop-shadow(0 0 12px rgba(255, 138, 61, 0.4));
                }

                .btn {
                    position: relative;
                    z-index: 2;
                    padding: clamp(14px, 4vw, 18px) clamp(34px, 9vw, 58px);
                    font-family: 'Outfit', sans-serif;
                    font-size: clamp(14px, 3.6vw, 18px);
                    font-weight: 600;
                    letter-spacing: 1.5px;
                    color: #2b0b06;
                    background: linear-gradient(135deg, #ffe8c4, #ffb347 40%, #ff5b1a 100%);
                    background-size: 220% 220%;
                    border: none;
                    border-radius: 999px;
                    cursor: pointer;
                    box-shadow: 0 0 30px rgba(255, 138, 61, 0.55), 0 6px 18px rgba(0, 0, 0, 0.35);
                    animation: btnShift 5s ease infinite;
                    transition: transform 0.15s ease, box-shadow 0.15s ease;
                    -webkit-tap-highlight-color: transparent;
                }
                .btn:hover { transform: translateY(-3px) scale(1.04); box-shadow: 0 0 45px rgba(255, 138, 61, 0.8), 0 8px 22px rgba(0, 0, 0, 0.4); }
                .btn:active { transform: scale(0.95); }
                @keyframes btnShift { 0%, 100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }

                .hint { font-family: 'Outfit', sans-serif; font-size: clamp(11px, 2.6vw, 13px); letter-spacing: 2px; text-transform: uppercase; color: rgba(226, 232, 240, 0.45); text-align: center; }

                /* ================= QUYOSH SISTEMASI ================= */

                .system-wrap {
                    position: absolute;
                    inset: 0;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 9;
                    opacity: 0;
                    transform: scale(0.045);
                    filter: blur(3px);
                }

                .system-wrap.distant { opacity: 1; animation: distantHover 1.6s ease-in-out infinite; }
                .system-wrap.flying { opacity: 1; animation: flyIn 3.2s cubic-bezier(0.16, 0.6, 0.2, 1) forwards; }
                .system-wrap.arrived, .system-wrap.words { opacity: 1; transform: scale(1); filter: blur(0); }

                @keyframes distantHover {
                    0% { transform: scale(0.045) translateY(0); }
                    50% { transform: scale(0.05) translateY(-8px); }
                    100% { transform: scale(0.045) translateY(0); }
                }

                @keyframes flyIn {
                    0% { transform: scale(0.045); filter: blur(4px); }
                    12% { filter: blur(8px); }
                    60% { transform: scale(1.14); filter: blur(1px); }
                    82% { transform: scale(0.96); filter: blur(0); }
                    100% { transform: scale(1); filter: blur(0); }
                }

                .solar-system { position: relative; width: clamp(220px, 62vmin, 460px); height: clamp(220px, 62vmin, 460px); display: flex; align-items: center; justify-content: center; }

                /* --- quyosh: qizil/oltin nuqtalardan tashkil topgan --- */
                .sun-corona {
                    position: absolute;
                    width: clamp(90px, 22vmin, 140px);
                    height: clamp(90px, 22vmin, 140px);
                    border-radius: 50%;
                    background: conic-gradient(from 0deg, rgba(255,82,82,0.35), rgba(255,138,61,0.15), transparent 40%, rgba(255,82,82,0.35));
                    filter: blur(10px);
                    animation: coronaSpin 9s linear infinite;
                    z-index: 2;
                }
                @keyframes coronaSpin { to { transform: rotate(360deg); } }

                .sun-ring {
                    position: absolute;
                    border: 1px solid rgba(255, 138, 61, 0.35);
                    border-radius: 50%;
                    animation: shockPulse 2.6s ease-out infinite;
                }
                .sun-ring.r1 { width: clamp(60px, 15vmin, 96px); height: clamp(60px, 15vmin, 96px); }
                .sun-ring.r2 { width: clamp(60px, 15vmin, 96px); height: clamp(60px, 15vmin, 96px); animation-delay: 1.3s; }

                @keyframes shockPulse { 0% { transform: scale(1); opacity: 0.6; } 100% { transform: scale(2.1); opacity: 0; } }

                .sun {
                    position: relative;
                    width: clamp(48px, 13vmin, 80px);
                    height: clamp(48px, 13vmin, 80px);
                    border-radius: 50%;
                    background: #1a0006;
                    box-shadow:
                        0 0 40px 12px rgba(255, 82, 82, 0.5),
                        0 0 90px 30px rgba(255, 90, 40, 0.28),
                        0 0 160px 60px rgba(198, 0, 35, 0.15);
                    overflow: hidden;
                    z-index: 3;
                    animation: glowPulse 3.4s ease-in-out infinite alternate;
                }

                .sun-dot {
                    position: absolute;
                    border-radius: 50%;
                    transform: translate(-50%, -50%);
                    animation: dotFlicker ease-in-out infinite;
                }
                @keyframes dotFlicker { 0%, 100% { opacity: 0.55; } 50% { opacity: 1; } }

                .sun-glow-core {
                    position: absolute;
                    inset: 18%;
                    border-radius: 50%;
                    background: radial-gradient(circle, rgba(255,255,255,0.85), rgba(255,209,102,0.4) 55%, transparent 80%);
                    mix-blend-mode: screen;
                    pointer-events: none;
                }

                /* --- sayyoralar --- */
                .orbit { position: absolute; top: 50%; left: 50%; border: 1px solid rgba(226, 232, 240, 0.12); border-radius: 50%; transform: translate(-50%, -50%); animation: orbitSpin linear infinite; }
                @keyframes orbitSpin { to { transform: translate(-50%, -50%) rotate(360deg); } }

                .planet { position: absolute; top: 50%; left: 100%; transform: translate(-50%, -50%); border-radius: 50%; }
                .planet::after {
                    content: '';
                    position: absolute;
                    inset: -60%;
                    border-radius: 50%;
                    background: inherit;
                    filter: blur(6px);
                    opacity: 0.45;
                    z-index: -1;
                }

                /* ================= SO'ZLAR ================= */

                .word-field { position: absolute; inset: 0; z-index: 11; pointer-events: none; display: flex; align-items: center; justify-content: center; }

                .word {
                    position: absolute;
                    top: 50%;
                    left: 50%;
                    opacity: 0;
                    max-width: var(--maxw, clamp(96px, 30vw, 172px));
                    font-family: 'Libre Baskerville', serif;
                    font-style: italic;
                    font-size: var(--fsize, clamp(14px, 3.4vw, 20px));
                    font-weight: 400;
                    letter-spacing: 0.2px;
                    line-height: 1.28;
                    text-align: center;
                    padding: clamp(7px, 2vw, 11px) clamp(10px, 2.8vw, 18px);
                    border-radius: 16px;
                    background: linear-gradient(135deg, rgba(255, 138, 61, 0.16), rgba(255, 82, 82, 0.1), rgba(251, 191, 36, 0.12));
                    border: 1px solid rgba(255, 179, 102, 0.4);
                    box-shadow: 0 0 20px rgba(255, 138, 61, 0.25), inset 0 0 16px rgba(255, 255, 255, 0.05);
                    overflow: hidden;
                    backdrop-filter: blur(6px);
                    transform: translate(-50%, -50%) scale(0.2);
                }

                .word-field.show .word { animation: wordIn 0.9s cubic-bezier(0.2, 0.8, 0.25, 1.15) forwards; }

                @keyframes wordIn {
                    0% { opacity: 0; transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) scale(0.15); filter: blur(8px) brightness(0.5); }
                    45% { opacity: 1; transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) scale(1.08); filter: blur(0) brightness(1.5); }
                    70% { transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) scale(0.97); filter: brightness(1); }
                    100% { opacity: 1; transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) scale(1); filter: brightness(1); }
                }

                .word::after {
                    content: '';
                    position: absolute;
                    top: -50%;
                    left: -60%;
                    width: 50%;
                    height: 200%;
                    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.22), transparent);
                    transform: skewX(-20deg);
                    animation: wordSheen 2.8s ease-in-out infinite;
                    animation-delay: var(--sheen, 0s);
                }
                @keyframes wordSheen { 0% { left: -60%; } 55%, 100% { left: 160%; } }

                .word-text {
                    position: relative;
                    background: linear-gradient(90deg, #ffd166, #fff3c4, #ff8a3d, #ff5252, #ffd166);
                    background-size: 300% 100%;
                    -webkit-background-clip: text;
                    background-clip: text;
                    color: transparent;
                    animation: wordShimmer 3.5s linear infinite;
                    filter: drop-shadow(0 0 10px rgba(255, 255, 255, 0.25));
                }
                @keyframes wordShimmer { 0% { background-position: 0% 50%; } 100% { background-position: 300% 50%; } }

                /* ================= OXIRIDA CHIQADIGAN KATTA SO'Z ================= */

                .finale-wrap {
                    position: absolute;
                    inset: 0;
                    z-index: 13;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    pointer-events: none;
                    padding: 0 clamp(16px, 8vw, 60px);
                }

                .finale-glow {
                    position: absolute;
                    width: min(70vw, 420px);
                    height: min(70vw, 420px);
                    border-radius: 50%;
                    background: radial-gradient(circle, rgba(255, 138, 61, 0.28), transparent 70%);
                    filter: blur(30px);
                    opacity: 0;
                    animation: finaleGlowIn 1.4s ease forwards;
                }

                @keyframes finaleGlowIn { to { opacity: 1; } }

                .finale-text {
                    position: relative;
                    max-width: min(86vw, 640px);
                    text-align: center;
                    font-family: 'Libre Baskerville', serif;
                    font-style: italic;
                    font-weight: 700;
                    font-size: clamp(28px, 8vw, 58px);
                    line-height: 1.15;
                    background: linear-gradient(90deg, #ffd166, #fff7ea, #ff8a3d, #ff5252, #ffd166);
                    background-size: 300% 100%;
                    -webkit-background-clip: text;
                    background-clip: text;
                    color: transparent;
                    filter: drop-shadow(0 0 22px rgba(255, 138, 61, 0.5));
                    opacity: 0;
                    transform: scale(0.5) translateY(14px);
                    animation: finaleTextIn 1.1s cubic-bezier(0.2, 0.75, 0.25, 1.2) forwards, wordShimmer 4s linear infinite 1.1s;
                }

                @keyframes finaleTextIn {
                    0% { opacity: 0; transform: scale(0.45) translateY(14px); filter: blur(10px); }
                    55% { opacity: 1; transform: scale(1.06) translateY(0); filter: blur(0); }
                    100% { opacity: 1; transform: scale(1) translateY(0); }
                }

                /* ================= QAYTA KO'RISH ================= */

                .replay-wrap {
                    position: absolute;
                    bottom: clamp(16px, 5vh, 40px);
                    left: 0;
                    right: 0;
                    display: flex;
                    justify-content: center;
                    z-index: 14;
                    opacity: 0;
                    animation: fadeInUp 0.6s ease forwards;
                    animation-delay: 0.9s;
                }
                @keyframes fadeInUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }

                .replay-btn {
                    font-family: 'Outfit', sans-serif;
                    font-size: clamp(11px, 2.6vw, 13px);
                    font-weight: 500;
                    letter-spacing: 1.5px;
                    text-transform: uppercase;
                    color: rgba(226, 232, 240, 0.8);
                    background: rgba(23, 11, 34, 0.55);
                    border: 1px solid rgba(255, 179, 102, 0.35);
                    border-radius: 999px;
                    padding: 10px 22px;
                    cursor: pointer;
                    backdrop-filter: blur(6px);
                    transition: border-color 0.2s ease, color 0.2s ease;
                }
                .replay-btn:hover { color: #ffb347; border-color: rgba(255, 179, 102, 0.75); }

                @media (max-width: 420px) {
                    .word { font-size: calc(var(--fsize, 14px) * 0.92); }
                }

                @media (prefers-reduced-motion: reduce) {
                    .stars, .nebula, .btn, .word::after, .word-text, .shooting-star,
                    .sun, .for-you-badge, .for-you-text, .orbit, .system-wrap,
                    .sun-corona, .sun-ring, .sun-dot, .finale-text, .finale-glow {
                        animation: none !important;
                    }
                    .system-wrap { opacity: 1 !important; transform: scale(1) !important; filter: none !important; }
                    .word-field.show .word { opacity: 1 !important; transform: translate(-50%, -50%) !important; filter: none !important; }
                    .finale-text, .finale-glow { opacity: 1 !important; transform: none !important; }
                }
            `}</style>

            <div className="space-bg">
                <div className="stars layer-1"></div>
                <div className="stars layer-2"></div>
                <div className="stars layer-3"></div>
                <div className="nebula nebula-1"></div>
                <div className="nebula nebula-2"></div>
                <div className="nebula nebula-3"></div>
                <span className="shooting-star s1"></span>
                <span className="shooting-star s2"></span>
                <span className="shooting-star s3"></span>
            </div>

            <div className="particles">
                {particles.map((p) => (
                    <span
                        key={p.id}
                        className="particle"
                        style={{
                            left: p.x, top: p.y, width: p.size, height: p.size,
                            background: p.color, boxShadow: `0 0 ${p.size * 3}px ${p.color}`,
                            '--dx': `${p.dx}px`, '--dy': `${p.dy}px`, animationDuration: `${p.dur}s`,
                        }}
                    />
                ))}
            </div>

            <div className="center-stage">
                {stage === 'idle' && (
                    <div className="start-wrap">
                        <div className="for-you-badge">
                            <span className="for-you-text">For You</span>
                        </div>
                        <button className="btn" onClick={startJourney}>
                            Yulduzlar tizimini boshlash
                        </button>
                        <span className="hint">Bosing — sistema uzoqdan yaqinlashadi</span>
                    </div>
                )}

                {stage !== 'idle' && (
                    <div className={`system-wrap ${stage}`}>
                        <div className="solar-system">
                            <div className="sun-corona"></div>
                            <span className="sun-ring r1"></span>
                            <span className="sun-ring r2"></span>

                            <div className="sun">
                                {sunDots.map((d) => (
                                    <span
                                        key={d.id}
                                        className="sun-dot"
                                        style={{
                                            left: `${d.x}%`, top: `${d.y}%`,
                                            width: d.size, height: d.size,
                                            background: d.color,
                                            boxShadow: `0 0 ${d.size * 1.5}px ${d.color}`,
                                            animationDelay: `${d.delay}s`,
                                            animationDuration: `${d.dur}s`,
                                        }}
                                    />
                                ))}
                                <div className="sun-glow-core"></div>
                            </div>

                            {PLANETS.map((p, i) => (
                                <div
                                    key={i}
                                    className="orbit"
                                    style={{ width: `${p.radius * 2}%`, height: `${p.radius * 2}%`, animationDuration: `${p.dur}s` }}
                                >
                                    <span
                                        className="planet"
                                        style={{ width: p.size, height: p.size, background: p.color, boxShadow: `0 0 ${p.size}px 2px ${p.glow}` }}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            <div className={`word-field ${stage === 'words' ? 'show' : ''}`}>
                {WORDS.map((w, i) => (
                    <div
                        className="word"
                        key={i}
                        style={{
                            animationDelay: `${i * 0.22}s`,
                            '--sheen': `${i * 0.35 + 0.2}s`,
                            '--tx': `${positions[i].dx}vmin`,
                            '--ty': `${positions[i].dy}vmin`,
                            '--maxw': sizes[i].maxW,
                            '--fsize': sizes[i].font,
                        }}
                    >
                        <span className="word-text">{w}</span>
                    </div>
                ))}
            </div>

            {finale && (
                <div className="finale-wrap">
                    <div className="finale-glow"></div>
                    <div className="finale-text">{FINAL_WORD}</div>
                </div>
            )}

            {finale && (
                <div className="replay-wrap">
                    <button className="replay-btn" onClick={replay}>
                        Qayta ko'rish
                    </button>
                </div>
            )}
        </div>
    );
};

export default App;