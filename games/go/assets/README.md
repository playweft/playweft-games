# Go scene assets

## Lighting environment

`studio-light-256.hdr` is a 256×128, linear-light downsample of
[Studio Small 03](https://polyhaven.com/a/studio_small_03) by Greg Zaal,
provided by Poly Haven under [CC0](https://polyhaven.com/license).
It provides illumination and reflections only; it is not displayed as a
background. No tone mapping or per-light editing is baked into the asset.

Source: [1K Radiance HDR](https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/studio_small_03_1k.hdr).
Source SHA-256: `30933d55e45f0795daf49f3cbefbe0e5ebcb821ee04fb0a2818c02ffc3938817`.

To regenerate, with Python and OpenCV installed:

```sh
python3 build/go/prepare-environment.py /path/to/studio_small_03_1k.hdr games/go/assets/studio-light-256.hdr
```

The shipped file is about 107 KB. Three.js prefilters the shared environment
for rough surfaces once per renderer. There are no live Poly Haven API or
asset requests in the game.

## Wood detail

The existing `table-texture-plywood.webp` was resized from 1536×1024 to
1024×683, matching the runtime color composite, and re-encoded at WebP quality
90. It decreased from 515,500 to 239,300 bytes. The directional grain asset
remains separate; it supplies the broad grain while this image supplies finer
surface detail.
