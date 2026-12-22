import {
    ALL_BOARDS_STAT_IDS,
    type AllBoardsStatId,
    type MainBoardId,
} from "@config/boards"
import type { ClassPreset } from "@config/classPresets"
import { MAX_SEARCH_MS } from "@planner/config/searchTime"
import { searchStatBoardRoute } from "@planner/logic/arielRoute"
import {
    optimizePriorityPlans,
    type PriorityPlannerProgress,
} from "@planner/logic/priorityPlanner"
import type { StatBoardSettings } from "@planner/storage/statBoardSettings"
import type { RankOrder } from "@planner/storage/rankOrder"
import type {
    SpecialPriorities,
    SpecialSkips,
} from "@planner/storage/specialPriorities"
import type { StatSettings } from "@planner/storage/statPriorities"
import type {
    AbilityMaximums,
    AbilityMinimums,
    AbilityPriorities,
} from "@planner/storage/abilityPriorities"

type StartMessage = {
    type: "start"
    classPreset: ClassPreset
    priorities: AbilityPriorities
    minimums: AbilityMinimums
    maximums: AbilityMaximums
    specialPriorities: SpecialPriorities
    specialSkips: SpecialSkips
    rankOrder: RankOrder
    pointBudget: number
    // Each phase ends once this long passes without a better plan.
    stallMs: number
    statSettings: StatSettings
    statBoardSettings: Record<AllBoardsStatId, StatBoardSettings>
    boards?: MainBoardId[]
}

// Ends the search early with the plan it has.
type StopMessage = { type: "stop" }

let stopRequested = false

const shouldStop = () => {
    return stopRequested
}

const optimize = (message: StartMessage) => {
    const {
        classPreset,
        priorities,
        minimums,
        maximums,
        specialPriorities,
        specialSkips,
        rankOrder,
        pointBudget,
        stallMs,
        statSettings,
        statBoardSettings,
        boards,
    } = message
    // Ariel and Marchutan have their own points, so their searches run
    // alongside the main boards' (all yield to each other) and each ends on
    // its own stall window.
    const statPlans = Promise.all(
        ALL_BOARDS_STAT_IDS.map((board) =>
            searchStatBoardRoute(board, statBoardSettings[board], {
                maxMs: MAX_SEARCH_MS,
                stallMs: stallMs,
                shouldStop: shouldStop,
            }),
        ),
    )
    const main = optimizePriorityPlans(
        classPreset,
        priorities,
        minimums,
        maximums,
        specialPriorities,
        specialSkips,
        rankOrder,
        pointBudget,
        { stallMs: stallMs, shouldStop: shouldStop },
        statSettings,
        (progress: PriorityPlannerProgress) => {
            globalThis.postMessage({ type: "progress", progress: progress })
        },
        boards,
    )
    void Promise.all([main, statPlans])
        .then(([{ plans, shortfalls, specialNodes, finds }, statRoutes]) =>
            globalThis.postMessage({
                type: "done",
                plans: plans,
                statPlans: Object.fromEntries(
                    ALL_BOARDS_STAT_IDS.map((board, index) => [
                        board,
                        statRoutes[index],
                    ]),
                ),
                shortfalls: shortfalls,
                specialNodes: specialNodes,
                finds: finds,
            }),
        )
        .catch((error: unknown) => {
            globalThis.postMessage({
                type: "error",
                message:
                    error instanceof Error
                        ? error.message
                        : "The priority planner failed.",
            })
        })
}

globalThis.addEventListener(
    "message",
    (event: MessageEvent<StartMessage | StopMessage>) => {
        if (event.data.type === "stop") {
            stopRequested = true
            return
        }

        stopRequested = false
        optimize(event.data)
    },
)
