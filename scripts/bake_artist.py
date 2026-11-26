"""
Master Production Bas-Relief Baker
Blends offline AI height map (public/relief/<artist>/height.png, w_ai=1.0)
with multi-scale algorithmic luma detail (w_alg=0.2).
Outputs 16-bit packed height, normal map, and cavity map into public/relief/<artist>/
"""
import os
import argparse
import numpy as np
from PIL import Image

from relief_lib import (
    gauss_blur,
    box_blur,
    normals_from_height,
    save_png16_rg,
    save_normal,
    to_img,
)

DEFAULT_ARTISTS = {
    "eason": ("public/images/eason-portrait.jpg", "public/relief/eason"),
    "kaytse": ("public/images/kaytse-portrait.jpg", "public/relief/kaytse"),
    "aga": ("public/images/aga-portrait.png", "public/relief/aga"),
    "kojima": ("public/images/kojima-portrait.png", "public/relief/kojima"),
}


def bake_artist(
    artist_key: str,
    image_path: str,
    out_dir: str,
    w_ai: float = 1.0,
    w_alg: float = 0.2,
    target_width: int = 2048,
    relief_depth_scale: float = 85.0,
):
    os.makedirs(out_dir, exist_ok=True)
    ai_height_path = os.path.join(out_dir, "height.png")
    if not os.path.exists(ai_height_path):
        raise FileNotFoundError(f"AI height map not found at {ai_height_path}")
    if not os.path.exists(image_path):
        raise FileNotFoundError(f"Source portrait not found at {image_path}")

    src = Image.open(image_path).convert("RGB")
    ai_img = Image.open(ai_height_path).convert("RGB")

    W = target_width
    H = int(round(W * src.height / src.width))
    print(f"[*] Baking {artist_key} ({W}x{H}) with w_ai={w_ai}, w_alg={w_alg}...")

    # 1. Load AI Height Map, Deband 8-bit Quantization Steps & Extract Silhouette Mask
    ai_arr = np.array(ai_img.resize((W, H), Image.BILINEAR), dtype=np.float32) / 255.0
    h_ai_raw = ai_arr[..., 0] * 0.299 + ai_arr[..., 1] * 0.587 + ai_arr[..., 2] * 0.114

    raw_mask = np.clip((h_ai_raw - 0.01) / 0.08, 0.0, 1.0)
    clean_mask = np.clip(
        np.minimum(gauss_blur(raw_mask, 1.2), gauss_blur(raw_mask, 3.5) * 1.08),
        0.0,
        1.0,
    )
    edge_bevel = np.clip(gauss_blur(clean_mask, 1.8) * 1.5, 0.0, 1.0)

    # Edge-preserving debanding: smooth out 1/255 staircase rings on flat domes (forehead/hat)
    # while preserving 100% of sharp carved edges (eyes, hair strands, watch dial, folds)
    h_low = gauss_blur(h_ai_raw, 2.5)
    diff = h_ai_raw - h_low
    local_std = np.sqrt(gauss_blur(diff * diff, 2.0) + 1e-8)
    detail_weight = np.clip((local_std - 0.0025) / 0.008, 0.0, 1.0)
    h_ai = h_low + diff * detail_weight

    # 2. Algorithmic Multi-Scale Luma Relief (Intaglio pupils & micro-engraving)
    gray = np.array(src.resize((W, H), Image.BILINEAR), dtype=np.float32) / 255.0
    luma = gray[..., 0] * 0.38 + gray[..., 1] * 0.48 + gray[..., 2] * 0.14
    fine = gauss_blur(luma, 1.6)
    mid = gauss_blur(luma, 11.0)
    macro = gauss_blur(luma, 28.0)

    raw_detail = fine - mid
    clamped_detail = np.clip(raw_detail, -0.08, 0.18)
    mid_volume = mid - macro
    lifted_mid = np.maximum(0.0, mid) ** 0.72
    dark_weight = 1.0 - np.minimum(1.0, mid * 2.0)
    sculptural_detail = (
        clamped_detail * 0.42
        + np.abs(clamped_detail) * dark_weight * 0.40
        + mid_volume * 0.55
    )
    h_alg = (
        np.clip((macro * 0.26 + lifted_mid * 0.52 + sculptural_detail) * 0.85, 0.0, 1.0)
        * clean_mask
    )

    # 3. Direct Height-Domain Fusion: AI * w_ai + Alg * w_alg
    h_final = np.maximum((w_ai * h_ai + w_alg * h_alg) * edge_bevel, 0.0)

    # 4. Normalize height to [0.0, 1.0] with True Peak Curvature (Zero Plateau)
    h_smooth = box_blur(h_final, 1)
    h_abs_max = float(np.max(h_smooth[clean_mask > 0.1]))
    h01 = np.clip(h_final / max(h_abs_max, 1e-5), 0.0, 1.0) * (clean_mask > 0.002)

    # 5. Bake High-Precision Normal & Cavity Maps
    print("  [>] Baking 2048px Normal & Cavity maps...")
    normal = normals_from_height(h01 * relief_depth_scale)
    bg_mask3 = (clean_mask < 0.005)[:, :, None]
    normal = np.where(bg_mask3, np.array([0.0, 0.0, 1.0], dtype=np.float32), normal)
    normal /= np.linalg.norm(normal, axis=2, keepdims=True)

    cavity = h01 - gauss_blur(h01, 5.0)
    cav01 = np.clip(0.5 + cavity * 8.0, 0.0, 1.0)

    # Save production maps
    save_png16_rg(os.path.join(out_dir, "height_rg16.png"), h01)
    save_normal(os.path.join(out_dir, "normal.png"), normal)
    to_img(cav01, 0, 1).save(os.path.join(out_dir, "cavity.png"))
    print(f"[+] Successfully baked {artist_key} -> {out_dir}")


def main():
    parser = argparse.ArgumentParser(description="Master Production Bas-Relief Baker")
    parser.add_argument(
        "artist",
        nargs="?",
        default="all",
        help="Artist key (eason, kaytse, aga) or 'all' (default: all)",
    )
    parser.add_argument("--image", help="Path to source portrait image (optional override)")
    parser.add_argument("--out_dir", help="Output directory containing height.png (optional override)")
    parser.add_argument("--w_ai", type=float, default=1.0, help="Weight for AI height map (default: 1.0)")
    parser.add_argument("--w_alg", type=float, default=0.2, help="Weight for algorithmic luma height (default: 0.2)")
    parser.add_argument("--width", type=int, default=2048, help="Target baking resolution width (default: 2048)")
    parser.add_argument("--depth", type=float, default=85.0, help="Relief depth scale for normal map (default: 85.0)")

    args = parser.parse_args()

    if args.artist == "all":
        for key, (img_path, r_dir) in DEFAULT_ARTISTS.items():
            bake_artist(
                artist_key=key,
                image_path=img_path,
                out_dir=r_dir,
                w_ai=args.w_ai,
                w_alg=args.w_alg,
                target_width=args.width,
                relief_depth_scale=args.depth,
            )
    else:
        default_img, default_out = DEFAULT_ARTISTS.get(
            args.artist,
            (f"public/images/{args.artist}-portrait.jpg", f"public/relief/{args.artist}"),
        )
        bake_artist(
            artist_key=args.artist,
            image_path=args.image or default_img,
            out_dir=args.out_dir or default_out,
            w_ai=args.w_ai,
            w_alg=args.w_alg,
            target_width=args.width,
            relief_depth_scale=args.depth,
        )


if __name__ == "__main__":
    main()
