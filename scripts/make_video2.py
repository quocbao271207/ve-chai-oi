"""Video demo bản 2: ảnh thực trạng + quay thao tác thật + đa giọng + chuyển cảnh đa dạng.

    PYTHONUTF8=1 ml/.venv/Scripts/python.exe scripts/make_video2.py --acc "87 percent" --acc-cap "87%"

Cần trước: node scripts/record.mjs en · node scripts/capture.mjs en · node scripts/render-deck.mjs
           node scripts/fetch_reality.mjs (ảnh Wikimedia, có CREDITS.json)
"""
from __future__ import annotations

import argparse
import asyncio
import json
import re
import subprocess
from dataclasses import dataclass
from pathlib import Path

import edge_tts
import imageio_ffmpeg

ROOT = Path(__file__).resolve().parents[1]
MEDIA = ROOT / "submission/media"
REAL, REC, SHOTS, SLIDES = MEDIA / "reality", MEDIA / "rec/en", MEDIA / "shots/en", ROOT / "submission/deck/out"
WORK = MEDIA / "_work2"
FF = imageio_ffmpeg.get_ffmpeg_exe()
FONT = "C\\:/Windows/Fonts/segoeuib.ttf"
FPS, W, H = 30, 1920, 1080
X = 0.6  # độ dài chuyển cảnh

VOICES = {"ava": "en-US-AvaNeural", "andrew": "en-US-AndrewNeural", "vi": "vi-VN-HoaiMyNeural"}
TRANSITIONS = ["slideleft", "circleopen", "wipeleft", "fadeblack", "smoothleft", "radial", "dissolve", "slideup", "circlecrop", "hblur", "smoothup", "fade", "wiperight", "zoomin"]


@dataclass
class Scene:
    src: Path
    kind: str  # photo | rec | slide
    lines: list[tuple[str, str]]  # (giọng, lời)
    cap: str
    motion: str = "in"  # in | out | left | right (ảnh)
    title: str = ""  # chữ lớn hiện dần trên ảnh
    sub: str = ""  # dòng phụ dưới chữ lớn
    t0: float = 0.0  # giây bắt đầu trong đoạn quay
    t1: float | None = None


def scenes(acc: str, acc_cap: str) -> list[Scene]:
    return [
        Scene(REAL / "collector.jpg", "photo", [("vi", "Ve chai đâyyy!"), ("ava", "Every morning in Vietnam, bottles and cans are collected by hand, by women like her.")],
              "“Ve chai đây!” — Every morning, bottles and cans are collected by hand, by women like her.", "right", "Ve chai đây!", "“Scrap here!” — the call of Vietnam's collectors"),
        Scene(REAL / "hanoi_collector.jpg", "photo", [("ava", "They work without gloves, without insurance, and without knowing what's inside the bag.")],
              "No gloves. No insurance. No idea what's inside the bag.", "in", "No gloves · No insurance", "and no idea what's inside the bag"),
        Scene(REAL / "plastic_pile.jpg", "photo", [("ava", "In Hway alone, ten to twelve tonnes of plastic waste pile up every day. Much of it could have been sold.")],
              "In Huế alone, 10–12 tonnes of plastic waste every day — much of it sellable.", "left", "10–12 tonnes / day", "of plastic waste in Huế"),
        Scene(REAL / "landfill.jpg", "photo", [("ava", "What nobody collects ends up here.")],
              "What nobody collects ends up here.", "out"),
        Scene(SLIDES / "slide_01.png", "slide", [("andrew", "This is Veh Chai Oy. One photo. A fair price. And a safer pickup.")],
              "Ve Chai Ơi! One photo. A fair price. A safer pickup.", "in"),
        Scene(REC / "r1_scan_price_safety.webm", "rec", [("andrew", "Snap a pile, and our AI boxes every item and tags its price. Even offline, right in the browser.")],
              "Snap a pile: the AI boxes every item and prices it — even offline.", t0=0.0, t1=9.5),
        Scene(REC / "r1_scan_price_safety.webm", "rec", [("andrew", "Then the Safety Shield: broken glass, needles and swollen batteries are flagged, before anyone touches the bag.")],
              "Safety Shield: hazards flagged before anyone touches the bag.", t0=9.5),
        Scene(REC / "r2_collector_map.webm", "rec", [("ava", "For the collector, hotspots show where the scrap is. Warning pins show where the danger is. And it's all read aloud.")],
              "Collectors see where the scrap is — and where the danger is. Read aloud."),
        Scene(REC / "r3_route.webm", "rec", [("andrew", "Our route optimizer picks which homes, and in what order. That's sixty two percent more income than going house by house.")],
              "The route optimizer: +62% income vs. going house by house."),
        Scene(REC / "r4_fund.webm", "rec", [("ava", "And households can turn their reward points into gloves, raincoats and health check ups, for the people who collect.")],
              "Kindness Fund: reward points become gloves, raincoats, check-ups."),
        Scene(SHOTS / "12_partner.png", "photo", [("andrew", "Brands that must meet recycling quotas get verified data. Every kilogram is backed by a QR handover.")],
              "Brands get verified recycling data — every kg backed by a QR handover.", "in"),
        Scene(REC / "r5_impact.webm", "rec", [("ava", "At ten thousand homes in Hway: a thousand tonnes recycled a year, and six point seven billion dong for collectors.")],
              "10,000 homes in Huế: ~1,000 t recycled a year, ₫6.7 billion for collectors."),
        Scene(SLIDES / "slide_06.png", "slide", [("andrew", f"And we measure ourselves honestly. On held out photos, our model counts within ten percent, {acc} of the time.")],
              f"Measured honestly: counts within ±10% on {acc_cap} of held-out photos.", "in"),
        Scene(REAL / "hue_citadel.jpg", "photo", [("ava", "Less waste. More income. Fewer injuries."), ("vi", "Ve Chai Ơi!")],
              "Less waste. More income. Fewer injuries.", "out", "Ve Chai Ơi!", "ve-chai-oi.vercel.app"),
    ]


