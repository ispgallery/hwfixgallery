#!/usr/bin/env python3
"""Write the clearly marked starter catalogue, search index, and SVG diagrams.

This is seed data so the UI, search, lightbox, and validator work out of the
box. Replace it with verified bench notes before treating any card as fact.
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
BRANDS = os.path.join(DATA, "brands")
PHOTOS = os.path.join(ROOT, "photos")


def dump(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as fh:
        json.dump(obj, fh, indent=2, ensure_ascii=False)
        fh.write("\n")


def svg_board(path, title, subtitle, marks):
    chips = []
    for i, (label, x, y, w, h) in enumerate(marks):
        chips.append(
            f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="6" fill="#16351c" stroke="#4fe34e" stroke-width="2"/>'
            f'<text x="{x + w/2}" y="{y + h/2 + 5}" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="16" fill="#eef2ee">{label}</text>'
        )
    traces = (
        '<path d="M120 180 H680" stroke="#2f6b38" stroke-width="3"/>'
        '<path d="M180 180 V420" stroke="#2f6b38" stroke-width="3"/>'
        '<path d="M420 180 V460" stroke="#2f6b38" stroke-width="3"/>'
        '<path d="M560 180 V400" stroke="#2f6b38" stroke-width="3"/>'
    )
    body = f'''<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
  <rect width="800" height="600" fill="#090a09"/>
  <rect x="48" y="48" width="704" height="504" rx="18" fill="#102016" stroke="#2f342f" stroke-width="3"/>
  {traces}
  {''.join(chips)}
  <text x="400" y="92" text-anchor="middle" font-family="system-ui, sans-serif" font-size="26" font-weight="700" fill="#eef2ee">{title}</text>
  <text x="400" y="122" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" fill="#a9b1a9">{subtitle}</text>
  <text x="400" y="530" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" fill="#8b938b">Starter diagram — replace with a bench photo</text>
</svg>
'''
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(body)


ISSUES = {
    "issues": [
        {"id": "no-backlight", "name": "No Backlight", "aliases": ["backlight", "no light", "dark screen lit"], "summary": "Image is present under a torch, but the panel stays dark."},
        {"id": "no-display", "name": "No Display / LCD", "aliases": ["no lcd", "blank display", "black screen"], "summary": "No image on the panel, with or without backlight."},
        {"id": "not-charging", "name": "Not Charging / Fake Charging", "aliases": ["fake charging", "no charge", "charging ic"], "summary": "No charge current, or a charging icon with a falling battery."},
        {"id": "dead-short", "name": "Dead / Short", "aliases": ["dead phone", "short", "no power"], "summary": "No boot, high current on the PSU, or a shorted rail."},
        {"id": "touch", "name": "Touch", "aliases": ["touchscreen", "digitizer", "ghost touch"], "summary": "Touch is dead, intermittent, or ghosting."},
        {"id": "audio-mic", "name": "Audio / Mic", "aliases": ["no sound", "mic", "earpiece"], "summary": "Earpiece, speaker, or microphone faults."},
        {"id": "network", "name": "Network / Baseband", "aliases": ["no service", "baseband", "imei"], "summary": "No signal, searching, or baseband unknown."},
        {"id": "camera", "name": "Camera", "aliases": ["camera fail", "rear camera"], "summary": "Camera will not open, or the image is black."},
        {"id": "wifi-bt", "name": "Wi-Fi / BT", "aliases": ["wifi", "bluetooth", "wlan"], "summary": "Wi-Fi or Bluetooth will not enable or stay connected."},
    ]
}

COMPAT = {
    "types": [
        {"id": "lcd", "name": "LCD / LED panels"},
        {"id": "battery", "name": "Batteries"},
        {"id": "charging", "name": "Charging boards / flexes"},
        {"id": "ic", "name": "ICs"},
    ],
    "groups": [
        {
            "id": "lcd-a12-a13",
            "type": "lcd",
            "name": "Galaxy A12 / A13 6.5\" TFT",
            "part": "6.5 inch TFT LCD + touch assembly",
            "fit": "drop-in",
            "notes": "A12 SM-A125F and A13 SM-A135F panels drop in for each other on the starter notes. Confirm the connector key and frame clips before bonding.",
            "models": [
                {"b": "samsung", "m": "galaxy-a12", "n": "Galaxy A12", "codes": ["SM-A125F", "SM-A125M"]},
                {"b": "samsung", "m": "galaxy-a13", "n": "Galaxy A13", "codes": ["SM-A135F"], "fit": "drop-in"},
            ],
        },
        {
            "id": "lcd-note11",
            "type": "lcd",
            "name": "Redmi Note 11 / Note 11S AMOLED",
            "part": "6.43 inch AMOLED",
            "fit": "adaptation",
            "notes": "Note 11 and Note 11S panels look alike. Fingerprint flex and brightness IC differ — treat as adaptation, not a blind drop-in.",
            "models": [
                {"b": "redmi", "m": "redmi-note-11", "n": "Redmi Note 11", "codes": ["2201117TY"]},
                {"b": "redmi", "m": "redmi-note-11s", "n": "Redmi Note 11S", "codes": ["2201117SG"], "fit": "adaptation"},
            ],
        },
        {
            "id": "bat-a12-a13",
            "type": "battery",
            "name": "Galaxy A12 / A13 battery",
            "part": "HQ-50S / 5000 mAh class pack",
            "fit": "drop-in",
            "notes": "Same connector and outline on the starter A12/A13 notes. Check the BMS label before swapping.",
            "models": [
                {"b": "samsung", "m": "galaxy-a12", "n": "Galaxy A12", "codes": ["SM-A125F"]},
                {"b": "samsung", "m": "galaxy-a13", "n": "Galaxy A13", "codes": ["SM-A135F"]},
            ],
        },
        {
            "id": "chg-a12",
            "type": "charging",
            "name": "Galaxy A12 charging sub-board",
            "part": "USB-C sub-board with mic",
            "fit": "drop-in",
            "notes": "A12 sub-board is not a drop-in for A32. A13 needs the later flex revision.",
            "models": [
                {"b": "samsung", "m": "galaxy-a12", "n": "Galaxy A12", "codes": ["SM-A125F"]},
                {"b": "samsung", "m": "galaxy-a13", "n": "Galaxy A13", "codes": ["SM-A135F"], "fit": "adaptation"},
            ],
        },
        {
            "id": "ic-backlight-a12",
            "type": "ic",
            "name": "A12 / A13 backlight driver",
            "part": "Backlight boost driver",
            "fit": "drop-in",
            "notes": "Same driver family on the starter A12 and A13 boards. Confirm the marking under the shield.",
            "models": [
                {"b": "samsung", "m": "galaxy-a12", "n": "Galaxy A12", "codes": ["SM-A125F"]},
                {"b": "samsung", "m": "galaxy-a13", "n": "Galaxy A13", "codes": ["SM-A135F"]},
            ],
        },
        {
            "id": "lcd-iphone13",
            "type": "lcd",
            "name": "iPhone 13 / 13 mini OLED",
            "part": "OLED assembly",
            "fit": "adaptation",
            "notes": "iPhone 13 and 13 mini panels are not interchangeable. True Tone / EEPROM pairing still applies after a swap.",
            "models": [
                {"b": "apple", "m": "iphone-13", "n": "iPhone 13", "codes": ["A2633"]},
                {"b": "apple", "m": "iphone-13-mini", "n": "iPhone 13 mini", "codes": ["A2628"], "fit": "not compatible"},
            ],
        },
    ],
}

COMPONENTS = {
    "kinds": [
        {"id": "capacitor", "name": "Capacitors"},
        {"id": "diode", "name": "Diodes"},
        {"id": "coil", "name": "Coils"},
        {"id": "resistor", "name": "Resistors"},
        {"id": "filter", "name": "Filters"},
        {"id": "ic", "name": "ICs"},
    ],
    "components": [
        {
            "id": "l3201-a12",
            "kind": "coil",
            "name": "L3201 backlight boost coil",
            "value": "4.7 µH",
            "package": "2016",
            "rail": "VLED / backlight boost",
            "diode": "0.45–0.52 V to GND on the switch node",
            "symptoms": ["no-backlight"],
            "models": [{"b": "samsung", "m": "galaxy-a12", "n": "Galaxy A12"}],
            "donors": [{"b": "samsung", "m": "galaxy-a13", "n": "Galaxy A13", "note": "Same 4.7 µH footprint on the starter notes"}],
            "notes": "Open coil is a common no-backlight cause when the panel lights under a torch.",
        },
        {
            "id": "d3201-a12",
            "kind": "diode",
            "name": "D3201 backlight catch diode",
            "value": "Schottky",
            "package": "SOD-123",
            "rail": "VLED",
            "diode": "0.28–0.35 V forward, OL reverse",
            "symptoms": ["no-backlight"],
            "models": [{"b": "samsung", "m": "galaxy-a12", "n": "Galaxy A12"}],
            "donors": [{"b": "samsung", "m": "galaxy-a13", "n": "Galaxy A13", "note": "Match the marking, not just the package"}],
            "notes": "A shorted catch diode pulls the boost rail down.",
        },
        {
            "id": "c-vbat-a12",
            "kind": "capacitor",
            "name": "VBAT input capacitor",
            "value": "10 µF 10 V",
            "package": "0603",
            "rail": "VBAT",
            "diode": "0.400–0.500 V to GND on a healthy board",
            "symptoms": ["dead-short", "not-charging"],
            "models": [{"b": "samsung", "m": "galaxy-a12", "n": "Galaxy A12"}],
            "donors": [{"b": "samsung", "m": "galaxy-a13", "n": "Galaxy A13", "note": "Same value, confirm voltage rating"}],
            "notes": "A shorted VBAT cap shows high current as soon as the battery is connected.",
        },
        {
            "id": "r-chg-id-a12",
            "kind": "resistor",
            "name": "Charge-path ID resistor",
            "value": "10 kΩ",
            "package": "0201",
            "rail": "USB ID / CC",
            "diode": "Not a diode-mode point — measure resistance",
            "symptoms": ["not-charging"],
            "models": [{"b": "samsung", "m": "galaxy-a12", "n": "Galaxy A12"}],
            "donors": [],
            "notes": "Missing ID resistor can look like fake charging.",
        },
        {
            "id": "fl-usb-a12",
            "kind": "filter",
            "name": "USB data EMI filter",
            "value": "Common-mode filter",
            "package": "0504",
            "rail": "USB D+ / D−",
            "diode": "0.500–0.650 V on D+ and D−",
            "symptoms": ["not-charging", "audio-mic"],
            "models": [{"b": "samsung", "m": "galaxy-a12", "n": "Galaxy A12"}],
            "donors": [{"b": "samsung", "m": "galaxy-a13", "n": "Galaxy A13", "note": "Only if the pinout matches"}],
            "notes": "A cracked filter can kill charging data handshake.",
        },
        {
            "id": "u-chg-note11",
            "kind": "ic",
            "name": "Note 11 charging IC",
            "value": "BQ-class charger",
            "package": "QFN",
            "rail": "VBUS / VBAT",
            "diode": "VBUS 0.4–0.5 V, SW pin ~0.3 V",
            "symptoms": ["not-charging"],
            "models": [{"b": "redmi", "m": "redmi-note-11", "n": "Redmi Note 11"}],
            "donors": [{"b": "redmi", "m": "redmi-note-11s", "n": "Redmi Note 11S", "note": "Confirm the charger marking before a swap"}],
            "notes": "Fake charging with a warm IC often means the charger is not switching.",
        },
        {
            "id": "u-bl-iphone13",
            "kind": "ic",
            "name": "iPhone 13 display power IC",
            "value": "Display PMU",
            "package": "BGA",
            "rail": "PP_DISPLAY",
            "diode": "Follow the boardview; do not guess BGA diode values",
            "symptoms": ["no-display"],
            "models": [{"b": "apple", "m": "iphone-13", "n": "iPhone 13"}],
            "donors": [],
            "notes": "Starter note only. Confirm rails on a known-good board.",
        },
        {
            "id": "c-wifi-note11",
            "kind": "capacitor",
            "name": "Wi-Fi PA supply capacitor",
            "value": "1 µF",
            "package": "0201",
            "rail": "WLAN_PA",
            "diode": "0.35–0.45 V",
            "symptoms": ["wifi-bt"],
            "models": [{"b": "redmi", "m": "redmi-note-11", "n": "Redmi Note 11"}],
            "donors": [{"b": "redmi", "m": "redmi-note-11s", "n": "Redmi Note 11S", "note": "Same value on the starter notes"}],
            "notes": "A shorted PA cap can disable Wi-Fi while Bluetooth still toggles.",
        },
    ],
}

SAMSUNG = {
    "brand": {
        "id": "samsung",
        "name": "Samsung",
        "models": [
            {"id": "galaxy-a12", "name": "Galaxy A12", "codes": ["SM-A125F", "SM-A125M", "SM-A127F"], "issues": ["no-backlight", "not-charging", "dead-short", "touch"], "solutions": ["a12-no-backlight-l3201", "a12-not-charging-subboard", "a12-dead-vbat"]},
            {"id": "galaxy-a13", "name": "Galaxy A13", "codes": ["SM-A135F", "SM-A135M"], "issues": ["no-backlight", "not-charging"], "solutions": ["a13-no-backlight-donor"]},
            {"id": "galaxy-a32", "name": "Galaxy A32", "codes": ["SM-A325F"], "issues": ["no-display", "touch"], "solutions": ["a32-no-display"]},
            {"id": "galaxy-a51", "name": "Galaxy A51", "codes": ["SM-A515F"], "issues": ["audio-mic", "camera"], "solutions": ["a51-no-mic"]},
        ],
    },
    "solutions": [
        {
            "id": "a12-no-backlight-l3201",
            "title": "Galaxy A12 no backlight — replace L3201",
            "issue": "no-backlight",
            "verified": True,
            "summary": "Panel image is visible with a torch. Boost coil L3201 is open.",
            "models": [{"b": "samsung", "m": "galaxy-a12", "n": "Galaxy A12"}],
            "steps": [
                "Confirm the image is present with a torch and that the panel connector is seated.",
                "Measure L3201: a healthy coil is near 0 Ω. OL means replace it.",
                "Pull a matching 4.7 µH coil from a donor A13 if needed, then recheck VLED.",
            ],
            "traps": ["Do not raise the supply voltage to force the backlight on.", "A shorted D3201 can mimic an open coil."],
            "components": ["l3201-a12", "d3201-a12"],
            "donors": [{"b": "samsung", "m": "galaxy-a13", "n": "Galaxy A13", "note": "Same coil footprint on the starter notes"}],
            "photos": [
                {"src": "photos/a12-l3201.svg", "caption": "L3201 location", "source": "Starter diagram"},
                {"src": "photos/a12-backlight-rail.svg", "caption": "Backlight boost rail", "source": "Starter diagram"},
            ],
            "source": {"kind": "bench", "label": "Starter bench note", "url": "", "date": "2026-11-02"},
        },
        {
            "id": "a12-not-charging-subboard",
            "title": "Galaxy A12 not charging — USB-C sub-board",
            "issue": "not-charging",
            "verified": False,
            "summary": "No charge current. Sub-board flex is torn at the hinge.",
            "models": [{"b": "samsung", "m": "galaxy-a12", "n": "Galaxy A12"}],
            "steps": [
                "Inspect the USB-C port and the sub-board flex for a tear.",
                "Swap a known-good A12 sub-board. A13 needs the later flex revision.",
                "Confirm 5 V on VBUS and a rising battery voltage.",
            ],
            "traps": ["A dirty port can look like a dead charger IC."],
            "components": ["fl-usb-a12", "r-chg-id-a12"],
            "donors": [{"b": "samsung", "m": "galaxy-a12", "n": "Galaxy A12", "note": "Use another A12 sub-board, not A32"}],
            "photos": [{"src": "photos/a12-subboard.svg", "caption": "Charging sub-board", "source": "Starter diagram"}],
            "source": {"kind": "reel", "label": "TikTok reel (starter example)", "url": "https://www.tiktok.com/@example/video/0000000000000000000", "date": "2026-10-18"},
        },
        {
            "id": "a12-dead-vbat",
            "title": "Galaxy A12 dead — shorted VBAT capacitor",
            "issue": "dead-short",
            "verified": True,
            "summary": "PSU shows high current as soon as VBAT is applied.",
            "models": [{"b": "samsung", "m": "galaxy-a12", "n": "Galaxy A12"}],
            "steps": [
                "Limit the PSU to 1 A and watch the current.",
                "Freeze-spray or meter the VBAT capacitors.",
                "Replace the shorted 10 µF cap and recheck the rail.",
            ],
            "traps": ["Do not inject voltage into a hard short without a current limit."],
            "components": ["c-vbat-a12"],
            "donors": [],
            "photos": [{"src": "photos/a12-vbat.svg", "caption": "VBAT capacitor bank", "source": "Starter diagram"}],
            "source": {"kind": "bench", "label": "Starter bench note", "url": "", "date": "2026-09-21"},
        },
        {
            "id": "a13-no-backlight-donor",
            "title": "Galaxy A13 no backlight — donor L3201 from A12",
            "issue": "no-backlight",
            "verified": False,
            "summary": "Same open-coil pattern as A12 on the starter notes.",
            "models": [{"b": "samsung", "m": "galaxy-a13", "n": "Galaxy A13"}],
            "steps": ["Torch-test the panel.", "Swap L3201 from a donor A12.", "Confirm backlight at mid brightness."],
            "traps": ["A13 frames crack easily around the earpiece."],
            "components": ["l3201-a12"],
            "donors": [{"b": "samsung", "m": "galaxy-a12", "n": "Galaxy A12", "note": "Coil only; do not swap the whole A12 board"}],
            "photos": [{"src": "photos/a13-l3201.svg", "caption": "A13 backlight coil", "source": "Starter diagram"}],
            "source": {"kind": "reel", "label": "TikTok reel (starter example)", "url": "https://www.tiktok.com/@example/video/0000000000000000001", "date": "2026-10-30"},
        },
        {
            "id": "a32-no-display",
            "title": "Galaxy A32 no display — reseat the LCD FPC",
            "issue": "no-display",
            "verified": True,
            "summary": "Blank panel after a drop. FPC latch was open.",
            "models": [{"b": "samsung", "m": "galaxy-a32", "n": "Galaxy A32"}],
            "steps": ["Disconnect the battery.", "Reseat the LCD FPC and lock the latch.", "Test before bonding the frame."],
            "traps": ["Forcing the latch cracks the connector."],
            "components": [],
            "donors": [],
            "photos": [{"src": "photos/a32-fpc.svg", "caption": "LCD FPC latch", "source": "Starter diagram"}],
            "source": {"kind": "bench", "label": "Starter bench note", "url": "", "date": "2026-08-14"},
        },
        {
            "id": "a51-no-mic",
            "title": "Galaxy A51 no mic — sub-board mic mesh",
            "issue": "audio-mic",
            "verified": False,
            "summary": "Caller cannot hear audio. Mic mesh packed with debris.",
            "models": [{"b": "samsung", "m": "galaxy-a51", "n": "Galaxy A51"}],
            "steps": ["Test with a voice memo.", "Clean or replace the sub-board mic.", "Retest in a call."],
            "traps": ["The A51 sub-board mic is easy to confuse with the USB filter."],
            "components": [],
            "donors": [],
            "photos": [{"src": "photos/a51-mic.svg", "caption": "Sub-board microphone", "source": "Starter diagram"}],
            "source": {"kind": "reel", "label": "TikTok reel (starter example)", "url": "https://www.tiktok.com/@example/video/0000000000000000002", "date": "2026-07-09"},
        },
    ],
}

REDMI = {
    "brand": {
        "id": "redmi",
        "name": "Redmi",
        "models": [
            {"id": "redmi-note-11", "name": "Redmi Note 11", "codes": ["2201117TY", "2201117TG"], "issues": ["not-charging", "wifi-bt", "network"], "solutions": ["note11-fake-charging", "note11-wifi"]},
            {"id": "redmi-note-11s", "name": "Redmi Note 11S", "codes": ["2201117SG"], "issues": ["no-display"], "solutions": ["note11s-no-display"]},
            {"id": "redmi-9", "name": "Redmi 9", "codes": ["M2004J19G"], "issues": ["touch"], "solutions": ["redmi9-touch"]},
        ],
    },
    "solutions": [
        {
            "id": "note11-fake-charging",
            "title": "Redmi Note 11 fake charging — charger IC",
            "issue": "not-charging",
            "verified": True,
            "summary": "Charging icon shows, battery percentage falls, charger IC runs warm.",
            "models": [{"b": "redmi", "m": "redmi-note-11", "n": "Redmi Note 11"}],
            "steps": ["Confirm VBUS reaches the charger.", "Check the SW pin diode reading.", "Replace the charging IC from a matching donor."],
            "traps": ["A worn USB-C port can fake the same symptom."],
            "components": ["u-chg-note11"],
            "donors": [{"b": "redmi", "m": "redmi-note-11s", "n": "Redmi Note 11S", "note": "Match the charger marking"}],
            "photos": [{"src": "photos/note11-charger.svg", "caption": "Note 11 charging IC", "source": "Starter diagram"}],
            "source": {"kind": "bench", "label": "Starter bench note", "url": "", "date": "2026-11-11"},
        },
        {
            "id": "note11-wifi",
            "title": "Redmi Note 11 Wi-Fi greyed out — PA capacitor",
            "issue": "wifi-bt",
            "verified": False,
            "summary": "Wi-Fi toggle will not stay on. Bluetooth still works.",
            "models": [{"b": "redmi", "m": "redmi-note-11", "n": "Redmi Note 11"}],
            "steps": ["Check WLAN_PA for a short.", "Replace the shorted 1 µF cap.", "Retest Wi-Fi scan."],
            "traps": ["A software toggle lock is different — confirm the rail first."],
            "components": ["c-wifi-note11"],
            "donors": [],
            "photos": [{"src": "photos/note11-wifi.svg", "caption": "Wi-Fi PA supply", "source": "Starter diagram"}],
            "source": {"kind": "reel", "label": "TikTok reel (starter example)", "url": "https://www.tiktok.com/@example/video/0000000000000000003", "date": "2026-09-02"},
        },
        {
            "id": "note11s-no-display",
            "title": "Redmi Note 11S no display — panel adaptation",
            "issue": "no-display",
            "verified": False,
            "summary": "After a panel swap from Note 11 the screen stays black.",
            "models": [{"b": "redmi", "m": "redmi-note-11s", "n": "Redmi Note 11S"}],
            "steps": ["Confirm the replacement is a Note 11S panel.", "Check the fingerprint flex.", "Do not treat Note 11 AMOLED as a drop-in."],
            "traps": ["Note 11 and Note 11S panels are adaptation-only on these notes."],
            "components": [],
            "donors": [],
            "photos": [{"src": "photos/note11s-panel.svg", "caption": "Note 11S panel connector", "source": "Starter diagram"}],
            "source": {"kind": "reel", "label": "TikTok reel (starter example)", "url": "https://www.tiktok.com/@example/video/0000000000000000004", "date": "2026-08-22"},
        },
        {
            "id": "redmi9-touch",
            "title": "Redmi 9 ghost touch — digitizer ground",
            "issue": "touch",
            "verified": True,
            "summary": "Ghost taps after a frame bend. Digitizer ground tab was lifted.",
            "models": [{"b": "redmi", "m": "redmi-9", "n": "Redmi 9"}],
            "steps": ["Disconnect the battery.", "Reseat the digitizer ground tab.", "Test before closing the frame."],
            "traps": ["A cheap aftermarket digitizer can ghost even when grounded."],
            "components": [],
            "donors": [],
            "photos": [{"src": "photos/redmi9-touch.svg", "caption": "Digitizer ground tab", "source": "Starter diagram"}],
            "source": {"kind": "bench", "label": "Starter bench note", "url": "", "date": "2026-06-19"},
        },
    ],
}

APPLE = {
    "brand": {
        "id": "apple",
        "name": "Apple",
        "models": [
            {"id": "iphone-13", "name": "iPhone 13", "codes": ["A2633", "A2482", "A2631"], "issues": ["no-display", "camera", "network"], "solutions": ["iphone13-no-display", "iphone13-camera"]},
            {"id": "iphone-13-mini", "name": "iPhone 13 mini", "codes": ["A2628", "A2481"], "issues": ["no-display"], "solutions": ["iphone13mini-panel"]},
            {"id": "iphone-12", "name": "iPhone 12", "codes": ["A2403", "A2172"], "issues": ["not-charging"], "solutions": ["iphone12-charge"]},
        ],
    },
    "solutions": [
        {
            "id": "iphone13-no-display",
            "title": "iPhone 13 no display — display power rail",
            "issue": "no-display",
            "verified": True,
            "summary": "Boot chime, no image. Display rail missing after a drop.",
            "models": [{"b": "apple", "m": "iphone-13", "n": "iPhone 13"}],
            "steps": ["Confirm the phone boots.", "Measure the display power rail against a known-good board.", "Repair the rail before swapping another OLED."],
            "traps": ["A paired OLED from another phone can stay black even when rails are good."],
            "components": ["u-bl-iphone13"],
            "donors": [],
            "photos": [
                {"src": "photos/iphone13-display.svg", "caption": "Display connector and rail", "source": "Starter diagram"},
                {"src": "photos/iphone13-pmu.svg", "caption": "Display PMU area", "source": "Starter diagram"},
            ],
            "source": {"kind": "bench", "label": "Starter bench note", "url": "", "date": "2026-10-05"},
        },
        {
            "id": "iphone13-camera",
            "title": "iPhone 13 rear camera black — connector latch",
            "issue": "camera",
            "verified": False,
            "summary": "Camera app opens to a black preview after a housing swap.",
            "models": [{"b": "apple", "m": "iphone-13", "n": "iPhone 13"}],
            "steps": ["Reseat the rear camera connectors.", "Check the latch.", "Test both wide and ultra-wide."],
            "traps": ["Do not mix 13 and 13 mini camera modules."],
            "components": [],
            "donors": [],
            "photos": [{"src": "photos/iphone13-camera.svg", "caption": "Rear camera connectors", "source": "Starter diagram"}],
            "source": {"kind": "reel", "label": "TikTok reel (starter example)", "url": "https://www.tiktok.com/@example/video/0000000000000000005", "date": "2026-09-28"},
        },
        {
            "id": "iphone13mini-panel",
            "title": "iPhone 13 mini blank after 13 panel swap",
            "issue": "no-display",
            "verified": True,
            "summary": "iPhone 13 OLED was fitted to a 13 mini. Panels are not compatible.",
            "models": [{"b": "apple", "m": "iphone-13-mini", "n": "iPhone 13 mini"}],
            "steps": ["Remove the mismatched panel.", "Fit a 13 mini OLED.", "Transfer or restore pairing as required."],
            "traps": ["13 and 13 mini OLEDs are not drop-in parts."],
            "components": [],
            "donors": [],
            "photos": [{"src": "photos/iphone13mini-panel.svg", "caption": "13 mini panel outline", "source": "Starter diagram"}],
            "source": {"kind": "bench", "label": "Starter bench note", "url": "", "date": "2026-05-12"},
        },
        {
            "id": "iphone12-charge",
            "title": "iPhone 12 not charging — Lightning port debris",
            "issue": "not-charging",
            "verified": False,
            "summary": "No charge until the Lightning port is cleaned.",
            "models": [{"b": "apple", "m": "iphone-12", "n": "iPhone 12"}],
            "steps": ["Inspect the port under magnification.", "Clean packed lint.", "Retest with a known-good cable."],
            "traps": ["A bent pin can look like a Tristar fault."],
            "components": [],
            "donors": [],
            "photos": [{"src": "photos/iphone12-port.svg", "caption": "Lightning port", "source": "Starter diagram"}],
            "source": {"kind": "reel", "label": "TikTok reel (starter example)", "url": "https://www.tiktok.com/@example/video/0000000000000000006", "date": "2026-04-03"},
        },
    ],
}

PHOTOS_SPEC = [
    ("a12-l3201.svg", "Galaxy A12", "L3201 backlight coil", [("L3201", 150, 200, 110, 48), ("D3201", 300, 200, 110, 48), ("U_BL", 460, 250, 140, 70)]),
    ("a12-backlight-rail.svg", "Galaxy A12", "Backlight boost rail", [("VLED", 160, 220, 120, 50), ("SW", 340, 220, 100, 50), ("LED", 500, 300, 120, 50)]),
    ("a12-subboard.svg", "Galaxy A12", "USB-C charging sub-board", [("USB-C", 140, 240, 120, 56), ("MIC", 320, 240, 90, 48), ("FLEX", 470, 240, 120, 48)]),
    ("a12-vbat.svg", "Galaxy A12", "VBAT capacitor bank", [("VBAT", 150, 230, 110, 50), ("C10u", 310, 230, 110, 50), ("PMIC", 480, 260, 130, 70)]),
    ("a13-l3201.svg", "Galaxy A13", "Backlight coil", [("L3201", 180, 220, 120, 50), ("DRV", 380, 250, 140, 70)]),
    ("a32-fpc.svg", "Galaxy A32", "LCD FPC latch", [("FPC", 200, 230, 160, 56), ("LATCH", 420, 230, 120, 50)]),
    ("a51-mic.svg", "Galaxy A51", "Sub-board microphone", [("MIC", 220, 240, 100, 50), ("USB", 400, 240, 120, 50)]),
    ("note11-charger.svg", "Redmi Note 11", "Charging IC", [("VBUS", 150, 220, 110, 50), ("CHG", 320, 240, 140, 70), ("VBAT", 510, 220, 110, 50)]),
    ("note11-wifi.svg", "Redmi Note 11", "Wi-Fi PA supply", [("PA", 200, 230, 120, 60), ("1uF", 380, 240, 90, 48)]),
    ("note11s-panel.svg", "Redmi Note 11S", "Panel connector", [("OLED", 180, 230, 140, 56), ("FP", 400, 230, 120, 50)]),
    ("redmi9-touch.svg", "Redmi 9", "Digitizer ground", [("GND", 200, 240, 110, 50), ("DIG", 380, 230, 140, 56)]),
    ("iphone13-display.svg", "iPhone 13", "Display connector", [("OLED", 170, 230, 140, 56), ("RAIL", 380, 230, 130, 50)]),
    ("iphone13-pmu.svg", "iPhone 13", "Display PMU", [("PMU", 300, 240, 160, 80)]),
    ("iphone13-camera.svg", "iPhone 13", "Rear cameras", [("WIDE", 180, 230, 120, 56), ("UW", 380, 230, 120, 56)]),
    ("iphone13mini-panel.svg", "iPhone 13 mini", "Panel outline", [("MINI", 260, 220, 180, 90)]),
    ("iphone12-port.svg", "iPhone 12", "Lightning port", [("PORT", 280, 240, 180, 60)]),
]


def search_index(brands):
    items = []
    for brand in brands:
        b = brand["brand"]
        for m in b["models"]:
            items.append({
                "t": "model",
                "id": b["id"] + "/" + m["id"],
                "n": m["name"],
                "bn": b["name"],
                "b": b["id"],
                "m": m["id"],
                "c": m.get("codes") or [],
                "href": "#/b/" + b["id"] + "/" + m["id"],
                "meta": b["name"],
            })
        for s in brand["solutions"]:
            items.append({
                "t": "solution",
                "id": s["id"],
                "n": s["title"],
                "b": b["id"],
                "a": [s.get("summary") or "", s["issue"]],
                "href": "#/solution/" + s["id"],
                "meta": s["issue"],
            })
    for it in ISSUES["issues"]:
        items.append({
            "t": "issue",
            "id": it["id"],
            "n": it["name"],
            "a": it.get("aliases") or [],
            "href": "#/issue/" + it["id"],
            "meta": "Issue",
        })
    for g in COMPAT["groups"]:
        items.append({
            "t": "compat",
            "id": g["id"],
            "n": g["name"],
            "pt": g["type"],
            "a": [g.get("part") or "", g.get("notes") or "", g["type"], "lcd compatibility" if g["type"] == "lcd" else g["type"]],
            "models": [m.get("n") for m in g.get("models") or []],
            "c": [c for m in g.get("models") or [] for c in (m.get("codes") or [])],
            "href": "#/compat/" + g["type"],
            "meta": g["type"],
        })
    for c in COMPONENTS["components"]:
        items.append({
            "t": "component",
            "id": c["id"],
            "n": c["name"],
            "a": [c.get("value") or "", c.get("rail") or "", c["kind"], c["id"]],
            "href": "#/components/" + c["id"],
            "meta": c["kind"],
        })
    return {"items": items}


def main():
    os.makedirs(BRANDS, exist_ok=True)
    os.makedirs(PHOTOS, exist_ok=True)
    brands = [SAMSUNG, REDMI, APPLE]
    dump(os.path.join(DATA, "issues.json"), ISSUES)
    dump(os.path.join(DATA, "compat.json"), COMPAT)
    dump(os.path.join(DATA, "components.json"), COMPONENTS)
    solutions = {}
    index_brands = []
    for brand in brands:
        bid = brand["brand"]["id"]
        dump(os.path.join(BRANDS, bid + ".json"), brand)
        index_brands.append({
            "id": bid,
            "name": brand["brand"]["name"],
            "models": len(brand["brand"]["models"]),
            "solutions": len(brand["solutions"]),
        })
        for s in brand["solutions"]:
            solutions[s["id"]] = bid
    dump(os.path.join(DATA, "index.json"), {
        "starter": True,
        "brands": index_brands,
        "solutions": solutions,
        "issues": len(ISSUES["issues"]),
        "compat": len(COMPAT["groups"]),
        "components": len(COMPONENTS["components"]),
    })
    dump(os.path.join(DATA, "search.json"), search_index(brands))
    for name, title, subtitle, marks in PHOTOS_SPEC:
        svg_board(os.path.join(PHOTOS, name), title, subtitle, marks)
    print("starter data written")


if __name__ == "__main__":
    main()
