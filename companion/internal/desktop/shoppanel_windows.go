package desktop

import (
	"image"
	"strconv"
	"syscall"
	"unsafe"
)

// The shop panel: while a shop tab selling pets is open, a column in the
// game window's bottom right corner (growing upward) listing the pets the
// user's filters let through: portrait, souls to Insight Lv3, and tags for
// where they can be had. Click-through like the widget, on the tray's
// thread; an overlay (overlay_windows.go). Its spot, zoom and most rows are
// shopPlacement (overlayedit_windows.go).

// ShopView is what the shop panel shows: pets, or when none is left to show,
// "No pet worth buying" and Empty saying why.
type ShopView struct {
	Pets  []ShopPet
	Empty string
}

// ShopPet is one pet in the shop panel.
type ShopPet struct {
	Name string
	// Its portrait; nil draws an empty square.
	Icon image.Image
	// Its Insight level (0 locked, 3 shown muted), negative when unknown,
	// and its souls toward the next level.
	Level int
	Souls int
	// This entry was bought: drawn faded but its level and souls, with
	// "✓ Bought" after its tags.
	Bought bool
	// Where it can be had (shop.Tags): its maps, dungeon, fieldBoss, or
	// notWild alone.
	Tags []string
}

var (
	msimg32 = syscall.NewLazyDLL("msimg32.dll")

	clientToScreen     = user32.NewProc("ClientToScreen")
	roundRect          = gdi32.NewProc("RoundRect")
	createDIBSection   = gdi32.NewProc("CreateDIBSection")
	createCompatibleDC = gdi32.NewProc("CreateCompatibleDC")
	deleteDC           = gdi32.NewProc("DeleteDC")
	alphaBlend         = msimg32.NewProc("AlphaBlend")
)

// bitmapInfo is a BITMAPINFOHEADER (no color table: 32 bits per pixel).
type bitmapInfo struct {
	Size          uint32
	Width, Height int32
	Planes, Bits  uint16
	Compression   uint32
	SizeImage     uint32
	XPels, YPels  int32
	Used          uint32
	Important     uint32
}

// drawPixels draws premultiplied BGRA rows (iconPixels) at x, y, blending
// by their alpha.
func drawPixels(dc uintptr, x, y, size int32, pixels []byte) {
	info := bitmapInfo{Size: 40, Width: size, Height: -size, Planes: 1, Bits: 32}
	var bits unsafe.Pointer
	bitmap, _, _ := createDIBSection.Call(dc, uintptr(unsafe.Pointer(&info)), 0, uintptr(unsafe.Pointer(&bits)), 0, 0)
	if bitmap == 0 || bits == nil {
		return
	}
	defer deleteObject.Call(bitmap)
	copy(unsafe.Slice((*byte)(bits), len(pixels)), pixels)
	memory, _, _ := createCompatibleDC.Call(dc)
	defer deleteDC.Call(memory)
	old, _, _ := selectObject.Call(memory, bitmap)
	defer selectObject.Call(memory, old)
	// BLENDFUNCTION{AC_SRC_OVER, 0, 255, AC_SRC_ALPHA}, passed by value.
	const blend = 0x01ff0000
	alphaBlend.Call(dc, uintptr(x), uintptr(y), uintptr(size), uintptr(size), memory, 0, 0, uintptr(size), uintptr(size), blend)
}

const (
	wmShopPanel = 0x8000 + 3 // WM_APP + 3: the shop panel's pets changed
	fwSemibold  = 600
	dtCenter    = 0x0001
	dtRight     = 0x0002
	colorMuted  = 0xb7a8a4 // #a4a8b7
	colorTagInk = 0x30221d // the panel's background, as tag text
	colorIconBg = 0x3d2c26 // #262c3d, an empty portrait
)

// Tag colors (BGR) and names: one per continent, pets not in the wild,
// dungeon bosses and field bosses (shop.Sources).
var tagColors = map[string]uintptr{
	"verteron":      0x9ad35f, // #5fd39a green
	"reshanta":      0xf08cb4, // #b48cf0 purple
	"outerReshanta": 0xd6c85c, // #5cc8d6 teal
	"altgard":       0xf0a85b, // #5ba8f0 blue
	"notWild":       0x6c8af0, // #f08a6c coral
	"dungeon":       0x5bc0ef, // #efc05b gold
	"fieldBoss":     0x8a72f0, // #f0728a rose
}

