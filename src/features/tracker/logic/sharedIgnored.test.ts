import { describe, expect, it } from "vitest"
import { parseTrackerData } from "@tracker/storage/trackerData"
import type { TrackerData } from "@tracker/types"
import { getSharedIgnored, setSharedIgnored } from "./sharedIgnored"

const withChoices = (sharedIgnored: TrackerData["sharedIgnored"]) => {
    return { ...parseTrackerData({}), sharedIgnored: sharedIgnored }
}

describe("getSharedIgnored", () => {
    it("is the sharer's list without choices", () => {
        expect(getSharedIgnored({ a: ["x"] }, undefined)).toEqual({
            a: ["x"],
        })
    })

    it("puts the viewer's choices on top", () => {
        expect(
            getSharedIgnored(
                { a: ["x", "y"], b: ["z"] },
                { a: { y: false, w: true }, b: { z: false }, c: { v: true } },
            ),
        ).toEqual({ a: ["x", "w"], c: ["v"] })
    })
})

describe("setSharedIgnored", () => {
    it("saves a choice that differs from the sharer's", () => {
        const next = setSharedIgnored(
            withChoices({}),
            "ashe",
            { a: ["x"] },
            "a",
            "y",
            true,
        )

        expect(next.sharedIgnored).toEqual({ ashe: { a: { y: true } } })

        expect(
            setSharedIgnored(next, "ashe", { a: ["x"] }, "a", "x", false)
                .sharedIgnored,
        ).toEqual({ ashe: { a: { y: true, x: false } } })
    })

    it("drops a choice that matches the sharer's again, and empty levels", () => {
        const next = setSharedIgnored(
            withChoices({ ashe: { a: { y: true } }, fore: { b: { z: true } } }),
            "ashe",
            {},
            "a",
            "y",
            false,
        )

        expect(next.sharedIgnored).toEqual({ fore: { b: { z: true } } })
    })
})

describe("parseTrackerData", () => {
    it("keeps shared ignore choices and drops bad ones", () => {
        expect(
            parseTrackerData({
                sharedIgnored: {
                    ashe: { a: { x: true, y: "no" }, b: "nope" },
                    fore: [],
                },
            }).sharedIgnored,
        ).toEqual({ ashe: { a: { x: true } } })
    })
})
