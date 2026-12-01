"""Ken-burns product tour from more tool screenshots."""
from pathlib import Path
import numpy as np
import imageio.v2 as imageio
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
STILLS = ROOT / "uploads" / "hero-stills"
OUT = ROOT / "uploads" / "advertisements" / "more-product-tour.mp4"
W, H, FPS = 1280, 720, 24
HOLD = 3.2

ORDER = [
    "hero-dashboard.png",
    "hero-app.png",
    "hero-studio.png",
    "hero-writer-hub.png",
]


def cover(im):
    """Convert a still to RGB and center-crop an enlarged cover image for the configured video frame size."""
    im = im.convert("RGB")
    scale = max(W / im.width, H / im.height) * 1.12
    nw, nh = int(im.width * scale), int(im.height * scale)
    im = im.resize((nw, nh), Image.Resampling.LANCZOS)
    left = (nw - W) // 2
    top = (nh - H) // 2
    return im.crop((left, top, left + W, top + H))


def ken_burns(im, frames, inward=True):
    """Return a sequence of centered zoom frames, moving inward or outward over the requested frame count."""
    start, end = (1.0, 1.10) if inward else (1.10, 1.0)
    out = []
    for i in range(frames):
        t = i / max(frames - 1, 1)
        z = start + (end - start) * t
        cw, ch = int(W / z), int(H / z)
        left = (im.width - cw) // 2
        top = (im.height - ch) // 2
        crop = im.crop((left, top, left + cw, top + ch)).resize((W, H), Image.Resampling.LANCZOS)
        out.append(crop)
    return out


def fade(a, b, n=10):
    """Return intermediate image blends between two stills; omit the endpoints already supplied by adjacent clips."""
    frames = []
    for i in range(n):
        t = (i + 1) / (n + 1)
        frames.append(Image.blend(a, b, t))
    return frames


def main():
    """Read available product screenshots, build zoom/fade clips, and write the H264 tour video, closing the encoder even if rendering fails."""
    OUT.parent.mkdir(parents=True, exist_ok=True)
    n_hold = int(HOLD * FPS)
    clips = []
    for i, name in enumerate(ORDER):
        path = STILLS / name
        if not path.exists():
            continue
        base = cover(Image.open(path))
        clips.append(ken_burns(base, n_hold, inward=(i % 2 == 0)))

    if not clips:
        raise SystemExit("no stills")

    frames = []
    for i, clip in enumerate(clips):
        if i:
            frames.extend(fade(clips[i - 1][-1], clip[0], 12))
        frames.extend(clip)

    writer = imageio.get_writer(
        str(OUT),
        fps=FPS,
        codec="libx264",
        quality=8,
        pixelformat="yuv420p",
        macro_block_size=None,
    )
    try:
        for fr in frames:
            writer.append_data(np.asarray(fr))
    finally:
        writer.close()
    print("wrote", OUT, "frames", len(frames))


if __name__ == "__main__":
    main()