def ff(args: list[str]) -> None:
    p = subprocess.run([FF, "-hide_banner", "-loglevel", "error", "-y", *args], capture_output=True, text=True)
    if p.returncode:
        raise SystemExit(p.stderr[-3000:])


def dur(path: Path) -> float:
    p = subprocess.run([FF, "-hide_banner", "-i", str(path), "-f", "null", "-"], capture_output=True, text=True)
    ts = re.findall(r"time=(\d+):(\d+):([\d.]+)", p.stderr)
    h, m, s = ts[-1]
    return int(h) * 3600 + int(m) * 60 + float(s)


async def tts(text: str, voice: str, out: Path) -> None:
    rate = "+0%" if voice.startswith("vi") else "+12%"
    await edge_tts.Communicate(text, voice, rate=rate, pitch="+0Hz").save(str(out))


def esc(t: str) -> str:
    return t.replace("\\", "\\\\").replace(":", "\\:").replace("'", "’").replace("%", "\\%")


def build_scene(i: int, sc: Scene) -> tuple[Path, float]:
    # 1) lời đọc (nhiều giọng nối nhau)
    parts = []
    for k, (v, text) in enumerate(sc.lines):
        mp3 = WORK / f"vo_{i:02d}_{k}.mp3"
        asyncio.run(tts(text, VOICES[v], mp3))
        parts.append(mp3)
    vo = WORK / f"vo_{i:02d}.wav"
    inputs = sum((["-i", str(p)] for p in parts), [])
    gap = "".join(f"[{k}:a]apad=pad_dur=0.25[a{k}];" for k in range(len(parts)))
    ff([*inputs, "-filter_complex", gap + "".join(f"[a{k}]" for k in range(len(parts))) + f"concat=n={len(parts)}:v=0:a=1[o]", "-map", "[o]", "-ar", "48000", "-ac", "2", str(vo)])
    d = dur(vo) + 0.9
    out = WORK / f"scene_{i:02d}.mp4"
    n = int(d * FPS)
    if sc.kind in ("photo", "slide"):
        z = {"in": f"1+0.10*on/{n}", "out": f"1.10-0.10*on/{n}", "left": "1.12", "right": "1.12"}[sc.motion]
        x = {"left": f"(iw-iw/zoom)*(1-on/{n})", "right": f"(iw-iw/zoom)*on/{n}"}.get(sc.motion, "iw/2-(iw/zoom/2)")
        vf = f"scale={W * 2}:{H * 2}:force_original_aspect_ratio=increase,crop={W * 2}:{H * 2},zoompan=z='{z}':x='{x}':y='ih/2-(ih/zoom/2)':d={n}:s={W}x{H}:fps={FPS}"
        if sc.kind == "photo":
            vf += ",eq=saturation=1.08:contrast=1.04"
        if sc.title:
            vf += (
                f",drawbox=x=0:y=ih*0.58:w=iw:h=ih*0.30:color=black@0.35:t=fill"
                f",drawtext=fontfile='{FONT}':text='{esc(sc.title)}':fontsize=104:fontcolor=white:x=110:y=h*0.61:alpha='min(1,max(0,(t-0.4)/0.5))'"
            )
            if sc.sub:
                vf += f",drawtext=fontfile='{FONT}':text='{esc(sc.sub)}':fontsize=46:fontcolor=0xF5B82E:x=114:y=h*0.61+128:alpha='min(1,max(0,(t-0.8)/0.5))'"
        ff(["-loop", "1", "-i", str(sc.src), "-i", str(vo), "-filter_complex", f"[0:v]{vf},format=yuv420p[v];[1:a]apad,atrim=0:{d:.3f}[a]",
            "-map", "[v]", "-map", "[a]", "-t", f"{d:.3f}", "-r", str(FPS), "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-c:a", "aac", "-b:a", "192k", str(out)])
    else:
        # Đoạn quay: phóng vào vùng panel + điện thoại; khớp độ dài với lời đọc (tăng tốc tối đa 1.6×, thiếu thì giữ khung cuối)
        src_len = (sc.t1 if sc.t1 is not None else dur(sc.src)) - sc.t0
        speed = min(1.6, max(1.0, src_len / d))
        trim = f"trim=start={sc.t0}" + (f":end={sc.t1}" if sc.t1 is not None else "") + ",setpts=PTS-STARTPTS"
        vf = f"{trim},setpts=PTS/{speed:.3f},fps={FPS},crop=1600:900:160:90,scale={W}:{H}:flags=lanczos,tpad=stop_mode=clone:stop_duration=30"
        ff(["-i", str(sc.src), "-i", str(vo), "-filter_complex", f"[0:v]{vf},format=yuv420p[v];[1:a]apad,atrim=0:{d:.3f}[a]",
            "-map", "[v]", "-map", "[a]", "-t", f"{d:.3f}", "-r", str(FPS), "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-c:a", "aac", "-b:a", "192k", str(out)])
    return out, d


