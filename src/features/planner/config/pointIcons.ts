import { MarchutanCrystal } from "@assets/planner"
import type { BoardId } from "@config/boards"

// Boards whose points come from their own crystal, shown by its icon.
export const POINT_ICONS: Partial<Record<BoardId, string>> = {
    marchutan: MarchutanCrystal,
}
