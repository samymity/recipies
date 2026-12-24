"""Installs the app on a running emulator and walks through what only works on a real Android system."""

import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET
from pathlib import Path

APP = "app.recipies.planner"
SHOTS = Path("screenshots")


def adb(*args: str) -> str:
    return subprocess.run(["adb", *args], check=True, capture_output=True, text=True, errors="replace").stdout


def screenshot(name: str) -> None:
    SHOTS.mkdir(exist_ok=True)
    (SHOTS / f"{name}.png").write_bytes(subprocess.run(["adb", "exec-out", "screencap", "-p"], check=True, capture_output=True).stdout)


def find(text: str, timeout: int = 60) -> tuple[int, int]:
    """Waits for something whose label is `text`, or starts with it, and returns its centre."""
    end = time.time() + timeout
    while time.time() < end:
        try:
            adb("shell", "uiautomator", "dump", "/sdcard/ui.xml")
            tree = ET.fromstring(adb("shell", "cat", "/sdcard/ui.xml"))
        except (subprocess.CalledProcessError, ET.ParseError):
            time.sleep(1)
            continue
        labelled = [(node.get("text") or node.get("content-desc") or "", node) for node in tree.iter("node")]
        # A button with several lines has one label for all of them, so an exact match is only preferred.
        for label, node in sorted(labelled, key=lambda pair: pair[0].strip() != text):
            if label.strip().startswith(text):
                x1, y1, x2, y2 = map(int, re.findall(r"-?\d+", node.get("bounds", "")))
                if x2 > x1 and y2 > y1:
                    return (x1 + x2) // 2, (y1 + y2) // 2
        time.sleep(1)
    screenshot("failure")
    sys.exit(f'"{text}" did not appear')


def tap(text: str) -> None:
    x, y = find(text)
    adb("shell", "input", "tap", str(x), str(y))


def wait_for_screen(pattern: str, what: str) -> None:
    for _ in range(20):
        if re.search(pattern, adb("shell", "dumpsys", "activity", "activities"), re.I):
            return
        time.sleep(1)
    screenshot("failure")
    sys.exit(f"{what} did not open")


def back() -> None:
    adb("shell", "input", "keyevent", "BACK")
    time.sleep(1)


def start() -> None:
    adb("shell", "am", "start", "-W", "-n", f"{APP}/.MainActivity")


adb("install", "-r", sys.argv[1])
start()
find("Choose what to cook", timeout=120)
screenshot("1-today")

tap("Recipes")
tap("Start with 3 sample recipes")
find("Dal tadka")
screenshot("2-recipes")

adb("shell", "am", "force-stop", APP)
start()
tap("Recipes")
tap("Dal tadka")
find("Toor dal")
screenshot("3-recipe-after-restart")

back()
find("Add recipe")
back()
find("Choose what to cook")
print("Recipes survive a restart and the back button works")

tap("Settings")
tap("Save a backup")
wait_for_screen(r"ResumedActivity.*(chooser|resolver)", "The share screen")
screenshot("4-share-backup")
back()

tap("Recipes")
tap("Add recipe")
tap("Take photo")
wait_for_screen(r"ResumedActivity.*camera", "The camera")
print("Sharing a backup and taking a photo work")
