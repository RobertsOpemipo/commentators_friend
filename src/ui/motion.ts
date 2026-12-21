import type { Transition, Variants } from "motion/react";

/**
 * Motion presets for the console. Components use these, never one-off values (spec: Boundaries).
 * Console rule: nothing longer than 400ms; transform and opacity only.
 * Reduced motion: <MotionConfig reducedMotion="user"> drops transforms and keeps the fades.
 */
export const spring = {
  /** A card arriving: quick, settles without wobble. */
  enter: { type: "spring", stiffness: 520, damping: 40, mass: 0.8 },
  /** Layout shifts when a card leaves the stack. */
  layout: { type: "spring", stiffness: 600, damping: 48 },
} satisfies Record<string, Transition>;

export const duration = { fast: 0.15, base: 0.25, slow: 0.4 } as const;

/**
 * Fact card: in from the right. On exit, a used card fades while its Said-log entry takes over
 * the shared layout (so it flies to the log); a dismissed or expired card slides out left.
 * `usedIds` comes from AnimatePresence's `custom`, which reaches cards as they exit.
 */
export const cardVariants = (id: string): Variants => ({
  initial: { opacity: 0, x: 56 },
  enter: { opacity: 1, x: 0, transition: spring.enter },
  exit: (usedIds: Set<string>) =>
    usedIds?.has(id)
      ? { opacity: 0, transition: { duration: duration.fast } }
      : { opacity: 0, x: -40, transition: { duration: duration.base, ease: "easeIn" } },
});

/** Swipe distance (px) or speed (px/s) that dismisses a card. */
export const swipe = { distance: 120, velocity: 600 } as const;

/** Fades for overlays like the command palette. */
export const fade: Variants = {
  initial: { opacity: 0, y: -8 },
  enter: { opacity: 1, y: 0, transition: { duration: duration.fast } },
  exit: { opacity: 0, transition: { duration: duration.fast } },
};
