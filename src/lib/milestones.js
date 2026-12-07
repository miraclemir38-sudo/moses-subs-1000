export const MILESTONES = [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000]

export function crossedMilestones(previousSubs, currentSubs) {
  if (previousSubs == null || currentSubs == null) return []
  if (currentSubs <= previousSubs) return []
  return MILESTONES.filter((mark) => previousSubs < mark && currentSubs >= mark)
}
