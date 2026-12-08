import { preloadSounds, playSound, setSoundEnabled } from "./sound";
import { soundEvents } from "./soundEvents";
const mockDecode = jest.fn(async () => ({}));
const mockStart = jest.fn();
const mockResume = jest.fn(async function (this: { state: string }) {
  this.state = "running";
});
const mockSource = jest.fn(() => ({
  playbackRate: { value: 1 },
  buffer: null,
  connect: jest.fn(),
  disconnect: jest.fn(),
  start: mockStart,
}));
const mockSystemOptions = jest.fn();
const mockContexts = jest.fn();
jest.mock("react-native-audio-api", () => ({
  AudioManager: { setSystemOptions: mockSystemOptions },
  AudioContext: class {
    constructor() {
      mockContexts();
    }
    decodeAudioData = mockDecode;
    createBufferSource = mockSource;
    currentTime = 3;
    destination = {};
    state = "suspended";
    resume = mockResume;
  },
}));

test("decodes each bundled cue once and starts warm sounds immediately", async () => {
  setSoundEnabled(true);
  await Promise.all([preloadSounds(), preloadSounds()]);
  expect(mockDecode).toHaveBeenCalledTimes(soundEvents.length);
  // Cues mix with the player's music on iOS, set once before the engine exists.
  expect(mockSystemOptions).toHaveBeenCalledTimes(1);
  expect(mockSystemOptions).toHaveBeenCalledWith({
    ios: { category: "ambient", options: ["mixWithOthers"] },
  });
  expect(mockSystemOptions.mock.invocationCallOrder[0]).toBeLessThan(
    mockContexts.mock.invocationCallOrder[0],
  );
  // The engine starts before the first move, so a move and a jare cue in the
  // same commit never wait for it.
  expect(mockResume).toHaveBeenCalledTimes(1);
  for (const cue of soundEvents) playSound(cue);
  expect(mockStart.mock.calls).toEqual(soundEvents.map(() => [0]));
  setSoundEnabled(false);
  playSound("win");
  expect(mockSource).toHaveBeenCalledTimes(soundEvents.length);
  setSoundEnabled(true);
  playSound("draw");
  expect(mockStart.mock.calls.slice(-2)).toEqual([[3], [3.14]]);
  expect(mockDecode).toHaveBeenCalledTimes(soundEvents.length);
});

test("starts the audio engine only while sound is on", async () => {
  await jest.isolateModulesAsync(async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- A fresh module has no context yet.
    const sound = require("./sound") as typeof import("./sound");
    mockResume.mockClear();
    sound.setSoundEnabled(false);
    await sound.preloadSounds();
    expect(mockResume).not.toHaveBeenCalled();
    sound.setSoundEnabled(true);
    await sound.preloadSounds();
    expect(mockResume).toHaveBeenCalledTimes(1);
  });
});
