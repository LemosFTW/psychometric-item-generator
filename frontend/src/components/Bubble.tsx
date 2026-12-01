import styles from "./Bubble.module.css";

export type BubbleMark = "empty" | "filled" | "struck";

/**
 * The visual signature of the interface: an answer-sheet bubble. It is decorative, so the
 * meaning is always given by the text next to it (screen readers skip the bubble).
 */
export function Bubble({ mark }: { mark: BubbleMark }) {
  return <span className={styles.bubble} data-mark={mark} aria-hidden="true" />;
}
