"""
Core utilities for bas-relief computation using pure numpy and PIL.
Provides separable box/Gaussian filters, normal map computation, and 16-bit packed PNG I/O.
"""
import numpy as np
from PIL import Image


def box_blur(a: np.ndarray, r: int) -> np.ndarray:
    """Separable fast box blur via cumulative sums with edge clamping."""
    if r < 1:
        return a
    out = a
    for axis in (0, 1):
        pad = [(0, 0), (0, 0)]
        pad[axis] = (r + 1, r)
        p = np.pad(out, pad, mode='edge')
        c = np.cumsum(p, axis=axis, dtype=np.float64)
        n = out.shape[axis]
        hi = np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=axis)
        lo = np.take(c, np.arange(0, n), axis=axis)
        out = ((hi - lo) / (2 * r + 1)).astype(np.float32)
    return out


def gauss_blur(a: np.ndarray, sigma: float) -> np.ndarray:
    """Fast approximation of Gaussian blur via 3-pass box blur."""
    r = max(1, int(round(sigma * 0.85)))
    return box_blur(box_blur(box_blur(a, r), r), r)


def normals_from_height(h: np.ndarray, strength: float = 1.0) -> np.ndarray:
    """Calculate normal map from height map (+y is up in OpenGL/Three.js convention)."""
    gy, gx = np.gradient(h * strength)
    n = np.dstack([-gx, gy, np.ones_like(h)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return n


def to_img(a: np.ndarray, lo: float = None, hi: float = None) -> Image.Image:
    """Convert float array to 8-bit PIL Image."""
    lo = np.nanmin(a) if lo is None else lo
    hi = np.nanmax(a) if hi is None else hi
    b = np.clip((np.nan_to_num(a, nan=lo) - lo) / max(hi - lo, 1e-8), 0, 1)
    return Image.fromarray((b * 255).astype(np.uint8))


def save_png16_rg(path: str, h01: np.ndarray):
    """
    Pack 16-bit height into R (high byte) + G (low byte) of standard PNG.
    Decoded in WebGL GLSL shader: h = (R * 65280.0 + G * 255.0) / 65535.0
    """
    q = np.clip(np.rint(h01 * 65535), 0, 65535).astype(np.uint16)
    rgb = np.zeros(q.shape + (3,), np.uint8)
    rgb[..., 0] = q >> 8
    rgb[..., 1] = q & 255
    Image.fromarray(rgb).save(path, optimize=True)


def save_normal(path: str, n: np.ndarray):
    """Save normalized normal map to 8-bit RGB PNG."""
    Image.fromarray(np.clip((n * 0.5 + 0.5) * 255 + 0.5, 0, 255).astype(np.uint8)).save(path, optimize=True)
