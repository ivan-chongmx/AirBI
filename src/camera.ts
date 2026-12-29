import {
  DrawingUtils,
  FilesetResolver,
  GestureRecognizer,
  type Category,
  type NormalizedLandmark,
} from "@mediapipe/tasks-vision";
import wasmLoaderPath from "@mediapipe/tasks-vision/vision_wasm_internal.js?url";
import wasmBinaryPath from "@mediapipe/tasks-vision/vision_wasm_internal.wasm?url";
import type { Fingers, HandReading, Pose } from "./controls";
import modelAssetPath from "./models/gesture_recognizer.task?url";

/** The wrist and the two outer knuckles. They move less than the fingers when the hand changes shape. */
const palmPoints = [0, 5, 17];

/** MediaPipe's names for the Poses that AirBI uses. Other shapes, such as an open palm, do nothing. */
const poses = new Map<string, Pose>([
  ["Victory", "Victory sign"],
  ["Thumb_Down", "Thumb down"],
  ["Pointing_Up", "Point up"],
  ["Closed_Fist", "Closed fist"],
]);

/** A first guess, from 0 to 1. Raise it if other hand shapes count as a Pose. */
const minimumScore = 0.6;

/** Finds the fingertips that make a Swipe. The points must already be mirrored and measured in picture heights. */
function findFingers(points: { x: number; y: number }[]): Fingers | undefined {
  const apart = (a: number, b: number) => Math.hypot(points[a].x - points[b].x, points[a].y - points[b].y);
  // A straight finger's tip (8, 12) is further from the wrist (0) than its middle joint (6, 10).
  if (apart(0, 8) <= apart(0, 6) || apart(0, 12) <= apart(0, 10)) return;
  return {
    x: (points[8].x + points[12].x) / 2,
    y: (points[8].y + points[12].y) / 2,
    // The palm's length or its width. A turned hand hides one of them.
    palmSize: Math.max(apart(0, 9), apart(5, 17)),
  };
}

/** MediaPipe reads the unmirrored camera picture, with x and y from 0 to 1. This turns x around. */
export function toHandReading(
  time: number,
  points: Pick<NormalizedLandmark, "x" | "y">[],
  aspectRatio: number,
  shape?: Pick<Category, "categoryName" | "score">,
): HandReading {
  const mirrored = points.map((point) => ({ x: (1 - point.x) * aspectRatio, y: point.y }));
  const middle = (axis: "x" | "y") =>
    palmPoints.reduce((sum, point) => sum + mirrored[point][axis], 0) / palmPoints.length;
  const pose = shape && shape.score >= minimumScore ? poses.get(shape.categoryName) : undefined;
  return { time, x: middle("x"), y: middle("y"), pose, fingers: findFingers(mirrored) };
}

export function cameraProblem(error: unknown): string {
  switch (error instanceof Error && error.name) {
    case "NotAllowedError":
      return "The camera is blocked. Allow it from the icon beside the page address, then start it again. If that fails, check the camera privacy settings in Windows.";
    case "NotFoundError":
      return "No camera was found. Connect one, then start the camera again.";
    case "NotReadableError":
      return "The camera can't be opened. Another program may be using it. Close that program, then start the camera again.";
    default:
      return "The camera or the hand tracking did not start. Start the camera again.";
  }
}

/**
 * Shows the camera in `video`, draws the hand points on `canvas` and reports each frame that has a hand.
 * Returns a function that turns the camera off. `onFailure` runs if the camera stops by itself.
 */
export async function startCamera(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  onHand: (hand: HandReading) => void,
  onFailure: (message: string) => void,
): Promise<() => void> {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
  });
  const [track] = stream.getVideoTracks();
  let recognizer: GestureRecognizer | undefined;
  let nextFrame = 0;

  const stop = () => {
    video.cancelVideoFrameCallback(nextFrame);
    track.stop();
    video.srcObject = null;
    recognizer?.close();
  };

  try {
    recognizer = await GestureRecognizer.createFromOptions(
      { wasmLoaderPath, wasmBinaryPath } satisfies Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>,
      { baseOptions: { modelAssetPath, delegate: "GPU" }, runningMode: "VIDEO", numHands: 1 },
    );
    if (track.readyState === "ended") throw new Error("The camera was disconnected during the start.");
    video.srcObject = stream;
    await video.play();
  } catch (error) {
    stop();
    throw error;
  }

  const fail = (message: string) => {
    stop();
    onFailure(message);
  };
  track.addEventListener("ended", () => fail("The camera was disconnected. Connect it, then start it again."));

  const context = canvas.getContext("2d")!;
  const drawing = new DrawingUtils(context);
  let lastTime = 0;

  // shortcut: recognition blocks the page for each frame, move it to a worker if the report feels slow
  const readFrame: VideoFrameRequestCallback = (now, { captureTime = now, width, height }) => {
    nextFrame = video.requestVideoFrameCallback(readFrame);
    // MediaPipe refuses a time that doesn't increase.
    if (captureTime <= lastTime) return;
    lastTime = captureTime;
    try {
      const { landmarks, gestures } = recognizer.recognizeForVideo(video, captureTime);
      const [points] = landmarks;
      // Setting the size also clears the last drawing.
      canvas.width = width;
      canvas.height = height;
      if (!points) return;
      drawing.drawConnectors(points, GestureRecognizer.HAND_CONNECTIONS, { color: "#ffffff", lineWidth: 4 });
      drawing.drawLandmarks(points, { color: "#0b57d0", fillColor: "#ffd33d", lineWidth: 2, radius: 5 });
      onHand(toHandReading(captureTime, points, width / height, gestures[0]?.[0]));
    } catch (error) {
      console.error(error);
      fail("The hand tracking stopped. Start the camera again.");
    }
  };
  nextFrame = video.requestVideoFrameCallback(readFrame);
  return stop;
}
