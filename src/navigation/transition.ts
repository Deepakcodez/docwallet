import { AndroidBackSwipeEdge, type AndroidBackTransition } from 'nitro-ui-navigation'

/**
 * Android back = pure scale-down, no fade.
 *
 * Why the SDK default looked like a fade: `defaultBackTransition` animates
 * `opacity: 1 - completion` on the outgoing screen and dims the incoming
 * one, so on Back the previous screen appears to fade in from dimmed. This
 * transition keeps both screens fully opaque and only scales the outgoing
 * screen down (to 88%, corners rounding) over the previous screen.
 *
 * `completion` drives the same motion for button/in-app Back, where there
 * is no gesture progress. Used via `androidBackTransition` in screenOptions.
 */
export const scaleDownBackTransition: AndroidBackTransition = ({
  progress,
  completion,
  swipeEdge,
  touchOffsetY,
  width,
  height,
}) => {
  const p = Math.max(progress, completion)
  const eased = 1 - (1 - p) ** 2
  const direction = swipeEdge === AndroidBackSwipeEdge.Left ? 1 : -1
  const marginY = height * 0.06 * eased
  return {
    outgoing: {
      scale: 1 - 0.12 * eased,
      translateX: direction * width * 0.06 * eased,
      translateY: Math.max(-marginY, Math.min(marginY, touchOffsetY * 0.3)),
      opacity: 1,
      cornerRadius: 28 * eased,
    },
    incoming: { opacity: 1 },
  }
}
