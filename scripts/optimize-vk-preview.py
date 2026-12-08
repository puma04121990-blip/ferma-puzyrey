"""Encode lighter delivery copies of the backdrops; never change source art."""

from argparse import ArgumentParser
from base64 import b64encode
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageChops, ImageStat

BACKGROUNDS = Path("assets/backgrounds")
PNG = BACKGROUNDS / "gameplay-orchard.png"
WEBP = PNG.with_suffix(".webp")
CSS = Path("src/style.css")
REPO = Path(__file__).resolve().parents[1]
SCENES = {"orchard": PNG.name, "map": "chapter-orchard.webp", **{
    key: "chapter-" + key + ".webp"
    for key in ("berry", "greenhouse", "pond", "mill", "festival")
}}


def optimize(build: Path) -> None:
    build = build.resolve()
    png, webp, css = (build / path for path in (PNG, WEBP, CSS))
    if not (build / "index.html").is_file() or png.resolve() == (REPO / PNG).resolve():
        raise ValueError("Pass a staged copy of the game, not the source tree")
    if webp.exists():
        raise ValueError(f"Will not overwrite {WEBP}")
    source = css.read_text(encoding="utf-8")
    old, new = "../" + PNG.as_posix(), "../" + WEBP.as_posix()
    if old not in source:
        raise ValueError("Expected the original orchard background in style.css")

    for kind, name in SCENES.items():
        path = build / BACKGROUNDS / name
        before = path.stat().st_size
        with Image.open(path) as original:
            if original.mode != "RGB" or original.width * 3 != original.height * 2:
                raise ValueError(f"Unexpected source mode or aspect ratio: {name}")
            reference = original.resize((720, 1080), Image.Resampling.LANCZOS)
            data = BytesIO()
            reference.save(data, format="WEBP", quality=85 if kind == "orchard" else 80, method=6)
        with Image.open(data) as encoded:
            assert encoded.size == reference.size and encoded.mode == "RGB", name
            errors = ImageStat.Stat(ImageChops.difference(encoded, reference)).mean
            assert max(errors) < 4.5, (name, errors)
        output = data.getvalue()
        if len(output) > 180_000 or len(output) >= before:
            raise ValueError(f"Backdrop must fit its delivery budget: {name}")
        (webp if kind == "orchard" else path).write_bytes(output)
        print(f"{name}: {before} → {len(output)} bytes")
    css.write_text(source.replace(old, new), encoding="utf-8")
    png.unlink()


def write_previews() -> None:
    lines = ["/* Generated: python scripts/optimize-vk-preview.py --previews */", ":root {"]
    for kind, name in SCENES.items():
        with Image.open(REPO / BACKGROUNDS / name) as original:
            tiny = original.resize((80, 120), Image.Resampling.LANCZOS)
            data = BytesIO()
            tiny.save(data, format="WEBP", quality=52, method=6)
        encoded = b64encode(data.getvalue()).decode("ascii")
        lines.append(f'  --{kind}-art-preview: url("data:image/webp;base64,{encoded}");')
    lines.append("}")
    contents = "\n".join(lines) + "\n"
    if len(contents) > 28_000:
        raise ValueError(f"Inline previews must remain below 28 KB: {len(contents)}")
    (REPO / "src/backdrop-previews.css").write_text(contents, encoding="utf-8")


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("build", type=Path, nargs="?")
    parser.add_argument("--previews", action="store_true")
    args = parser.parse_args()
    if args.previews and args.build is None:
        write_previews()
    elif not args.previews and args.build is not None:
        optimize(args.build)
    else:
        parser.error("Pass either --previews or the staged build path")
