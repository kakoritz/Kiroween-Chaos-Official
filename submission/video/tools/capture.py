#!/usr/bin/env python3
"""Screen capture with Playwright (headless Chromium, recordVideo) of the hosted build, which replays recorded runs of the real engine.
Usage: capture.py REPO_ROOT OUT_DIR [scene ...]   (scenes: s01 s02 s03 s04 s06 s08 s09)
Serves dist/hosted on port 17280 (needs `npm run build:hosted`) and stops only that process.
Writes OUT/clips/<scene>.webm and OUT/clips/capture.json ('start' = seconds into the clip where compose should begin)."""
import json, os, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

repo = Path(sys.argv[1]).resolve(); out = Path(sys.argv[2]); want = sys.argv[3:]
clips = out / "clips"; clips.mkdir(parents=True, exist_ok=True)
BASE = "http://127.0.0.1:17280/"
meta_path = clips / "capture.json"
meta = json.loads(meta_path.read_text()) if meta_path.exists() else {}
CHROME = os.environ.get("CHROME")
W, H = 1600, 900

hosted = subprocess.Popen(["node", "tools/serve-hosted.mjs", "17280"], cwd=repo, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(2)

def js(pg, code): return pg.evaluate(code)
def click_text(pg, sel, t): pg.evaluate(f"[...document.querySelectorAll({json.dumps(sel)})].find(b=>b.textContent.includes({json.dumps(t)}))?.click()")
def start_tournament(pg):
    pg.evaluate("document.querySelector('.tile[data-mode=tournament]').click()"); pg.wait_for_timeout(300)
    pg.evaluate("document.getElementById('splash-start').click()")
def until_round_end(pg):
    for _ in range(150):
        pg.wait_for_timeout(1000)
        if pg.evaluate("window.__haunt.getTournament().then(t=>t.phase)") in ("awaiting_next", "review"): break
    pg.wait_for_timeout(2500)

def s01(pg, t0):  # title screen, then Start (Showcase)
    pg.wait_for_timeout(9000); pg.evaluate("document.getElementById('splash-start').click()"); pg.wait_for_timeout(16000); return 1.0
def s02(pg, t0): pg.wait_for_timeout(26000); return 1.5
def s03(pg, t0): start_tournament(pg); pg.wait_for_timeout(26000); return 1.0   # the Reaper strike lands near 15 s; the round ends near 20 s
def s04(pg, t0):
    pg.wait_for_timeout(3000)
    pg.evaluate("(()=>{const r=document.querySelector('#dial input[type=range]');r.value=r.max;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}))})()")
    pg.wait_for_timeout(16000); return 1.0
def s06(pg, t0): start_tournament(pg); until_round_end(pg); pg.wait_for_timeout(9000); return (time.time() - t0) - 14.0
def s08(pg, t0):
    start_tournament(pg); until_round_end(pg)
    pg.evaluate("document.getElementById('menu-btn').click()"); pg.wait_for_timeout(500); click_text(pg, ".menu-item", "Patterns"); pg.wait_for_timeout(1500)
    begin = time.time() - t0
    click_text(pg, "button", "Write fix spec"); pg.wait_for_timeout(2500); click_text(pg, "button", "Improve"); pg.wait_for_timeout(80000)
    return begin + 55.0
def s09(pg, t0):
    pg.wait_for_timeout(5000); pg.evaluate("document.getElementById('menu-btn').click()"); pg.wait_for_timeout(5000)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(1500); click_text(pg, ".logdock button, #logdock button", "Ledger"); pg.wait_for_timeout(5000)
    click_text(pg, ".logdock button, #logdock button", "Ranks"); pg.wait_for_timeout(4000); return 3.0

SCENES = {"s01": ("", s01), "s02": ("?splash=0", s02), "s03": ("", s03), "s04": ("?splash=0", s04), "s06": ("", s06), "s08": ("", s08), "s09": ("?splash=0", s09)}
try:
    with sync_playwright() as p:
        b = p.chromium.launch(**({"executable_path": CHROME, "args": ["--no-sandbox"]} if CHROME else {}))
        for name, (q, fn) in SCENES.items():
            if want and name not in want: continue
            ctx = b.new_context(viewport={"width": W, "height": H}, record_video_dir=str(out / "raw"), record_video_size={"width": W, "height": H})
            pg = ctx.new_page(); t0 = time.time(); pg.goto(BASE + q); pg.wait_for_timeout(1500)
            start_at = fn(pg, t0); video = pg.video; ctx.close()
            dst = clips / f"{name}.webm"; Path(video.path()).replace(dst)
            meta[name] = {"start": round(max(start_at, 0.5), 2), "length": round(time.time() - t0, 2), "w": W, "h": H}
            meta_path.write_text(json.dumps(meta, indent=1)); print(name, meta[name], flush=True)
        b.close()
finally:
    hosted.terminate()
