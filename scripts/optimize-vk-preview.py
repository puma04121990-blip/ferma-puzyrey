"""Prepare the lighter, pixel-identical orchard image in a VK preview copy."""

from argparse import ArgumentParser
from pathlib import Path

from PIL import Image, ImageChops

PNG = Path("assets/backgrounds/gameplay-orchard.png")
WEBP = PNG.with_suffix(".webp")
CSS = Path("src/style.css")
REPO = Path(__file__).resolve().parents[1]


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

    with Image.open(png) as image:
        if image.mode != "RGB":
            raise ValueError("Unexpected orchard source mode")
        try:
            image.save(webp, format="WEBP", lossless=True, method=6)
            with Image.open(webp) as encoded:
                if encoded.size != image.size or encoded.mode != image.mode:
                    raise ValueError("Orchard size or color mode changed")
                if ImageChops.difference(encoded, image).getbbox() is not None:
                    raise ValueError("Orchard pixels changed")
            before, after = png.stat().st_size, webp.stat().st_size
            if after >= before:
                raise ValueError("Generated WebP did not reduce package size")
        except Exception:
            webp.unlink(missing_ok=True)
            raise
    css.write_text(source.replace(old, new), encoding="utf-8")
    png.unlink()
    print(f"Orchard: {before} → {after} bytes, RGB pixels identical")


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("build", type=Path)
    optimize(parser.parse_args().build)

