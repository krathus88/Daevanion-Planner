package desktop

import "unsafe"

var (
	createPopupMenu    = user32.NewProc("CreatePopupMenu")
	appendMenu         = user32.NewProc("AppendMenuW")
	setMenuDefaultItem = user32.NewProc("SetMenuDefaultItem")
	trackPopupMenu     = user32.NewProc("TrackPopupMenu")
	destroyMenu        = user32.NewProc("DestroyMenu")
)

const (
	mfString    = 0x0000
	mfSeparator = 0x0800

	tpmRightButton = 0x0002
	tpmNoNotify    = 0x0080
	tpmReturnCmd   = 0x0100

	trayMenuOpen = 1
	trayMenuExit = 2
)

// showTrayMenu is the icon's right-click menu: Open (the default, what a
// left click does) and Exit. It runs on the tray's thread and returns once
// the menu closes.
func (t *Tray) showTrayMenu() {
	menu, _, _ := createPopupMenu.Call()
	if menu == 0 {
		return
	}
	defer destroyMenu.Call(menu)
	appendMenu.Call(menu, mfString, trayMenuOpen, uintptr(unsafe.Pointer(wide("Open"))))
	appendMenu.Call(menu, mfSeparator, 0, 0)
	appendMenu.Call(menu, mfString, trayMenuExit, uintptr(unsafe.Pointer(wide("Exit"))))
	setMenuDefaultItem.Call(menu, trayMenuOpen, 0)

	var at point
	getCursorPos.Call(uintptr(unsafe.Pointer(&at)))
	// Without it the menu stays open when clicking elsewhere (the
	// documented TrackPopupMenu tray quirk), and WM_NULL after it lets a
	// second right click open it again.
	setForegroundWindow.Call(t.hwnd)
	picked, _, _ := trackPopupMenu.Call(menu, tpmRightButton|tpmNoNotify|tpmReturnCmd, uintptr(at.X), uintptr(at.Y), 0, t.hwnd, 0)
	postMessage.Call(t.hwnd, wmNull, 0, 0)

	switch picked {
	case trayMenuOpen:
		t.openSettings()
	case trayMenuExit:
		t.on(Choice{Command: CommandExit})
	}
}

// openSettings shows the settings window, as a left click on the icon does.
func (t *Tray) openSettings() {
	if currentSettings != nil {
		currentSettings.show(t.state())
	}
}
