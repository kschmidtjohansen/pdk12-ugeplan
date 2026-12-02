import { formatDrive, type DriveEstimate } from '@/hooks/useDriveEstimates';

/**
 * Text shown on a Min dag task about the drive from the previous task.
 * - first task of the day: nothing
 * - estimates not loaded (none returned at all): nothing, so a missing function or offline state stays silent
 * - estimate for this task: "ca. 25 min i bil · 18 km fra forrige" / "Samme sted som forrige"
 * - other tasks: unknown, because this or the previous task has no location
 */
export const driveGapLabel = (
  index: number,
  estimate: DriveEstimate | undefined,
  estimatesLoaded: boolean,
  isDa: boolean,
): string | null => {
  if (index === 0 || !estimatesLoaded) return null;
  if (!estimate) return isDa ? 'Køretid ukendt – mangler adresse' : 'Drive time unknown – missing address';
  const text = formatDrive(estimate, isDa);
  return estimate.durationMin > 0 ? `${text}${isDa ? ' fra forrige' : ' from previous'}` : text;
};
