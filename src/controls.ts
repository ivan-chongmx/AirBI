import { movePage, type Report } from "./report";

/**
 * Where the middle of the hand is, as the person sees it in the mirrored picture.
 * x grows to the person's right and y grows downwards. Both are measured in picture heights.
 */
export interface HandReading {
  /** Milliseconds. */
  time: number;
  x: number;
  y: number;
}

/** First guesses. They need calibrating with Ivan's real hand. Distances are in picture heights. */
const swipe = {
  /** How far the hand must travel sideways. Raise it if talking with the hands changes pages. */
  distance: 0.3,
  /** The time the hand has to cover that distance. Raise it if slower swipes should count. */
  withinMs: 400,
  /** The most vertical travel allowed, as a share of the sideways travel. */
  verticalShare: 0.5,
  /** Hand movement is ignored for this long after a Swipe, so that the returning hand doesn't undo it. */
  pauseMs: 1200,
  /** Hand movement is ignored for this long after the hand comes into view. */
  settleMs: 250,
  /** The camera may lose a fast hand for this long without ending the Swipe. */
  lostMs: 250,
  /** Heights per second. A faster move means that the tracking jumped to something else. */
  topSpeed: 6,
};

/** Turns hand readings into Commands. `onGesture` gets each recognised Gesture and the Command it started. */
export function createControls(report: Report, onGesture: (gesture: string, command: Promise<void>) => void) {
  let last: HandReading | undefined;
  let trail: HandReading[] = [];
  let ignoreUntil = 0;

  return {
    /** Call this only for frames that show a hand. A gap in the times means that the hand was out of view. */
    readHand(hand: HandReading) {
      const { time, x, y } = hand;
      const sinceLast = last ? time - last.time : Infinity;
      const jumped = last && Math.abs(x - last.x) > (swipe.topSpeed * sinceLast) / 1000;
      last = hand;
      if (sinceLast > swipe.lostMs || jumped) {
        trail = [];
        ignoreUntil = Math.max(ignoreUntil, time + swipe.settleMs);
      }
      if (time < ignoreUntil) return;

      trail = trail.filter((past) => time - past.time <= swipe.withinMs);
      const start = trail.find((past) => {
        const sideways = Math.abs(x - past.x);
        return sideways >= swipe.distance && Math.abs(y - past.y) <= sideways * swipe.verticalShare;
      });
      trail.push(hand);
      if (!start) return;

      trail = [];
      ignoreUntil = time + swipe.pauseMs;
      if (x < start.x) onGesture("Swipe left", movePage(report, 1));
      else onGesture("Swipe right", movePage(report, -1));
    },
  };
}
