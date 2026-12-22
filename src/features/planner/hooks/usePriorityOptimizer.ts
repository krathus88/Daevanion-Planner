import type { ClassPreset } from "@config/classPresets"
import { useEffect, useRef, useState } from "react"
import {
    ALL_BOARDS_STAT_IDS,
    BOARD_NAMES,
    MAIN_BOARD_IDS,
    type AllBoardsStatId,
    type BoardId,
} from "@config/boards"
import { errorMessage } from "@planner/logic/errorMessage"
import { formatPlanTime } from "@planner/logic/formatPlanTime"
import {
    joinParagraphs,
    searchSummary,
    type SearchFinds,
} from "@planner/logic/improvementStatus"
import type { PriorityPlannerProgress } from "@planner/logic/priorityPlanner"
import {
    applyAbilitySkips,
    readAbilityMaximums,
    readAbilityMinimums,
    readAbilityPriorities,
    readAbilitySkips,
    resolveAbilityMinimums,
    type MinimumShortfall,
    type PriorityBoardPlan,
    type PriorityPlans,
} from "@planner/storage/abilityPriorities"
import {
    notifyPlansReplaced,
    readBoardProgress,
    readPlannerHistory,
    writeBoardProgress,
    writePlannerHistory,
    type ActivePlanner,
    type SavedPlanner,
} from "@planner/storage/boardStorage"
import {
    readStatBoardSettings,
    type StatBoardSettings,
} from "@planner/storage/statBoardSettings"
import { readRankOrder } from "@planner/storage/rankOrder"
import {
    readSpecialPriorities,
    readSpecialSkips,
} from "@planner/storage/specialPriorities"
import { readStatSettings } from "@planner/storage/statPriorities"

type PriorityWorkerMessage =
    | { type: "progress"; progress: PriorityPlannerProgress }
    | {
          type: "done"
          plans: PriorityPlans
          statPlans: StatBoardPlans
          shortfalls: MinimumShortfall[]
          specialNodes: { taken: number; total: number }
          finds: SearchFinds
      }
    | { type: "error"; message: string }

type RecordedPlans = Partial<Record<BoardId, SavedPlanner>>

type StatBoardPlans = Record<AllBoardsStatId, PriorityBoardPlan>

type AllStatBoardSettings = Record<AllBoardsStatId, StatBoardSettings>