var tagNames = map[string]string{
	"verteron":      "Verteron",
	"reshanta":      "Lower Reshanta",
	"outerReshanta": "Outer Reshanta",
	"altgard":       "Altgard",
	"notWild":       "Not in the wild",
	"dungeon":       "Dungeon",
	"fieldBoss":     "Field boss",
}

type shopPanel struct {
	hwnd uintptr
	// The monitor's scale, and that times the placement's zoom: what px
	// scales by.
	dpi      float64
	scale    float64
	nameFont uintptr
	tagFont  uintptr
	// What main asked for last (nil: hidden), and the opacity preview's
	// sample shown over it meanwhile.
	view    *ShopView
	preview *ShopView
	// What is laid out: one of those, or the edit sample.
	shown *ShopView
	// Where it sits, in screen pixels.
	x, y, w, h int32
	// Rows laid out for painting, in window pixels.
	rows []panelRow
	// Portraits shrunk for the current scale.
	icons map[iconKey][]byte
}

type iconKey struct {
	icon image.Image
	size int32
}

type panelRow struct {
	// A pet row has a portrait column (pet true, icon nil when none).
	pet  bool
	icon image.Image
	text string
	// The level (in its color) and souls toward the next level, at the right.
	level      string
	levelColor uintptr
	progress   string
	// A bought entry: all but its level, souls and "✓ Bought" is faded.
	bought bool
	tags   []string
	top    int32
	muted  bool
}

var currentShopPanel *shopPanel

func (p *shopPanel) px(v int) int32 {
	return int32(float64(v)*p.scale + 0.5)
}

func newShopPanel(instance uintptr) *shopPanel {
	p := &shopPanel{dpi: 1, scale: 1}
	className := wide("DaevanionCompanionShopPanel")
	class := wndClassEx{
		WndProc:   syscall.NewCallback(shopPanelProc),
		Instance:  instance,
		ClassName: className,
	}
	class.Size = uint32(unsafe.Sizeof(class))
	if r, _, _ := registerClassEx.Call(uintptr(unsafe.Pointer(&class))); r == 0 {
		return nil
	}
	style := uintptr(wsExTopmost | wsExTransparent | wsExToolWindow | wsExLayered | wsExNoActivate)
	p.hwnd, _, _ = createWindowEx.Call(style, uintptr(unsafe.Pointer(className)), uintptr(unsafe.Pointer(wide("Daevanion Companion shop"))), wsPopup, 0, 0, 0, 0, 0, 0, instance, 0)
	if p.hwnd == 0 {
		return nil
	}
	p.makeFonts()
	currentShopPanel = p
	return p
}

func (p *shopPanel) makeFonts() {
	for _, font := range []uintptr{p.nameFont, p.tagFont} {
		if font != 0 {
			deleteObject.Call(font)
		}
	}
	segoe := uintptr(unsafe.Pointer(wide("Segoe UI")))
	p.nameFont, _, _ = createFont.Call(uintptr(-p.px(15)), 0, 0, 0, fwNormal, 0, 0, 0, 1, 0, 0, antialiasedQuality, 0, segoe)
	p.tagFont, _, _ = createFont.Call(uintptr(-p.px(12)), 0, 0, 0, fwSemibold, 0, 0, 0, 1, 0, 0, antialiasedQuality, 0, segoe)
}

func (p *shopPanel) measure(font uintptr, text string) int32 {
	dc, _, _ := getDC.Call(p.hwnd)
	defer releaseDC.Call(p.hwnd, dc)
	old, _, _ := selectObject.Call(dc, font)
	defer selectObject.Call(dc, old)
	r := rect{}
	drawText.Call(dc, uintptr(unsafe.Pointer(wide(text))), ^uintptr(0), uintptr(unsafe.Pointer(&r)), dtCalcRect|dtSingleLine|dtNoPrefix)
	return r.Right - r.Left
}

