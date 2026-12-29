export const formatDuration = (minutes: number): string => {
  const totalMinutes = Math.max(0, Math.floor(minutes));
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const mins = totalMinutes % 60;

  if (days > 0) {
    return mins > 0 ? `${days}d ${hours}h ${mins}m` : `${days}d ${hours}h`;
  }

  if (hours > 0) {
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  }

  return `${mins}m`;
};

export const computeElapsedWorkMinutes = (
  totalDurationSeconds: number,
  timeLeftSeconds: number
): number => {
  const elapsedSeconds = Math.max(0, totalDurationSeconds - timeLeftSeconds);
  if (elapsedSeconds < 60) {
    return 0;
  }
  return Math.round(elapsedSeconds / 60);
};
