import { preloadSounds, playSound, setSoundEnabled } from "./sound";
import { soundEvents } from "./soundEvents";
const mockDecode = jest.fn(async () => ({}));
const mockStart = jest.fn();
const mockSource = jest.fn(() => ({
  playbackRate: { value: 1 },
  buffer: null,
  connect: jest.fn(),
  disconnect: jest.fn(),
  start: mockStart,
}));
jest.mock("react-native-audio-api", () => ({
  AudioContext: class {
    decodeAudioData = mockDecode;
    createBufferSource = mockSource;
    currentTime = 3;
    destination = {};
  },
}));

test("decodes each bundled cue once and starts warm sounds immediately", async () => {
  setSoundEnabled(true);
  await Promise.all([preloadSounds(), preloadSounds()]);
  expect(mockDecode).toHaveBeenCalledTimes(soundEvents.length);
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