// Sizes, unscaled.
const (
	panelPad     = 12
	panelLine    = 22
	panelTag     = 20
	panelTagPadX = 7
	panelTagGap  = 6
	panelPetGap  = 8
	panelInset   = 16
	// How far above the game window's bottom the panel ends, clear of the
	// shop's Purchase bar (user's pick; the corner widget stays in the corner).
	panelLift    = 200
	panelIcon    = 40
	panelIconGap = 10
	panelIconR   = 8
)

// What the panel says when no pet in the tab is left to show, and how wide
// it is then (unscaled, inside the padding): about a pet row with its level
// and souls.
const (
	noPetWorthBuying = "No pet worth buying"
	panelUsualWidth  = 270
)

// boughtLabel marks a bought entry, at the right of its tags line.
const boughtLabel = "✓ Bought"

// boughtFade is how strongly a bought entry is drawn (0-1).
const boughtFade = 0.4

// boughtRects are the bought entries' areas to fade: the portrait and the
// name line up to the level, and the tags line up to "✓ Bought". Rows must be laid out
// for the current width.
func (p *shopPanel) boughtRects() []fadeRect {
	var out []fadeRect
	left, right := p.px(panelPad), p.w-p.px(panelPad)
	for _, row := range p.rows {
		if !row.bought {
			continue
		}
		line := row.top + p.px(panelLine)
		block := line + p.px(4) + p.px(panelTag)
		badge := right - p.rightWidth(row.level, row.progress) - p.px(panelBadgeGap)
		out = append(out,
			fadeRect{left, row.top, badge, line, boughtFade},
			fadeRect{left, line, right - p.measure(p.tagFont, boughtLabel) - p.px(panelBadgeGap), block, boughtFade})
	}
	return out
}

// The gap between a pet's level and its souls.
const panelBadgeGap = 6

// rightWidth is how wide a pet's level and souls are drawn.
func (p *shopPanel) rightWidth(level, progress string) int32 {
	w := p.measure(p.tagFont, level)
	if progress != "" {
		w += p.px(panelBadgeGap) + p.measure(p.nameFont, progress)
	}
	return w
}

// widestLevel is the widest a pet's level and souls can be drawn: one soul
// short of each next level.
func (p *shopPanel) widestLevel() int32 {
	var widest int32
	for level := 0; level <= 3; level++ {
		souls := 0
		if level < 3 {
			souls = soulsToLevel[level] - 1
		}
		label, _, progress := levelText(level, souls)
		widest = max(widest, p.rightWidth(label, progress))
	}
	return widest
}

// iconPixels for the current scale, shrunk once.
func (p *shopPanel) iconPixels(icon image.Image) []byte {
	return cachedIcon(&p.icons, icon, p.px(panelIcon), p.px(panelIconR))
}

// cachedIcon is iconPixels at size, kept in cache.
func cachedIcon(cache *map[iconKey][]byte, icon image.Image, size, radius int32) []byte {
	key := iconKey{icon, size}
	if px, ok := (*cache)[key]; ok {
		return px
	}
	if *cache == nil {
		*cache = map[iconKey][]byte{}
	}
	px := iconPixels(icon, int(size), int(radius))
	(*cache)[key] = px
	return px
}

func (p *shopPanel) tagWidth(tag string) int32 {
	return p.measure(p.tagFont, tagNames[tag]) + 2*p.px(panelTagPadX)
}

// show takes what main wants shown (nil hides the panel).
func (p *shopPanel) show(view *ShopView) {
	p.view = view
	if p.preview == nil {
		p.display(view)
	}
}

// startPreview shows the sample over whatever is shown, until endPreview;
// called again, it redraws at the new opacity.
func (p *shopPanel) startPreview(sample *ShopView) {
	p.preview = sample
	p.display(sample)
}

func (p *shopPanel) endPreview() {
	if p.preview == nil {
		return
	}
	p.preview = nil
	p.display(p.view)
}

// redisplay lays out and draws again what it shows (the preview over the
// view), after its placement changed.
func (p *shopPanel) redisplay() {
	if p.preview != nil {
		p.display(p.preview)
	} else {
		p.display(p.view)
	}
}

