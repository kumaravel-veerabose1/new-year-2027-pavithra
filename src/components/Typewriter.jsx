import { useEffect, useRef, useState } from 'react';

/** Typewriter that keeps the final layout reserved so the letter never jumps. Tap to finish instantly. */
export default function Typewriter({ paragraphs, speed = 34, onDone, scrollRef }) {
  const total = paragraphs.reduce((n, p) => n + p.length, 0);
  const [count, setCount] = useState(0);
  const caretRef = useRef(null);
  const doneRef = useRef(false);

  useEffect(() => {
    if (count >= total) {
      if (!doneRef.current) {
        doneRef.current = true;
        onDone?.();
      }
      return undefined;
    }
    // find the previous char to add natural pauses on punctuation
    let idx = count;
    let prev = '';
    for (const p of paragraphs) {
      if (idx < p.length) {
        prev = p[idx - 1] || '';
        break;
      }
      idx -= p.length;
    }
    const pause = /[.,!?]/.test(prev) ? 260 : prev === '' ? 380 : 0;
    const id = setTimeout(() => setCount((c) => c + 1), speed + pause);
    return () => clearTimeout(id);
  }, [count, total, paragraphs, speed, onDone]);

  useEffect(() => {
    const sc = scrollRef?.current;
    const caret = caretRef.current;
    if (sc && caret) {
      const target = caret.offsetTop - sc.clientHeight * 0.6;
      if (target > sc.scrollTop) sc.scrollTo({ top: target, behavior: 'smooth' });
    }
  }, [count, scrollRef]);

  let offset = 0;
  return (
    <div className="typewriter" onClick={() => setCount(total)}>
      {paragraphs.map((p, i) => {
        const shown = Math.max(0, Math.min(p.length, count - offset));
        const isCurrent = count >= offset && count < offset + p.length + (i === paragraphs.length - 1 ? 1 : 0);
        offset += p.length;
        return (
          <p key={i} className={i === 0 ? 'letter-greeting' : i >= paragraphs.length - 2 ? 'letter-sign' : ''}>
            {p.slice(0, shown)}
            {isCurrent && count < total && <span className="caret" ref={caretRef} />}
            <span className="ghost">{p.slice(shown)}</span>
          </p>
        );
      })}
    </div>
  );
}
