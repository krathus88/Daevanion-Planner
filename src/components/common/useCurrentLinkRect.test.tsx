import { render } from "@testing-library/react"
import { useRef } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
    useCurrentLinkRect,
    type LinkRect,
    type LinkRectMemory,
} from "./useCurrentLinkRect"

// jsdom has no ResizeObserver or layout: the observer reports on observe, and
// each link's offsets come from its data attributes.
class ReportingObserver {
    private readonly callback: () => void

    constructor(callback: () => void) {
        this.callback = callback
    }

    observe() {
        this.callback()
    }
    disconnect() {}
}

const offset = (name: string) => {
    return function (this: HTMLElement) {
        return Number(this.dataset[name] ?? 0)
    }
}

type ProbeProps = {
    current: string | null
    memory?: LinkRectMemory
    onRender: (result: { rect: LinkRect | null; isShown: boolean }) => void
}

const Probe = ({ current, memory, onRender }: ProbeProps) => {
    const navRef = useRef<HTMLElement>(null)
    const result = useCurrentLinkRect(navRef, current, memory)

    onRender(result)

    return (
        <nav ref={navRef}>
            {["a", "b"].map((page, index) => (
                <a
                    key={page}
                    href={`/${page}`}
                    aria-current={page === current ? "page" : undefined}
                    data-left={index * 100}
                    data-width={80}
                    data-height={40}
                >
                    {page}
                </a>
            ))}
        </nav>
    )
}

beforeEach(() => {
    vi.stubGlobal("ResizeObserver", ReportingObserver)
    vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockImplementation(
        offset("left"),
    )
    vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockReturnValue(0)
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(
        offset("width"),
    )
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(
        offset("height"),
    )
})

afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
})

describe("useCurrentLinkRect", () => {
    it("follows the current link", () => {
        const onRender = vi.fn()
        const { rerender } = render(<Probe current="a" onRender={onRender} />)

        expect(onRender).toHaveBeenLastCalledWith({
            rect: { x: 0, y: 0, width: 80, height: 40 },
            isShown: true,
        })

        rerender(<Probe current="b" onRender={onRender} />)

        expect(onRender).toHaveBeenLastCalledWith({
            rect: { x: 100, y: 0, width: 80, height: 40 },
            isShown: true,
        })
    })

    it("keeps the last place, hidden, without a current link", () => {
        const onRender = vi.fn()
        const { rerender } = render(<Probe current="b" onRender={onRender} />)

        rerender(<Probe current={null} onRender={onRender} />)

        expect(onRender).toHaveBeenLastCalledWith({
            rect: { x: 100, y: 0, width: 80, height: 40 },
            isShown: false,
        })
    })

    it("starts a new mount from the remembered place", () => {
        const memory: LinkRectMemory = { rect: null }
        const first = render(
            <Probe current="b" memory={memory} onRender={() => {}} />,
        )
        first.unmount()

        const onRender = vi.fn()
        render(<Probe current="a" memory={memory} onRender={onRender} />)

        expect(onRender.mock.calls[0][0].rect).toEqual({
            x: 100,
            y: 0,
            width: 80,
            height: 40,
        })
        expect(memory.rect).toEqual({ x: 0, y: 0, width: 80, height: 40 })
    })
})