// display lays a view out and puts the panel up, or hides it for nil. While
// it's moved and resized, it shows the edit sample instead.
func (p *shopPanel) display(view *ShopView) {
	if editing == editShop {
		view = p.editSample()
	}
	if view == nil {
		p.shown = nil
		showWindow.Call(p.hwnd, swHide)
		placeSoulPopup()
		return
	}
	p.shown = view
	p.layout()
	p.put()
	showWindow.Call(p.hwnd, swShowNoActivate)
	placeSoulPopup()
}

// editSample is the opacity preview's sample, repeated to as many pets as
// it lists at most, so its height shows.
func (p *shopPanel) editSample() *ShopView {
	var sample *ShopView
	if current != nil {
		sample = current.previewSample()
	}
	if sample == nil || len(sample.Pets) == 0 {
		return &ShopView{Pets: []ShopPet{}, Empty: "Sample"}
	}
	return &ShopView{Pets: cycled(sample.Pets, shopPlacement.RowsShown(ShopMaxRows))}
}

// cycled is list repeated (or cut) to n items.
func cycled[T any](list []T, n int) []T {
	out := make([]T, n)
	for k := range out {
		out[k] = list[k%len(list)]
	}
	return out
}

// editHint heads the panel while it's moved and resized.
const editHint = "Drag to move, edges to resize"

// rowStep is how much taller each more pet makes it.
func (p *shopPanel) rowStep() int32 {
	return p.px(panelLine) + p.px(4) + p.px(panelTag) + p.px(panelPetGap) + p.px(4)
}

// layout lays out what it shows at its placement's zoom and rows (the pets
// past them are left out, counted in the heading), setting its size.
func (p *shopPanel) layout() {
	view := p.shown
	pets := view.Pets
	_, _, dpi := panelBase(p.dpi)
	p.dpi = dpi
	if scale := dpi * shopPlacement.Zoom; scale != p.scale {
		p.scale = scale
		p.makeFonts()
	}
	heading := "Pets here"
	if rows := shopPlacement.RowsShown(ShopMaxRows); len(pets) > rows {
		heading += " · " + strconv.Itoa(len(pets)-rows) + " more"
		pets = pets[:rows]
	}
	if editing == editShop {
		heading = editHint
	}

	p.rows = p.rows[:0]
	top := p.px(panelPad)
	width := p.measure(p.nameFont, heading)
	p.rows = append(p.rows, panelRow{text: heading, top: top, muted: true})
	top += p.px(panelLine) + p.px(panelPetGap)
	if len(pets) == 0 {
		// As wide as a usual list, so it reads as the same panel.
		p.rows = append(p.rows, panelRow{text: noPetWorthBuying, top: top})
		top += p.px(panelLine)
		p.rows = append(p.rows, panelRow{text: view.Empty, top: top, muted: true})
		top += p.px(panelLine)
		width = max(width, p.px(panelUsualWidth), p.measure(p.nameFont, noPetWorthBuying), p.measure(p.nameFont, view.Empty))
	}
	for k, pet := range pets {
		level, levelColor, progress := levelText(pet.Level, pet.Souls)
		tags := pet.Tags
		p.rows = append(p.rows, panelRow{pet: true, icon: pet.Icon, text: pet.Name, level: level, levelColor: levelColor, progress: progress, tags: tags, top: top, muted: pet.Level == 3 && !pet.Bought, bought: pet.Bought})
		column := p.px(panelIcon) + p.px(panelIconGap)
		// Room for the widest level and souls, and for "✓ Bought", on every
		// row: a purchase or soul gain never changes the panel's width.
		width = max(width, column+p.measure(p.nameFont, pet.Name)+p.px(16)+p.widestLevel())
		var tagsWidth int32
		for i, tag := range tags {
			if i > 0 {
				tagsWidth += p.px(panelTagGap)
			}
			tagsWidth += p.tagWidth(tag)
		}
		tagsWidth += p.px(16) + p.measure(p.tagFont, boughtLabel)
		width = max(width, column+tagsWidth)
		top += p.px(panelLine) + p.px(4) + p.px(panelTag)
		if k < len(pets)-1 {
			top += p.px(panelPetGap) + p.px(4)
		}
	}
	p.w = width + 2*p.px(panelPad)
	p.h = top + p.px(panelPad)
}

