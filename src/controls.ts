import { movePage, nextTeam, type Report } from "./report";

/** The Poses that start a Command, as they are shown on screen. */
export type Pose = "Victory sign" | "Thumb down" | "Point up" | "Closed fist";

/** How the page shows the Report. */
export interface View {
  /** True while the main chart fills the Report's part of the page. It stays the same when the page changes. */
  zoomed: boolean;
}

/** Clears the team and the zoom. The page stays the same. */
export function reset(report: Report, view: View): Promise<void> {
  view.zoomed = false;
  return report.showTeam(undefined);
}

/**
 * Where the middle of the hand is, as the person sees it in the mirrored picture.
 * x grows to the person's right and y grows downwards. Both are measured in picture heights.
 */
export interface HandReading {
  /** Milliseconds. */
  time: number;
  x: number;
  y: number;
  /** Left out when the hand makes no Pose that AirBI knows. */
  pose?: Pose;
  /** Left out when the index and middle fingers are not straight. */
  fingers?: Fingers;
}

/** The point between the tips of the index and middle fingers, measured like the hand. */
export interface Fingers {
  x: number;
  y: number;
  /** The size of the palm in picture heights. It is smaller when the hand is further from the camera. */
  palmSize: number;
}

/** First guesses. They need calibrating with Ivan's real hand. */
const swipe = {
  /** How far the fingertips must travel sideways, in palm sizes. Raise it if talking with the hands changes pages. */
  distance: 1.1,
  /** The time the fingertips have to cover that distance. Raise it if slower swipes should count. */
  withinMs: 300,
  /** The most vertical travel allowed, as a share of the sideways travel. */
  verticalShare: 0.5,
  /** Hand movement is ignored for this long after the hand comes into view. */
  settleMs: 250,
  /** The camera may lose a fast hand for this long without ending the Swipe. */
  lostMs: 250,
  /** Picture heights per second, for the middle of the hand. A faster move means that the tracking jumped to something else. */
  topSpeed: 6,
};

/** First guesses too. */
const hold = {
  /** How long a Pose must be held. */
  ms: 500,
  /** The Pose may be missing for this long in total during the hold. More than that is a misread hand. */
  missedMs: 200,
  /** A used Pose that is missing for longer than this has been released. Frames that show it again count against that. */
  releaseMs: 500,
  /** The hand must stay within this distance, in picture heights. Moving further starts the hold again. */
  distance: 0.15,
};

/** Gestures are ignored for this long after a Gesture Command, so that the returning hand doesn't undo it. */
const pauseMs = 1200;

/** Turns hand readings into Commands. `onGesture` gets each recognised Gesture and the Command it started. */
export function createControls(
  report: Report,
  view: View,
  onGesture: (gesture: string, command: Promise<void>) => void,
) {
  let last: HandReading | undefined;
  let trail: (Fingers & { time: number })[] = [];
  let ignoreUntil = 0;
  let pauseUntil = 0;
  /** The Pose being held. `start` is where and when the current half second began. */
  let held: { pose: Pose; start: HandReading; missedMs: number; used: boolean } | undefined;

  const poseCommands: Record<Pose, () => Promise<void>> = {
    "Victory sign": async () => {
      view.zoomed = true;
    },
    "Thumb down": async () => {
      view.zoomed = false;
    },
    "Point up": () => nextTeam(report),
    "Closed fist": () => reset(report, view),
  };

  function pause(time: number) {
    trail = [];
    ignoreUntil = pauseUntil = time + pauseMs;
  }

  /** Returns the Pose when it has now been held for long enough. One held Pose is returned once. */
  function readPose(hand: HandReading, sinceLast: number): Pose | undefined {
    const { time, pose } = hand;
    if (held) {
      if (pose !== held.pose) held.missedMs += sinceLast;
      else if (held.used) held.missedMs = Math.max(0, held.missedMs - sinceLast);
      const limit = held.used ? hold.releaseMs : hold.missedMs;
      if (held.missedMs > limit || sinceLast > limit) held = undefined;
    }
    if (!pose) return;
    held ??= { pose, start: hand, missedMs: 0, used: false };
    if (pose !== held.pose) return;
    const moved = Math.hypot(hand.x - held.start.x, hand.y - held.start.y) > hold.distance;
    if (time < pauseUntil || moved) {
      held.start = hand;
      held.missedMs = 0;
    }
    if (held.used || time - held.start.time < hold.ms) return;
    held.missedMs = 0;
    held.used = true;
    return pose;
  }

  return {
    /** Call this only for frames that show a hand. A gap in the times means that the hand was out of view. */
    readHand(hand: HandReading) {
      const { time, x, fingers } = hand;
      const sinceLast = last ? time - last.time : Infinity;
      const jumped = last && Math.abs(x - last.x) > (swipe.topSpeed * sinceLast) / 1000;
      last = hand;
      if (sinceLast > swipe.lostMs || jumped) {
        trail = [];
        ignoreUntil = Math.max(ignoreUntil, time + swipe.settleMs);
      }

      const pose = readPose(hand, sinceLast);
      if (pose) {
        pause(time);
        onGesture(pose, poseCommands[pose]());
        return;
      }
      // A hand that still holds a used Pose is on its way out, so its movement is not a Swipe.
      if (held?.used) trail = [];
      if (time < ignoreUntil || held?.used || !fingers) return;

      trail = trail.filter((past) => time - past.time <= swipe.withinMs);
      const start = trail.find((past) => {
        const sideways = Math.abs(fingers.x - past.x);
        // A palm looks smaller when it tilts away from the camera, so the larger size is closer to the truth.
        const palmSize = Math.max(fingers.palmSize, past.palmSize);
        return (
          sideways >= swipe.distance * palmSize && Math.abs(fingers.y - past.y) <= sideways * swipe.verticalShare
        );
      });
      trail.push({ time, ...fingers });
      if (!start) return;

      pause(time);
      if (fingers.x < start.x) onGesture("Swipe left", movePage(report, 1));
      else onGesture("Swipe right", movePage(report, -1));
    },
  };
}
