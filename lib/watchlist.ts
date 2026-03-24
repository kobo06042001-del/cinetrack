import type { WatchStatus } from "@/types/movie";

const WATCH_STATUS_VALUES: WatchStatus[] = ["want", "watching", "watched"];

export function isWatchStatus(value: string): value is WatchStatus {
  return WATCH_STATUS_VALUES.includes(value as WatchStatus);
}