// put places the laid out panel at its placement's spot (its usual one:
// the game window's bottom right corner) and draws it.
func (p *shopPanel) put() {
	if shopPlacement.Moved() {
		area, _ := overlayArea(p.dpi)
		r := placedRect(shopPlacement, p.w, p.h, area)
		p.x, p.y = r.Left, r.Top
	} else {
		right, bottom, _ := panelBase(p.dpi)
		p.x, p.y = right-p.w, bottom-p.h
	}
	setWindowPos.Call(p.hwnd, hwndTopmost, uintptr(p.x), uintptr(p.y), uintptr(p.w), uintptr(p.h), swpNoActivate)
	renderOverlay(p.hwnd, p.x, p.y, p.w, p.h, p.px(12), editedBackground(editShop, overlayBackground), 255, p.boughtRects(), p.draw)
}

// visibleTop is the panel's top edge while it's shown.
func (p *shopPanel) visibleTop() (int32, bool) {
	if visible, _, _ := isWindowVisible.Call(p.hwnd); visible == 0 {
		return 0, false
	}
	return p.y, true
}

// panelBase is where the shop panel's column sits, in screen pixels: its
// right edge and its bottom, inset from the game window's bottom right corner
// (the monitor's work area without the game), and that monitor's scale
// (fallback when unknown). The soul popup stacks on the same column.
func panelBase(fallback float64) (right, bottom int32, scale float64) {
	area, work, scale := gameArea(fallback)
	px := func(v int) int32 { return int32(float64(v)*scale + 0.5) }
	// The corner widget's spot (widget.put) on that monitor: the column stays
	// above it, so the two never overlap.
	widgetTop := work.Bottom - px(16) - px(36) - px(8)
	return area.Right - px(panelInset), min(area.Bottom-px(panelInset)-px(panelLift), widgetTop), scale
}

// overlayArea is what a moved overlay's spot is a fraction of: the game
// window's client area on screen (the monitor's work area without the
// game), and that monitor's scale (fallback when unknown).
func overlayArea(fallback float64) (rect, float64) {
	area, _, scale := gameArea(fallback)
	return area, scale
}

// gameArea is overlayArea plus the monitor's work area.
func gameArea(fallback float64) (area, work rect, scale float64) {
	game := gameWindow()
	var monitor uintptr
	if game != 0 {
		monitor, _, _ = monitorFromWindow.Call(game, monitorDefaultToNearest)
	} else {
		monitor = widgetMonitor()
	}
	work, scale = workArea(monitor)
	if scale <= 0 {
		scale = fallback
	}
	area = work
	if game != 0 {
		var client rect
		getClientRect.Call(game, uintptr(unsafe.Pointer(&client)))
		corners := [2]struct{ X, Y int32 }{{client.Left, client.Top}, {client.Right, client.Bottom}}
		clientToScreen.Call(game, uintptr(unsafe.Pointer(&corners[0])))
		clientToScreen.Call(game, uintptr(unsafe.Pointer(&corners[1])))
		area = rect{Left: corners[0].X, Top: corners[0].Y, Right: corners[1].X, Bottom: corners[1].Y}
	}
	return area, work, scale
}

