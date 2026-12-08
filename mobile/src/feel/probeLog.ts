// A release build keeps only error-level native logs, so a profiling build
// (EXPO_PUBLIC_FEEL_PROBES=1) reports there. Development keeps info level.
export function probeLog(message: string): void {
  if (__DEV__) console.info(message);
  else console.error(message);
}
