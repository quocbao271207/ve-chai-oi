"""Dựng video demo (tiếng Anh, có phụ đề) từ slide + ảnh chụp app.

    ml/.venv/Scripts/python.exe scripts/make_video.py            # → submission/media/VeChaiOi_demo.mp4
    ml/.venv/Scripts/python.exe scripts/make_video.py --voice en-US-AvaNeural

Cần: node scripts/capture.mjs en  và  node scripts/render-deck.mjs  chạy trước.
Giọng đọc: edge-tts (neural). ffmpeg: imageio-ffmpeg (nằm trong venv).
Mỗi cảnh dài bằng lời đọc + 0,7 s, zoom chậm (Ken Burns), chuyển cảnh mờ dần.
"""
from __future__ import annotations

import argparse
import asyncio
import json
import subprocess
from pathlib import Path

import edge_tts
import imageio_ffmpeg

ROOT = Path(__file__).resolve().parents[1]
SHOTS = ROOT / "submission/media/shots/en"
SLIDES = ROOT / "submission/deck/out"
OUT = ROOT / "submission/media"
WORK = OUT / "_work"
FF = imageio_ffmpeg.get_ffmpeg_exe()

# (ảnh, lời đọc). Viết phiên âm cho TTS: "Veh Chai Oy" = Ve Chai Ơi, "Hway" = Huế.
SCENES: list[tuple[Path, str, str]] = [
    (SLIDES / "slide_01.png", "This is Veh Chai Oy, Vietnamese for hey, scrap collector. One photo keeps recyclables out of landfill, puts money in waste pickers' hands, and warns them about broken glass before they touch the bag.",
     "This is Ve Chai Ơi — “Hey, scrap collector!” One photo keeps recyclables out of landfill, puts money in waste pickers' hands, and warns them about broken glass before they touch the bag."),
    (SLIDES / "slide_02.png", "In Vietnam, recycling runs on people. Ve chai collectors, mostly middle-aged women, buy bottles and cans door to door. They work without gloves, without insurance, and without information. They never know which home has scrap, or what is inside a bag.",
     "In Vietnam, recycling runs on people. Ve chai collectors, mostly middle-aged women, buy bottles and cans door to door — without gloves, insurance or information."),
    (SLIDES / "slide_03.png", "Meanwhile, Hway produces ten to twelve tonnes of plastic waste every day, and households throw away scrap that is worth money, simply because nobody tells them what it's worth.",
     "Meanwhile, Huế produces 10–12 tonnes of plastic waste a day, and households throw away scrap that is worth money."),
    (SLIDES / "slide_04.png", "Our principle is practical humanitarianism: help the people already doing the work, and measure it. More income, more safety, and more dignity.",
     "Our principle: practical humanitarianism. Help the people already doing the work — and measure it."),
    (SHOTS / "04_result.png", "A household snaps one photo. Our AI boxes every item and puts a price tag on each material. With no signal and no API key, our own YOLO model still runs right in the browser, in under half a second.",
     "A household snaps one photo. The AI boxes every item and prices each material — even offline, with our own YOLO model in the browser."),
    (SHOTS / "05_safety_shield.png", "The same photo powers the Safety Shield. Broken glass, needles, gas cans and swollen batteries are flagged, and the household gets one line of advice on how to pack them safely.",
     "Safety Shield: broken glass, needles, gas cans and swollen batteries are flagged, with one line of packing advice."),
    (SHOTS / "09_hazard_pin.png", "On the collector's map, hotspots show where the scrap is, and warning pins show where the danger is, before she arrives. Warnings are read aloud for older collectors.",
     "Collectors see where the scrap is — and where the danger is — before they arrive. Warnings are read aloud."),
    (SHOTS / "10_route.png", "Our route planner solves a capacity limited orienteering problem: which homes, in which order, for the most income in the time she has. Across five hundred and fifty test scenarios, that is sixty two percent more income than going to the nearest house first.",
     "The route planner picks which homes and in what order: +62% income vs. “nearest house first” across 550 scenarios."),
    (SHOTS / "06_fund.png", "Households can also give their Green Seeds to the Kindness Fund. A sponsoring brand turns them into cut resistant gloves, raincoats and health check ups for the collectors. Giving never lowers your own rewards.",
     "Kindness Fund: Green Seeds become gloves, raincoats and health check-ups for collectors."),
    (SHOTS / "12_partner.png", "Packaging brands that must meet Vietnam's recycling quotas get verified, traceable data. Every kilogram counts only after a QR handover and a weigh slip at the yard.",
     "Brands with recycling quotas get verified data: every kg counts only after a QR handover and a yard weigh slip."),
    (SHOTS / "14_impact_scale.png", "At ten thousand households, that is about a thousand tonnes recycled every year, and six point seven billion dong going to collectors.",
     "At 10,000 households: ~1,000 tonnes recycled a year and ₫6.7 billion to collectors."),
    (SLIDES / "slide_06.png", "We measure ourselves honestly. On held out test images, our on-device model counts within ten percent on {acc} of photos, and users can always correct the count.",
     "Measured honestly: within ±10% on {acc} of held-out photos — and users can always correct the count."),
    (SLIDES / "slide_12.png", "Veh Chai Oy works offline, on a cheap Android phone, in Vietnamese and English. Less waste. More income. Fewer injuries. Try it at ve chai oi dot vercel dot app.",
     "Works offline, on a cheap Android phone, in Vietnamese and English. Less waste. More income. Fewer injuries."),
]