def credits_card() -> tuple[Path, float]:
    cr = json.loads((REAL / "CREDITS.json").read_text(encoding="utf-8"))
    lines = ["Photo credits (Wikimedia Commons)"] + [f"{c['title'][5:60]} — {c['author'][:40]} — {c['license']}" for c in cr]
    lines += ["App screens: Ve Chai Ơi! demo (illustrative data) · Voices: Microsoft Edge neural TTS"]
    d = 4.0
    out = WORK / "credits.mp4"
    draw = ",".join(
        f"drawtext=fontfile='{FONT}':text='{esc(t)}':fontsize={44 if k == 0 else 28}:fontcolor={'0xF5B82E' if k == 0 else 'white'}:x=120:y={170 + k * 62}"
        for k, t in enumerate(lines)
    )
    ff(["-f", "lavfi", "-i", f"color=c=0x07432C:s={W}x{H}:d={d}:r={FPS}", "-f", "lavfi", "-i", f"anullsrc=r=48000:cl=stereo", "-filter_complex", f"[0:v]{draw},format=yuv420p[v]",
        "-map", "[v]", "-map", "1:a", "-t", str(d), "-c:v", "libx264", "-crf", "19", "-c:a", "aac", str(out)])
    return out, d


def srt_time(t: float) -> str:
    ms = int(round(t * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--acc", default="87 percent")
    ap.add_argument("--acc-cap", default="87%")
    a = ap.parse_args()
    WORK.mkdir(parents=True, exist_ok=True)
    sc = scenes(a.acc, a.acc_cap)
    clips = []
    for i, s in enumerate(sc):
        clips.append(build_scene(i, s))
        print(f"cảnh {i + 1:2d}: {clips[-1][1]:5.1f}s  {s.kind:5s} {s.src.name}")
    clips.append(credits_card())
    # Ghép với xfade (video) + acrossfade (âm thanh), mỗi chỗ nối một kiểu chuyển cảnh.
    inputs = sum((["-i", str(c)] for c, _ in clips), [])
    fc, v, au, t, starts = [], "[0:v]", "[0:a]", clips[0][1], [0.0]
    for k in range(1, len(clips)):
        off = t - X
        tr = TRANSITIONS[(k - 1) % len(TRANSITIONS)]
        fc.append(f"{v}[{k}:v]xfade=transition={tr}:duration={X}:offset={off:.3f}[v{k}]")
        fc.append(f"{au}[{k}:a]acrossfade=d={X}[a{k}]")
        v, au = f"[v{k}]", f"[a{k}]"
        starts.append(off)
        t = off + clips[k][1]
    raw = WORK / "joined.mp4"
    ff([*inputs, "-filter_complex", ";".join(fc), "-map", v, "-map", au, "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-c:a", "aac", "-b:a", "192k", str(raw)])
    srt = [f"{i + 1}\n{srt_time(starts[i] + 0.3)} --> {srt_time(starts[i] + clips[i][1] - X - 0.1)}\n{s.cap}\n" for i, s in enumerate(sc)]
    srt_path = MEDIA / "VeChaiOi_demo_v2.srt"
    srt_path.write_text("\n".join(srt), encoding="utf-8")
    style = "FontName=Segoe UI Semibold,FontSize=12,PrimaryColour=&H00FFFFFF,BackColour=&H25000000,BorderStyle=4,Outline=0,Shadow=0,MarginV=24"
    final = MEDIA / "VeChaiOi_demo_v2.mp4"
    sub = srt_path.as_posix().replace(":", "\\:")
    ff(["-i", str(raw), "-vf", f"subtitles='{sub}':force_style='{style}'", "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-c:a", "copy", "-movflags", "+faststart", str(final)])
    print(json.dumps({"video": str(final), "seconds": round(t, 1)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
