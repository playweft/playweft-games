"""Resize a linear Radiance HDR without tone mapping (requires opencv-python)."""
import argparse
from pathlib import Path
import cv2

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("source", type=Path)
parser.add_argument("destination", type=Path)
args = parser.parse_args()
source = cv2.imread(str(args.source), cv2.IMREAD_UNCHANGED)
if source is None or source.dtype.name != "float32":
    raise SystemExit("Expected a linear floating-point Radiance HDR source")
# These surfaces are rough enough that 256px preserves the useful lighting
# structure; the renderer then prefilters it for the material's roughness.
environment = cv2.resize(source, (256, 128), interpolation=cv2.INTER_AREA)
if not cv2.imwrite(str(args.destination), environment):
    raise SystemExit("Could not write the HDR environment")
print(f"{args.destination}: {args.destination.stat().st_size:,} bytes")
