import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { MagicScene } from './scene/MagicScene.js';
import { startMusic, setMuted, sparkle, isStarted } from './audio/music.js';
import GlowButton from './components/GlowButton.jsx';
import Typewriter from './components/Typewriter.jsx';
import { Sparkle, HeartIcon, Envelope, Replay, SoundOn, SoundOff, Close, Teddy } from './components/icons.jsx';

const NAME = 'Pavithra';

const LETTER = [
  'Dear Pavithra,',
  'As we welcome 2027, I wish you a year filled with happiness, good health, beautiful memories and endless smiles.',
  'May every little dream of yours find its way to reality.',
  'Some beginnings are unexpected, some moments become special, and some people bring a beautiful smile into our lives.',
  "Here's wishing you a wonderful year ahead, filled with countless beautiful beginnings.",
  'May your year feel like your favourite Korean drama: a cosy, dreamy, happy-ending story, wrapped in baby pink and sprinkled with Barbie-dreamhouse sparkle.',
  "And please never think you have no more room for new teddies and toys. There is always space for one more cuddly friend, so go ahead and buy them!",
  'Stay happy and keep smiling!',
  'Happy New Year, Pavithra! ❤️',
  'Warm wishes, Kumaravel',
];

const screenAnim = {
  initial: { opacity: 0, y: 30, scale: 0.96 },
  animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } },
  exit: { opacity: 0, y: -24, scale: 1.04, transition: { duration: 0.55, ease: 'easeIn' } },
};

const isMobile = () => window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 760;