func (p *shopPanel) draw(dc uintptr, client rect) {
	left := p.px(panelPad)
	right := client.Right - p.px(panelPad)
	oldFont, _, _ := selectObject.Call(dc, p.nameFont)
	pen, _, _ := getStockObject.Call(nullPen)
	oldPen, _, _ := selectObject.Call(dc, pen)
	for _, row := range p.rows {
		color := uintptr(colorText)
		if row.muted {
			color = colorMuted
		}
		textLeft := left
		if !row.pet {
			// The heading: cut short rather than past the edge.
			selectObject.Call(dc, p.nameFont)
			setTextColor.Call(dc, color)
			line := rect{Left: left, Top: row.top, Right: right, Bottom: row.top + p.px(panelLine)}
			drawText.Call(dc, uintptr(unsafe.Pointer(wide(row.text))), ^uintptr(0), uintptr(unsafe.Pointer(&line)), dtLeft|dtVCenter|dtSingleLine|dtNoPrefix|dtEndEllipsis)
			continue
		}
		if row.pet {
			size := p.px(panelIcon)
			// Centered on the name and tags.
			block := p.px(panelLine) + p.px(4) + p.px(panelTag)
			iconTop := row.top + (block-size)/2
			if row.icon != nil {
				drawPixels(dc, left, iconTop, size, p.iconPixels(row.icon))
			} else {
				brush, _, _ := createSolidBrush.Call(colorIconBg)
				oldBrush, _, _ := selectObject.Call(dc, brush)
				roundRect.Call(dc, uintptr(left), uintptr(iconTop), uintptr(left+size+1), uintptr(iconTop+size+1), uintptr(2*p.px(panelIconR)), uintptr(2*p.px(panelIconR)))
				selectObject.Call(dc, oldBrush)
				deleteObject.Call(brush)
			}
			textLeft = left + size + p.px(panelIconGap)
		}
		selectObject.Call(dc, p.nameFont)
		setTextColor.Call(dc, color)
		line := rect{Left: textLeft, Top: row.top, Right: right, Bottom: row.top + p.px(panelLine)}
		drawText.Call(dc, uintptr(unsafe.Pointer(wide(row.text))), ^uintptr(0), uintptr(unsafe.Pointer(&line)), dtLeft|dtVCenter|dtSingleLine|dtNoPrefix)
		if row.progress != "" {
			drawText.Call(dc, uintptr(unsafe.Pointer(wide(row.progress))), ^uintptr(0), uintptr(unsafe.Pointer(&line)), dtRight|dtVCenter|dtSingleLine|dtNoPrefix)
		}
		if row.level != "" {
			badge := line
			if row.progress != "" {
				badge.Right -= p.measure(p.nameFont, row.progress) + p.px(panelBadgeGap)
			}
			selectObject.Call(dc, p.tagFont)
			setTextColor.Call(dc, row.levelColor)
			drawText.Call(dc, uintptr(unsafe.Pointer(wide(row.level))), ^uintptr(0), uintptr(unsafe.Pointer(&badge)), dtRight|dtVCenter|dtSingleLine|dtNoPrefix)
		}

		x := textLeft
		tagTop := row.top + p.px(panelLine) + p.px(4)
		selectObject.Call(dc, p.tagFont)
		setTextColor.Call(dc, colorTagInk)
		for _, tag := range row.tags {
			w := p.tagWidth(tag)
			brush, _, _ := createSolidBrush.Call(tagColors[tag])
			oldBrush, _, _ := selectObject.Call(dc, brush)
			roundRect.Call(dc, uintptr(x), uintptr(tagTop), uintptr(x+w+1), uintptr(tagTop+p.px(panelTag)+1), uintptr(p.px(10)), uintptr(p.px(10)))
			selectObject.Call(dc, oldBrush)
			deleteObject.Call(brush)
			box := rect{Left: x, Top: tagTop, Right: x + w, Bottom: tagTop + p.px(panelTag)}
			drawText.Call(dc, uintptr(unsafe.Pointer(wide(tagNames[tag]))), ^uintptr(0), uintptr(unsafe.Pointer(&box)), dtCenter|dtVCenter|dtSingleLine|dtNoPrefix)
			x += w + p.px(panelTagGap)
		}
		if row.bought {
			box := rect{Left: x, Top: tagTop, Right: right, Bottom: tagTop + p.px(panelTag)}
			setTextColor.Call(dc, colorConnected)
			drawText.Call(dc, uintptr(unsafe.Pointer(wide(boughtLabel))), ^uintptr(0), uintptr(unsafe.Pointer(&box)), dtRight|dtVCenter|dtSingleLine|dtNoPrefix)
		}
	}
	selectObject.Call(dc, oldPen)
	selectObject.Call(dc, oldFont)
	if editing == editShop {
		drawEditFrame(dc, client, p.px(12), p.dpi)
	}
}

func shopPanelProc(hwnd, message, wParam, lParam uintptr) uintptr {
	if p := currentShopPanel; p != nil && hwnd == p.hwnd {
		if r, ok := editMouse(shopEditable{p}, message); ok {
			return r
		}
	}
	r, _, _ := defWindowProc.Call(hwnd, message, wParam, lParam)
	return r
}
