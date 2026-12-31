import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Arrow } from './icons.jsx';

/**
 * Premium call-to-action: frosted glass pill, animated gradient hairline border,
 * cursor spotlight, magnetic 3D tilt and spring hover/tap.
 */
export default function GlowButton({ children, onClick, small = false, variant = 'gold', disabled = false, icon = null, iconRight = null, arrow = false }) {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-1, 1], [7, -7]), { stiffness: 240, damping: 20 });
  const ry = useSpring(useTransform(mx, [-1, 1], [-9, 9]), { stiffness: 240, damping: 20 });
  const tx = useSpring(useTransform(mx, [-1, 1], [-5, 5]), { stiffness: 200, damping: 18 });

  const onMove = (e) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--mx', `${x * 100}%`);
    el.style.setProperty('--my', `${y * 100}%`);
    mx.set(x * 2 - 1);
    my.set(y * 2 - 1);
  };
  const reset = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <motion.button
      type="button"
      className={`cta ${variant} ${small ? 'small' : ''}`}
      style={{ rotateX: rx, rotateY: ry, x: tx, transformPerspective: 800 }}
      whileHover={{ scale: 1.045, y: -3 }}
      whileTap={{ scale: 0.965, y: 1 }}
      transition={{ type: 'spring', stiffness: 320, damping: 22 }}
      onPointerMove={onMove}
      onPointerLeave={reset}
      onPointerUp={reset}
      onClick={onClick}
      disabled={disabled}
    >
      <span className="cta__aura" />
      <span className="cta__spot" />
      <span className="cta__inner">
        {icon && <span className="cta__icon">{icon}</span>}
        <span className="cta__label">{children}</span>
        {iconRight && <span className="cta__icon">{iconRight}</span>}
        {arrow && <Arrow className="cta__arrow" />}
      </span>
    </motion.button>
  );
}