// "A", "A and B", "A, B and C".
const joinNames = (names: string[]) => {
    return names.length < 2
        ? names.join("")
        : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`
}

// The latest worker progress and when it arrived (Date.now), so the page can
// keep its clocks running between messages.
export type ReceivedProgress = PriorityPlannerProgress & { receivedAt: number }

type UsePriorityOptimizerOptions = {
    classPreset: ClassPreset
    totalPoints: number
    onComplete: (applyResults: () => void) => void
}

export type OptimizeShortfall = {
    shortfalls: MinimumShortfall[]
    specialNodes: { taken: number; total: number }
}

export const usePriorityOptimizer = ({
    classPreset,
    totalPoints,
    onComplete,
}: UsePriorityOptimizerOptions) => {
    const [progress, setProgress] = useState<ReceivedProgress | null>(null)
    const [message, setMessage] = useState("")
    const [shortfall, setShortfall] = useState<OptimizeShortfall | null>(null)
    const [isOptimizing, setIsOptimizing] = useState(false)
    // Stop was pressed; the worker is wrapping up its plan.
    const [isStopping, setIsStopping] = useState(false)
    const workerRef = useRef<Worker | null>(null)

    useEffect(() => () => workerRef.current?.terminate(), [])

    const finish = (worker: Worker) => {
        worker.terminate()
        if (workerRef.current === worker) {
            workerRef.current = null
        }

        setIsOptimizing(false)
        setIsStopping(false)
    }

    const recordPlans = (
        mainPlans: PriorityPlans,
        statPlans: StatBoardPlans,
        statSettings: AllStatBoardSettings,
        finds: SearchFinds,
    ) => {
        const plans = { ...mainPlans, ...statPlans }
        // A stat board's route is left as is until it has points to spend.
        const plannedStatBoards = ALL_BOARDS_STAT_IDS.filter((board) => {
            return statSettings[board].points > 0
        })
        const idleStatBoards = ALL_BOARDS_STAT_IDS.filter((board) => {
            return statSettings[board].points === 0
        })
        const boards = [...MAIN_BOARD_IDS, ...plannedStatBoards]
        const now = Date.now()
        const planName = `Priority plan · ${formatPlanTime(now)}`
        const entries: RecordedPlans = {}
        const errors: string[] = []

        for (const layoutName of boards) {
            const stored = readPlannerHistory(classPreset.id, layoutName)
            if (stored.error) {
                errors.push(`${BOARD_NAMES[layoutName]}: ${stored.error}`)
                continue
            }

            const plan = plans[layoutName]
            const entry: SavedPlanner = {
                id: crypto.randomUUID(),
                name: planName,
                createdAt: now,
                targetCells: plan.targetCells,
                plannedPath: plan.plannedPath,
                plannedCost: plan.plannedCost,
                availablePoints: plan.plannedCost,
            }
            const saveError = writePlannerHistory(classPreset.id, layoutName, [
                entry,
                ...(stored.value ?? []),
            ])
            if (saveError) {
                errors.push(`${BOARD_NAMES[layoutName]}: ${saveError}`)
                continue
            }

            entries[layoutName] = entry
        }

        if (errors.length > 0) {
            setMessage(
                `Some board plans could not be fully saved: ${errors.join(" ")}`,
            )
        } else {
            const spent = MAIN_BOARD_IDS.reduce(
                (sum, layoutName) => sum + plans[layoutName].plannedCost,
                0,
            )
            const statUses = plannedStatBoards.map((board) => {
                const name = BOARD_NAMES[board]
                return `${name} using ${plans[board].plannedCost} of ${statSettings[board].points} ${name} points`
            })
            const idleNames = idleStatBoards.map((board) => BOARD_NAMES[board])
            const mainUse = `Optimized all four boards using ${spent} of ${totalPoints} shared points`
            const used =
                statUses.length > 0
                    ? `${mainUse}, and ${joinNames(statUses)}.`
                    : `${mainUse}.`
            const idle =
                idleNames.length === 0
                    ? ""
                    : idleNames.length === 1
                      ? ` ${idleNames[0]} has no points, so its route was left as is.`
                      : ` ${joinNames(idleNames)} have no points, so their routes were left as is.`
            const optimized = used + idle
            const summary = searchSummary({ finds: finds, noun: "plan" })
            setMessage(joinParagraphs(optimized, summary))
        }

        return entries
    }

    // Called once the All boards tab is open, so a run doesn't replace the
    // board you're on.
    const applyPlans = (entries: RecordedPlans) => {
        const errors: string[] = []
        for (const layoutName of Object.keys(entries) as BoardId[]) {
            const entry = entries[layoutName]
            if (!entry) {
                continue
            }

            const previous = readBoardProgress(classPreset.id, layoutName)
            if (previous.error) {
                errors.push(`${BOARD_NAMES[layoutName]}: ${previous.error}`)
                continue
            }

            const activePlanner: ActivePlanner = {
                id: entry.id,
                name: entry.name,
                source: "history",
            }
            const progressError = writeBoardProgress(
                classPreset.id,
                layoutName,
                {
                    selectedCells: previous.value?.selectedCells ?? [],
                    availablePoints: entry.availablePoints,
                    targetCells: entry.targetCells,
                    plannedPath: entry.plannedPath,
                    plannedCost: entry.plannedCost,
                    activePlanner: activePlanner,
                },
            )
            if (progressError) {
                errors.push(`${BOARD_NAMES[layoutName]}: ${progressError}`)
            }
        }

        if (errors.length > 0) {
            setMessage(`Some boards could not be updated: ${errors.join(" ")}`)
        }

        notifyPlansReplaced()
    }

    const handleMessage = (
        worker: Worker,
        data: PriorityWorkerMessage,
        statSettings: AllStatBoardSettings,
    ) => {
        if (data.type === "progress") {
            setProgress({ ...data.progress, receivedAt: Date.now() })
            return
        }

        finish(worker)
        if (data.type === "error") {
            setMessage(data.message)
            return
        }

        try {
            const entries = recordPlans(
                data.plans,
                data.statPlans,
                statSettings,
                data.finds,
            )
            onComplete(() => applyPlans(entries))
            const isShort =
                data.shortfalls.length > 0 ||
                data.specialNodes.taken < data.specialNodes.total
            setShortfall(
                isShort
                    ? {
                          shortfalls: data.shortfalls,
                          specialNodes: data.specialNodes,
                      }
                    : null,
            )
        } catch (error) {
            setMessage(
                error instanceof Error
                    ? `Plans were found but could not be saved: ${error.message}`
                    : "Plans were found but could not be saved.",
            )
        }
    }

    // The search ends once stallSeconds pass without a better plan.
    const optimize = (stallSeconds: number) => {
        setMessage("")
        setShortfall(null)
        setProgress(null)

        let settings
        try {
            const priorities = readAbilityPriorities(classPreset)
            const limits = applyAbilitySkips(
                {
                    minimums: resolveAbilityMinimums(
                        classPreset,
                        priorities,
                        readAbilityMinimums(classPreset),
                    ),
                    maximums: readAbilityMaximums(classPreset),
                },
                readAbilitySkips(classPreset),
            )
            settings = {
                priorities: priorities,
                minimums: limits.minimums,
                maximums: limits.maximums,
                specialPriorities: readSpecialPriorities(classPreset.id),
                specialSkips: readSpecialSkips(classPreset.id),
                rankOrder: readRankOrder(classPreset.id),
                statSettings: readStatSettings(classPreset.id),
                statBoardSettings: Object.fromEntries(
                    ALL_BOARDS_STAT_IDS.map((board) => [
                        board,
                        readStatBoardSettings(classPreset.id, board),
                    ]),
                ) as AllStatBoardSettings,
            }
        } catch (error) {
            setMessage(
                errorMessage(error, "Could not load class ability priorities."),
            )
            return
        }

        try {
            const worker = new Worker(
                new URL(
                    "../workers/priorityPlanner.worker.ts",
                    import.meta.url,
                ),
                { type: "module" },
            )
            workerRef.current = worker
            setIsOptimizing(true)
            worker.onmessage = (event: MessageEvent<PriorityWorkerMessage>) =>
                handleMessage(worker, event.data, settings.statBoardSettings)
            worker.onerror = (event) => {
                finish(worker)
                setMessage(
                    event.message || "The all-board priority optimizer failed.",
                )
            }
            worker.onmessageerror = () => {
                finish(worker)
                setMessage("The all-board optimizer returned unreadable data.")
            }
            worker.postMessage({
                type: "start",
                classPreset: classPreset,
                ...settings,
                pointBudget: totalPoints,
                stallMs: stallSeconds * 1000,
            })
        } catch (error) {
            workerRef.current?.terminate()
            workerRef.current = null
            setIsOptimizing(false)
            setMessage(
                errorMessage(
                    error,
                    "The all-board priority optimizer could not start.",
                ),
            )
        }
    }

    // Ends the search early and keeps the best plan so far.
    const stop = () => {
        workerRef.current?.postMessage({ type: "stop" })
        setIsStopping(true)
    }

    const cancel = () => {
        workerRef.current?.terminate()
        workerRef.current = null
        setIsOptimizing(false)
        setIsStopping(false)
        setProgress(null)
        setShortfall(null)
        setMessage("All-board optimization cancelled.")
    }

    return {
        isOptimizing: isOptimizing,
        isStopping: isStopping,
        progress: progress,
        message: message,
        shortfall: shortfall,
        optimize: optimize,
        stop: stop,
        cancel: cancel,
    }
}
