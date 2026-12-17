// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest"

const db = vi.hoisted(() => {
    return {
        auth: { status: "loading" } as { status: string; userId?: string },
        authListener: null as (() => void) | null,
        rows: [] as unknown[],
        requestResult: { data: "sent", error: null } as {
            data: unknown
            error: object | null
        },
        rpcCalls: [] as [string, unknown][],
        writes: [] as { kind: string; value?: unknown; eq: string[][] }[],
        filters: [] as string[],
        subscribed: null as ((status: string) => void) | null,
        changeHandlers: [] as (() => void)[],
        removed: 0,
    }
})

vi.mock("@account/auth", () => {
    return {
        readAuth: () => db.auth,
        subscribeToAuth: (listener: () => void) => {
            db.authListener = listener

            return () => {}
        },
    }
})

vi.mock("@account/supabaseClient", () => {
    const channel = {
        on: (
            _event: string,
            filter: { filter: string },
            handler: () => void,
        ) => {
            db.filters.push(filter.filter)
            db.changeHandlers.push(handler)

            return channel
        },
        subscribe: (callback: (status: string) => void) => {
            db.subscribed = callback

            return channel
        },
    }

    // update(...).eq(...).eq(...) or delete().eq(...).eq(...), awaited.
    const write = (kind: string, value?: unknown) => {
        const entry = { kind: kind, value: value, eq: [] as string[][] }
        const chain = {
            eq: (column: string, id: string) => {
                entry.eq.push([column, id])

                return chain
            },
            then: (resolve: (result: { error: null }) => void) => {
                db.writes.push(entry)
                resolve({ error: null })
            },
        }

        return chain
    }

    return {
        supabase: {
            rpc: async (name: string, args?: unknown) => {
                db.rpcCalls.push([name, args])

                return name === "list_tracker_shares"
                    ? { data: db.rows, error: null }
                    : db.requestResult
            },
            from: () => {
                return {
                    update: (value: unknown) => write("update", value),
                    delete: () => write("delete"),
                }
            },
            channel: () => channel,
            removeChannel: async () => {
                db.removed++
            },
        },
    }
})

const ROW = {
    owner_id: "me",
    viewer_id: "ashe",
    status: "pending",
    hidden: [],
    offered: true,
    requested_at: "2026-12-17T10:00:00+00:00",
    other_name: "Ashe",
    other_discord_id: "260192374729342978",
}

const load = async () => {
    vi.resetModules()

    return import("./trackerShares")
}

const signIn = () => {
    db.auth = { status: "signedIn", userId: "me" }
    db.authListener?.()
}

beforeEach(() => {
    db.auth = { status: "signedIn", userId: "me" }
    db.authListener = null
    db.rows = [ROW]
    db.requestResult = { data: "sent", error: null }
    db.rpcCalls = []
    db.writes = []
    db.filters = []
    db.subscribed = null
    db.changeHandlers = []
    db.removed = 0
})

describe("toTrackerShare", () => {
    it("reads a row from either side", async () => {
        const shares = await load()

        expect(shares.toTrackerShare(ROW, "me")).toEqual({
            ownerId: "me",
            viewerId: "ashe",
            status: "pending",
            hidden: [],
            offered: true,
            requestedAt: Date.parse("2026-12-17T10:00:00Z"),
            name: "Ashe",
            discordId: "260192374729342978",
            own: true,
        })
        expect(shares.toTrackerShare(ROW, "ashe")?.own).toBe(false)
    })

    it("skips rows it doesn't understand", async () => {
        const shares = await load()

        expect(
            shares.toTrackerShare({ ...ROW, status: "blocked" }, "me"),
        ).toBeNull()
    })
})

describe("the share list", () => {
    it("follows both sides of the user's shares and loads on connect", async () => {
        const shares = await load()
        const onChange = vi.fn()

        shares.subscribeToTrackerShares(onChange)

        expect(db.filters).toEqual(["owner_id=eq.me", "viewer_id=eq.me"])

        db.subscribed?.("SUBSCRIBED")
        await vi.waitFor(() => {
            expect(shares.readTrackerShares()).toHaveLength(1)
        })
        expect(onChange).toHaveBeenCalled()
    })

    it("reloads when a share changes", async () => {
        const shares = await load()

        shares.subscribeToTrackerShares(() => {})
        db.subscribed?.("SUBSCRIBED")
        await vi.waitFor(() => {
            expect(shares.readTrackerShares()).toHaveLength(1)
        })

        db.rows = [ROW, { ...ROW, viewer_id: "bee", other_name: "Bee" }]
        db.changeHandlers[0]?.()

        await vi.waitFor(() => {
            expect(shares.readTrackerShares()).toHaveLength(2)
        })
    })

    it("waits for a login, and drops the shares on logout", async () => {
        db.auth = { status: "signedOut" }

        const shares = await load()

        shares.subscribeToTrackerShares(() => {})

        expect(db.subscribed).toBeNull()

        signIn()
        db.subscribed?.("SUBSCRIBED")
        await vi.waitFor(() => {
            expect(shares.readTrackerShares()).toHaveLength(1)
        })

        db.auth = { status: "signedOut" }
        db.authListener?.()

        expect(shares.readTrackerShares()).toEqual([])
        expect(db.removed).toBe(1)
    })
})

describe("asking and answering", () => {
    it("asks by the trimmed Discord id and passes the answer on", async () => {
        const shares = await load()

        db.requestResult = { data: "unknown", error: null }

        await expect(shares.requestTrackerShare(" 123 ")).resolves.toBe(
            "unknown",
        )
        expect(db.rpcCalls).toContainEqual([
            "request_tracker_share",
            { p_discord_id: "123", p_offer: false },
        ])
    })

    it("asks with the user's own characters on offer", async () => {
        const shares = await load()

        await shares.requestTrackerShare("123", true)

        expect(db.rpcCalls).toContainEqual([
            "request_tracker_share",
            { p_discord_id: "123", p_offer: true },
        ])
    })

    it("accepts one way or both ways, and shares back", async () => {
        const shares = await load()

        await shares.acceptTrackerShare("ashe")
        await shares.acceptTrackerShare("bee", true)
        await shares.shareTrackerBack("cid")

        expect(db.rpcCalls).toEqual(
            expect.arrayContaining([
                ["accept_tracker_share", { p_viewer: "ashe", p_both: false }],
                ["accept_tracker_share", { p_viewer: "bee", p_both: true }],
                ["share_tracker_back", { p_other: "cid" }],
            ]),
        )
    })

    it("calls a failed or odd answer an error", async () => {
        const shares = await load()

        db.requestResult = { data: null, error: { message: "x" } }
        await expect(shares.requestTrackerShare("1")).resolves.toBe("error")

        db.requestResult = { data: "maybe", error: null }
        await expect(shares.requestTrackerShare("1")).resolves.toBe("error")
    })

    it("hides and ends shares by both ids", async () => {
        const shares = await load()

        await shares.setTrackerShareHidden("ashe", ["c1"])
        await shares.endTrackerShare("bee", "me")

        expect(db.writes).toEqual([
            {
                kind: "update",
                value: { hidden: ["c1"] },
                eq: [
                    ["owner_id", "me"],
                    ["viewer_id", "ashe"],
                ],
            },
            {
                kind: "delete",
                value: undefined,
                eq: [
                    ["owner_id", "bee"],
                    ["viewer_id", "me"],
                ],
            },
        ])
    })
})