FPS = 30
PAD = 0.7  # giây im lặng cuối mỗi cảnh
FADE = 0.4


def run(args: list[str]) -> str:
    p = subprocess.run([FF, "-hide_banner", "-loglevel", "error", "-y", *args], capture_output=True, text=True)
    if p.returncode:
        raise SystemExit(p.stderr[-2000:])
    return p.stderr


def duration(path: Path) -> float:
    p = subprocess.run([FF, "-hide_banner", "-i", str(path)], capture_output=True, text=True)
    import re

    m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", p.stderr)
    h, mi, s = m.groups()
    return int(h) * 3600 + int(mi) * 60 + float(s)


def srt_time(t: float) -> str:
    h, rem = divmod(t, 3600)
    m, s = divmod(rem, 60)
    return f"{int(h):02d}:{int(m):02d}:{int(s):02d},{int((s % 1) * 1000):03d}"


async def tts(text: str, voice: str, out: Path) -> None:
    await edge_tts.Communicate(text, voice, rate="+2%").save(str(out))


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--voice", default="en-US-AndrewNeural")
    ap.add_argument("--acc", default="87 percent", help="số đọc trong cảnh đo lường (vd '87 percent')")
    ap.add_argument("--acc-cap", default="87%")
    args = ap.parse_args()
    WORK.mkdir(parents=True, exist_ok=True)
    clips, srt, t0 = [], [], 0.0
    for i, (img, say, cap) in enumerate(SCENES):
        say, cap = say.format(acc=args.acc), cap.format(acc=args.acc_cap)
        if not img.exists():
            raise SystemExit(f"Thiếu ảnh {img} — chạy capture.mjs / render-deck.mjs trước")
        mp3 = WORK / f"vo_{i:02d}.mp3"
        asyncio.run(tts(say, args.voice, mp3))
        d = duration(mp3) + PAD
        frames = int(d * FPS)
        clip = WORK / f"clip_{i:02d}.mp4"
        # Zoom chậm 1.00 → 1.06 quanh tâm; mờ vào/ra.
        vf = (
            f"scale=3840:2160,zoompan=z='1+0.06*on/{frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s=1920x1080:fps={FPS},"
            f"fade=t=in:st=0:d={FADE},fade=t=out:st={d - FADE:.2f}:d={FADE},format=yuv420p"
        )
        run(["-loop", "1", "-i", str(img), "-i", str(mp3), "-filter_complex", f"[0:v]{vf}[v];[1:a]apad=pad_dur={PAD},atrim=0:{d:.3f}[a]", "-map", "[v]", "-map", "[a]",
             "-t", f"{d:.3f}", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", str(clip)])
        clips.append(clip)
        srt.append(f"{i + 1}\n{srt_time(t0 + 0.2)} --> {srt_time(t0 + d - 0.3)}\n{cap}\n")
        t0 += d
        print(f"cảnh {i + 1:2d}: {d:5.1f}s  ({t0:5.1f}s)")
    lst = WORK / "list.txt"
    lst.write_text("".join(f"file '{c.as_posix()}'\n" for c in clips), encoding="utf-8")
    raw = WORK / "joined.mp4"
    run(["-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy", str(raw)])
    (OUT / "VeChaiOi_demo.srt").write_text("\n".join(srt), encoding="utf-8")
    # In phụ đề vào hình (khung đen mờ phía dưới).
    sub = (OUT / "VeChaiOi_demo.srt").as_posix().replace(":", "\\:")
    style = "FontName=Arial,FontSize=13,PrimaryColour=&H00FFFFFF,BackColour=&H30000000,BorderStyle=4,Outline=0,Shadow=0,MarginV=28"
    final = OUT / "VeChaiOi_demo.mp4"
    try:
        run(["-i", str(raw), "-vf", f"subtitles='{sub}':force_style='{style}'", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-c:a", "copy", str(final)])
    except SystemExit as e:  # ffmpeg không có libass → giữ bản không phụ đề, SRT tải riêng lên YouTube
        print("Không in được phụ đề:", str(e)[:200])
        raw.replace(final)
    print(json.dumps({"video": str(final), "seconds": round(t0, 1), "srt": str(OUT / "VeChaiOi_demo.srt")}, ensure_ascii=False))


if __name__ == "__main__":
    main()
