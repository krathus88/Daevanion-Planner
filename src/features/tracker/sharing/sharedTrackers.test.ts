// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest"

const db = vi.hoisted(() => {
    return {
        rows: [] as { owner_id: string; value: unknown }[],
        filter: "",
        subscribed: null as ((status: string) => void) | null,
        changeHandler: null as ((payload: unknown) => void) | null,
    }
})

vi.mock("@account/auth", () => {
    return {
        readAuth: () => ({ status: "signedIn", userId: "me" }),
        subscribeToAuth: () => () => {},
    }
})

vi.mock("@account/supabaseClient", () => {
    const channel = {
        on: (
            _event: string,
            filter: { filter: string },
            handler: (payload: unknown) => void,
        ) => {
            db.filter = filter.filter
            db.changeHandler = handler

            return channel
        },
        subscribe: (callback: (status: string) => void) => {
            db.subscribed = callback

            return channel
        },
    }

    return {
        supabase: {
            from: () => {
                return {
                    select: () => {
                        const all = Promise.resolve({
                            data: db.rows,
                            error: null,
                        })

                        return Object.assign(all, {
                            eq: (_column: string, ownerId: string) => {
                                return {
                                    maybeSingle: async () => {
                                        return {
                                            data:
                                                db.rows.find(
                                                    (row) =>
                                                        row.owner_id ===
                                                        ownerId,
                                                ) ?? null,
                                            error: null,
                                        }
                                    },
                                }
                            },
                        })
                    },
                }
            },
            channel: () => channel,
            removeChannel: async () => {},
        },
    }
})

const VALUE = {
    characters: [{ id: "a", name: "Aria", classId: "cleric", server: "siel" }],
    tasks: null,
    counts: {},
    entries: {},
    ignored: {},
    energy: {},
    cubeKeys: { a: 3 },
    seasonCoins: {},
    corridorsLeft: {},
    pityLeft: {},
    corridorHolds: {},
    membership: false,
    minimized: [],
    goalsOpen: [],
    arena: {},
    declined: [],
    notes: {},
    gear: "1301:3200:183500:Aria",
}

const load = async () => {
    vi.resetModules()

    return import("./sharedTrackers")
}

const watch = async (module: Awaited<ReturnType<typeof load>>) => {
    module.subscribeToSharedTrackers(() => {})
    db.subscribed?.("SUBSCRIBED")
    await vi.waitFor(() => {
        expect(module.readSharedTrackers()).not.toEqual([])
    })
}

beforeEach(() => {
    db.rows = [{ owner_id: "ashe", value: VALUE }]
    db.filter = ""
    db.subscribed = null
    db.changeHandler = null
})

describe("toSharedTracker", () => {
    it("reads the tracker data and the gear lines", async () => {
        const module = await load()
        const tracker = module.toSharedTracker({
            owner_id: "ashe",
            value: VALUE,
        })

        expect(tracker.ownerId).toBe("ashe")
        expect(tracker.data.characters).toHaveLength(1)
        expect(tracker.data.cubeKeys).toEqual({ a: 3 })
        expect(tracker.data.membership).toBe(false)
        expect(tracker.gear).toBe("1301:3200:183500:Aria")
    })

    it("reads a broken value as empty", async () => {
        const module = await load()
        const tracker = module.toSharedTracker({ owner_id: "x", value: 5 })

        expect(tracker.data.characters).toEqual([])
        expect(tracker.gear).toBe("")
    })
})

describe("the shared trackers", () => {
    it("loads the views shared with the user", async () => {
        const module = await load()

        await watch(module)

        expect(db.filter).toBe("viewer_id=eq.me")
        expect(module.readSharedTrackers()[0]?.ownerId).toBe("ashe")
    })

    it("reloads one owner's view when it changes", async () => {
        const module = await load()

        await watch(module)

        const characters = [
            ...VALUE.characters,
            { id: "b", name: "Bran", classId: "templar", server: "siel" },
        ]

        db.rows = [{ owner_id: "ashe", value: { ...VALUE, characters } }]
        db.changeHandler?.({ eventType: "UPDATE", new: { owner_id: "ashe" } })

        await vi.waitFor(() => {
            expect(
                module.readSharedTrackers()[0]?.data.characters,
            ).toHaveLength(2)
        })
    })

    it("keeps unchanged parts as the same objects", async () => {
        const module = await load()

        await watch(module)

        const before = module.readSharedTrackers()[0]

        db.rows = [
            { owner_id: "ashe", value: { ...VALUE, cubeKeys: { a: 4 } } },
        ]
        db.changeHandler?.({ eventType: "UPDATE", new: { owner_id: "ashe" } })

        await vi.waitFor(() => {
            expect(module.readSharedTrackers()[0]?.data.cubeKeys).toEqual({
                a: 4,
            })
        })
        expect(module.readSharedTrackers()[0]?.data.characters).toBe(
            before?.data.characters,
        )
    })

    it("shows game data that came while the owner's site was closed", async () => {
        const module = await load()

        await watch(module)

        const snapshot = {
            v: 1,
            character: { name: "Aria", server: 1301, class: 30 },
            items: { "1": { "630900003": 9 } },
        }

        db.rows = [{ owner_id: "ashe", value: { ...VALUE, game: [snapshot] } }]
        db.changeHandler?.({ eventType: "UPDATE", new: { owner_id: "ashe" } })

        await vi.waitFor(() => {
            expect(module.readSharedTrackers()[0]?.data.cubeKeys).toEqual({
                a: 9,
            })
        })
    })

    it("drops a view taken back", async () => {
        const module = await load()

        await watch(module)
        db.changeHandler?.({ eventType: "DELETE", old: { owner_id: "ashe" } })

        expect(module.readSharedTrackers()).toEqual([])
    })
})
