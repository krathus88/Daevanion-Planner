import type { TrackerData } from "@tracker/types"

type Choices = TrackerData["sharedIgnored"][string]

// A sharer's ignored tasks as the user sees them: the sharer's own list, with
// the user's choices on top (true ignores a task, false shows it again).
export const getSharedIgnored = (
    ignored: TrackerData["ignored"],
    choices: Choices | undefined,
) => {
    const seen: TrackerData["ignored"] = {}
    const owners = new Set([
        ...Object.keys(ignored),
        ...Object.keys(choices ?? {}),
    ])

    for (const owner of owners) {
        const taskIds = new Set(ignored[owner] ?? [])

        for (const [taskId, ignore] of Object.entries(choices?.[owner] ?? {})) {
            if (ignore) {
                taskIds.add(taskId)
            } else {
                taskIds.delete(taskId)
            }
        }

        if (taskIds.size > 0) {
            seen[owner] = [...taskIds]
        }
    }

    return seen
}

// The user ignores or shows a task on a sharer's character. A choice that
// matches the sharer's own is dropped, so it follows the sharer again.
export const setSharedIgnored = (
    data: TrackerData,
    sharerId: string,
    sharerIgnored: TrackerData["ignored"],
    owner: string,
    taskId: string,
    ignored: boolean,
) => {
    const { [sharerId]: current = {}, ...otherSharers } = data.sharedIgnored
    const { [owner]: tasks = {}, ...otherOwners } = current
    const sharerIgnores = sharerIgnored[owner]?.includes(taskId) ?? false
    const nextTasks = { ...tasks, [taskId]: ignored }

    if (ignored === sharerIgnores) {
        delete nextTasks[taskId]
    }

    const nextOwners =
        Object.keys(nextTasks).length > 0
            ? { ...otherOwners, [owner]: nextTasks }
            : otherOwners

    return {
        ...data,
        sharedIgnored:
            Object.keys(nextOwners).length > 0
                ? { ...otherSharers, [sharerId]: nextOwners }
                : otherSharers,
    }
}