export default function App() {
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const phaseRef = useRef('loading');
  const [phase, setPhaseState] = useState('loading');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [flash, setFlash] = useState(false);
  const [popup, setPopup] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [letterDone, setLetterDone] = useState(false);
  const [showReplay, setShowReplay] = useState(false);
  const [round, setRound] = useState(0);
  const letterScroll = useRef(null);

  const setPhase = useCallback((p) => {
    phaseRef.current = p;
    setPhaseState(p);
  }, []);

  /* -------- pointer driven 3D tilt for DOM typography -------- */
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const tiltY = useSpring(useTransform(px, [-1, 1], [-12, 12]), { stiffness: 80, damping: 15 });
  const tiltX = useSpring(useTransform(py, [-1, 1], [8, -8]), { stiffness: 80, damping: 15 });
  useEffect(() => {
    const move = (e) => {
      px.set((e.clientX / window.innerWidth) * 2 - 1);
      py.set((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [px, py]);
  const tilt3d = { rotateX: tiltX, rotateY: tiltY, transformPerspective: 900 };

  /* -------- boot the 3D world -------- */
  useEffect(() => {
    const scene = new MagicScene(canvasRef.current, { mobile: isMobile() });
    sceneRef.current = scene;
    scene.onSparkle = sparkle;
    const t0 = performance.now();
    scene
      .init(setProgress)
      .then(async () => {
        const wait = Math.max(0, 2400 - (performance.now() - t0));
        await new Promise((r) => setTimeout(r, wait));
        setPhase('gift');
      })
      .catch((e) => {
        console.error(e);
        setError('Your browser could not start the 3D magic. Please try Chrome, Safari or Edge with WebGL enabled.');
      });
    return () => scene.dispose();
  }, [setPhase]);

  /* -------- music -------- */
  const toggleMusic = () => {
    if (!isStarted()) {
      startMusic();
      setMuted(false);
      setMusicOn(true);
      return;
    }
    setMuted(musicOn);
    setMusicOn(!musicOn);
  };
  const ensureMusic = () => {
    if (!isStarted()) {
      startMusic();
      setMusicOn(true);
    }
  };

  /* -------- story flow -------- */
  const openGift = useCallback(async () => {
    if (phaseRef.current !== 'gift') return;
    startMusic();
    setMusicOn(true);
    setPhase('opening');
    const scene = sceneRef.current;
    await scene.openGift();
    setFlash(true);
    await new Promise((r) => setTimeout(r, 450));
    scene.enterReveal();
    setPhase('reveal');
    setTimeout(() => setFlash(false), 150);
  }, [setPhase]);

  useEffect(() => {
    if (sceneRef.current) sceneRef.current.onGiftTap = openGift;
  }, [openGift, phase]);

  const closeWishToEnvelope = () => {
    setPopup(false);
    setTimeout(() => {
      sceneRef.current.showEnvelope();
      setPhase('envelope');
    }, 350);
  };

  const openLetter = async () => {
    setPhase('envOpening');
    await sceneRef.current.openEnvelope();
    setLetterDone(false);
    setPhase('letter');
  };

  const onLetterDone = useCallback(() => setLetterDone(true), []);

  const toHeart = () => {
    sceneRef.current.hideEnvelope();
    setPhase('heart');
  };

  const makeWish = async () => {
    setPhase('wishing');
    await sceneRef.current.makeWish();
    setPhase('wished');
    setTimeout(() => setShowReplay(true), 4500);
  };

  const replay = () => {
    setShowReplay(false);
    setPopup(false);
    setLetterDone(false);
    setRound((r) => r + 1);
    sceneRef.current.reset();
    setPhase('gift');
  };

  /* -------- render -------- */
  const showGift = phase === 'gift';
  const showReveal = phase === 'reveal';
  const showEnvelope = phase === 'envelope';
  const showLetter = phase === 'letter';
  const showHeart = phase === 'heart';
  const showWished = phase === 'wished';

  return (
    <>
      <canvas ref={canvasRef} className="stage-canvas" />
      <div className="vignette" />
      <div className="grain" />

      <AnimatePresence>
        {phase === 'loading' && (
          <motion.div key="loader" className="loader" exit={{ opacity: 0, scale: 1.1, transition: { duration: 0.9 } }}>
            {error ? (
              <p className="loader__text">{error}</p>
            ) : (
              <>
                <div className="loader__orb">
                  <span /> <span /> <span />
                  <Sparkle className="loader__spark" />
                </div>
                <p className="loader__text">Preparing a little magic for {NAME}...</p>
                <div className="loader__bar">
                  <motion.i animate={{ width: `${Math.round(progress * 100)}%` }} transition={{ ease: 'easeOut', duration: 0.4 }} />
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ---------------------------- Screen 1: gift --------------------------- */}
      <AnimatePresence mode="wait">
        {showGift && (
          <motion.section key={`gift${round}`} className="screen" {...screenAnim}>
            <div className="screen__top">
              <p className="eyebrow">
                <Sparkle /> Episode 1 · The Surprise <Sparkle />
              </p>
              <motion.div className="title-wrap" style={tilt3d}>
                <h1 className="title3d">Hey {NAME}!</h1>
                <HeartIcon className="title-heart heartbeat" />
              </motion.div>
              <motion.p className="sub" style={tilt3d}>
                Someone has a little surprise for you...
              </motion.p>
            </div>
            <div className="screen__bottom">
              <GlowButton onClick={openGift} icon={<Sparkle />} iconRight={<Sparkle />}>
                Click here to open your surprise
              </GlowButton>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* --------------------------- Screen 2: reveal -------------------------- */}
      <AnimatePresence mode="wait">
        {showReveal && (
          <motion.section key="reveal" className="screen reveal" {...screenAnim}>
            <div className="screen__top">
              <motion.p className="eyebrow" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.6, duration: 0.9 } }}>
                <Sparkle /> Episode 2 · A Brand New Season <Sparkle />
              </motion.p>
            </div>
            <div className="screen__bottom">
              <motion.p
                className="subtitle"
                lang="ko"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0, transition: { delay: 0.9, duration: 0.9 } }}
              >
                Happy New Year · 새해 복 많이 받으세요
              </motion.p>
              <motion.p
                className="sub glass-chip"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0, transition: { delay: 1.2, duration: 0.9 } }}
              >
                365 new days. 365 new opportunities. Countless reasons to smile.
              </motion.p>
              <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0, transition: { delay: 2, duration: 0.8 } }}>
                <GlowButton variant="pink" onClick={() => setPopup(true)} icon={<HeartIcon />} arrow>
                  Tap here for your special wish
                </GlowButton>
              </motion.div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* ----------------------- Special wish glass popup ---------------------- */}
      <AnimatePresence>
        {popup && (
          <motion.div
            key="popup"
            className="popup-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.35 } }}
            onClick={() => setPopup(false)}
          >
            <motion.div
              className="popup-wrap"
              initial={{ opacity: 0, scale: 0.3, rotateX: 55, y: 120 }}
              animate={{ opacity: 1, scale: 1, rotateX: 0, y: 0 }}
              exit={{ opacity: 0, scale: 0.6, rotateX: -30, y: 60, transition: { duration: 0.35 } }}
              transition={{ type: 'spring', stiffness: 170, damping: 13, mass: 0.9 }}
              onClick={(e) => e.stopPropagation()}
            >
              <motion.div
                className="glass-card popup"
                animate={{ y: [0, -10, 0], rotateZ: [-0.6, 0.6, -0.6] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              >
                <button className="popup__close" aria-label="Close" onClick={() => setPopup(false)}>
                  <Close />
                </button>
                <div className="popup__badge">
                  <Teddy />
                </div>
                <p className="eyebrow">Your special wish</p>
                <h2>
                  For you, <em>{NAME}</em>
                </h2>
                <p>
                  May this new year wrap you in warm smiles, gentle luck and little miracles, and may every single day feel like
                  unwrapping a beautiful gift. You truly deserve all the happiness in the world.
                </p>
                <p className="popup__note">
                  Psst... about that teddy and toy collection: it is never full. There is always room for one more cuddly friend,
                  so go ahead and buy the new toys. You deserve every one of them.
                </p>
                <GlowButton small variant="pink" onClick={closeWishToEnvelope} icon={<Envelope />} arrow>
                  There&apos;s a letter for you
                </GlowButton>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ------------------------- Screen 3: envelope -------------------------- */}
      <AnimatePresence mode="wait">
        {showEnvelope && (
          <motion.section key="envelope" className="screen" {...screenAnim}>
            <div className="screen__top">
              <p className="eyebrow">
                <Sparkle /> Episode 3 · The Letter <Sparkle />
              </p>
              <motion.h2 className="title3d medium" style={tilt3d}>
                A letter, just for you
              </motion.h2>
            </div>
            <div className="screen__bottom">
              <GlowButton
                onClick={() => {
                  ensureMusic();
                  openLetter();
                }}
                iconRight={<Envelope />}
              >
                Open your letter
              </GlowButton>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* --------------------------- the typed letter -------------------------- */}
      <AnimatePresence mode="wait">
        {showLetter && (
          <motion.section key="letter" className="screen letter-screen" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 1 } }} exit={{ opacity: 0, y: -30, transition: { duration: 0.6 } }}>
            <motion.div
              className="paper"
              initial={{ scale: 0.9, rotateX: 18, y: 40 }}
              animate={{ scale: 1, rotateX: 0, y: 0, transition: { type: 'spring', stiffness: 120, damping: 16 } }}
              style={{ transformPerspective: 1000 }}
            >
              <div className="paper__scroll" ref={letterScroll}>
                <Typewriter paragraphs={LETTER} scrollRef={letterScroll} onDone={onLetterDone} />
              </div>
            </motion.div>
            <div className="letter-after">
              <AnimatePresence>
                {letterDone && (
                  <motion.div className="letter-after__in" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
                    <p className="sub glass-chip">One last little surprise for you...</p>
                    <GlowButton small onClick={toHeart} icon={<Sparkle />} arrow>
                      Show me
                    </GlowButton>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* ---------------------------- Screen 5: heart -------------------------- */}
      <AnimatePresence mode="wait">
        {(showHeart || phase === 'wishing') && (
          <motion.section key="heart" className="screen" {...screenAnim}>
            <div className="screen__top">
              <p className="eyebrow">
                <Sparkle /> Finale <Sparkle />
              </p>
              <motion.h2 className="title3d medium" style={tilt3d}>
                One last little surprise for you...
              </motion.h2>
            </div>
            <div className="screen__bottom">
              <GlowButton variant="pink" disabled={phase === 'wishing'} onClick={makeWish} icon={<Sparkle />} iconRight={<Sparkle />}>
                Make a wish
              </GlowButton>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showWished && (
          <motion.section key="final" className="screen final" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 1.2 } }}>
            <div className="screen__top">
              <p className="eyebrow">
                <Sparkle /> Finale · Season 2027 <Sparkle />
              </p>
            </div>
            <motion.div
              className="title-wrap"
              style={tilt3d}
              initial={{ opacity: 0, scale: 0.7, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0, transition: { delay: 0.4, type: 'spring', stiffness: 90, damping: 14 } }}
            >
              <h2 className="title3d final__msg">May 2027 be the beginning of something beautiful!</h2> <HeartIcon className="title-heart heartbeat" />
            </motion.div>
            <div className="screen__bottom">
              <motion.p className="signoff" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 2, duration: 1.4 } }}>
                With warm wishes, just for you.
                <span className="signoff__from">— Kumaravel</span>
              </motion.p>
              <AnimatePresence>
                {showReplay && (
                  <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    <GlowButton small variant="ghost" onClick={replay} icon={<Replay />}>
                      Replay the surprise
                    </GlowButton>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* ------------------------------ chrome -------------------------------- */}
      <AnimatePresence>
        {phase !== 'loading' && (
          <motion.button
            key="music"
            className="icon-btn"
            aria-label={musicOn ? 'Mute music' : 'Play music'}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={toggleMusic}
          >
            {musicOn ? <SoundOn /> : <SoundOff />}
          </motion.button>
        )}
        {phase !== 'loading' && phase !== 'gift' && phase !== 'opening' && (
          <motion.button
            key="replay-corner"
            className="icon-btn left"
            aria-label="Replay"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.1, rotate: -90 }}
            whileTap={{ scale: 0.9 }}
            onClick={replay}
          >
            <Replay />
          </motion.button>
        )}
      </AnimatePresence>

      <motion.div
        className="flash"
        initial={false}
        animate={{ opacity: flash ? 1 : 0 }}
        transition={{ duration: flash ? 0.4 : 1.1, ease: 'easeInOut' }}
      />
    </>
  );
}
