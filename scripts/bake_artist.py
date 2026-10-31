"""
Master Production Bas-Relief Baker
Blends AI model normals (w_ai=0.5) and luma algorithm (w_alg=0.6).
Outputs 16-bit packed height, normal map, cavity map into public/relief/<artist>/
"""
import os
import glob
import sys
import argparse
import numpy as np
from PIL import Image

from relief_lib import (
    gauss_blur,
    box_blur,
    resize_f,
    normals_from_height,
    poisson_solve,
    attenuate,
    save_png16_rg,
    save_normal,
    to_img
)

def bake_artist(
    artist_key: str,
    image_path: str,
    scratch_artist_dir: str,
    out_dir: str,
    w_ai: float = 0.5,
    w_alg: float = 0.6,
    target_width: int = 2048,
    relief_depth_scale: float = 85.0
):
    os.makedirs(out_dir, exist_ok=True)
    alpha_candidates = glob.glob(os.path.join(scratch_artist_dir, 'matting', '*.npy'))
    normals_candidates = glob.glob(os.path.join(scratch_artist_dir, 'normals', '*.npy'))

    if not alpha_candidates:
        raise FileNotFoundError(f"No matting alpha .npy found in {scratch_artist_dir}/matting/")
    if not normals_candidates:
        raise FileNotFoundError(f"No normals .npy found in {scratch_artist_dir}/normals/")

    alpha_npy = alpha_candidates[0]
    normals_npy = normals_candidates[0]

    src = Image.open(image_path).convert('RGB')
    W = target_width
    H = int(round(W * src.height / src.width))
    print(f"[*] Baking {artist_key} ({W}x{H}) with w_ai={w_ai}, w_alg={w_alg}...")

    # 1. Condition Silhouette Mask
    raw_alpha = np.load(alpha_npy).astype(np.float32)
    mask = np.clip(resize_f(raw_alpha, W, H), 0, 1)
    mask = np.clip((mask - 0.08) / 0.85, 0, 1)
    clean_mask = np.clip(np.minimum(gauss_blur(mask, 1.2), gauss_blur(mask, 3.5) * 1.08), 0, 1)
    edge_bevel = np.clip(gauss_blur(clean_mask, 1.8) * 1.5, 0, 1)
    distance_inward = gauss_blur(clean_mask, 32.0)
    cushion = np.sqrt(np.clip(distance_inward, 0, 1)) * 14.0

    # 2. AI Normals Gradients
    N = np.load(normals_npy).astype(np.float32)
    if N.shape[0] == 3:
        N = N.transpose(1, 2, 0)
    nx = resize_f(N[..., 0], W, H)
    ny = resize_f(N[..., 1], W, H)
    nz = np.maximum(resize_f(N[..., 2], W, H), 0.22)
    gx_ai_raw = nx / nz
    gy_ai_raw = ny / nz

    # Bas-relief compression on AI gradients (attenuate large slope drops)
    mag_ai = np.hypot(gx_ai_raw, gy_ai_raw) + 1e-6
    f_att = np.where(mag_ai > 0.40, (0.40 / mag_ai) ** 0.60, 1.0)
    gx_ai_comp = gx_ai_raw * f_att
    gy_ai_comp = gy_ai_raw * f_att

    gx_ai_high = np.clip(gx_ai_raw - gauss_blur(gx_ai_raw, 18), -1.8, 1.8)
    gy_ai_high = np.clip(gy_ai_raw - gauss_blur(gy_ai_raw, 18), -1.8, 1.8)
    gx_ai = (gx_ai_comp + gx_ai_high * 0.45) * clean_mask
    gy_ai = (gy_ai_comp + gy_ai_high * 0.45) * clean_mask

    # 3. Algorithmic Multi-Scale Luma Gradients (Soulful intaglio pupils + micro-engraving)
    gray = np.array(src.resize((W, H), Image.BILINEAR), dtype=np.float32) / 255.0
    luma = gray[..., 0] * 0.38 + gray[..., 1] * 0.48 + gray[..., 2] * 0.14
    fine = gauss_blur(luma, 1.6)
    mid = gauss_blur(luma, 11.0)
    macro = gauss_blur(luma, 28.0)
    rawDetail = fine - mid
    clampedDetail = np.clip(rawDetail, -0.08, 0.18)
    midVolume = mid - macro
    liftedMid = np.maximum(0.0, mid) ** 0.72
    darkWeight = 1.0 - np.minimum(1.0, mid * 2.0)
    sculpturalDetail = clampedDetail * 0.42 + np.abs(clampedDetail) * darkWeight * 0.40 + midVolume * 0.55
    h_alg_raw = (macro * 0.26 + liftedMid * 0.52 + sculpturalDetail) * 0.85 * clean_mask
    gy_alg, gx_alg = np.gradient(h_alg_raw * 35.0)

    # Soft saturate luma gradients to prevent highlight overshoots on nose tip & chin
    mag_alg = np.hypot(gx_alg, gy_alg) + 1e-6
    f_alg = np.tanh(mag_alg / 1.8) * 1.8 / mag_alg
    gx_alg = gx_alg * f_alg * clean_mask
    gy_alg = gy_alg * f_alg * clean_mask

    # 4. User Blend: AI * w_ai + Alg * w_alg
    gx_mix = w_ai * gx_ai + w_alg * gx_alg
    gy_mix = w_ai * gy_ai + w_alg * gy_alg

    # 5. Poisson Integration
    print("  [>] Integrating Poisson field...")
    h = poisson_solve(gx_mix, gy_mix)

    # 6. Global De-tilt & Elevation Alignment (Prevents deep backward features from submerging below stone)
    fig_m = clean_mask > 0.3
    h_trend = gauss_blur(np.where(fig_m, h, np.nanmean(h[fig_m])), 80.0)
    h_detilt = h - h_trend * 0.70

    h_fig_min = np.percentile(h_detilt[fig_m], 1.0)
    h_elevated = (h_detilt - h_fig_min) * clean_mask
    h_final = (h_elevated + cushion * 0.8) * edge_bevel
    h_final = np.maximum(h_final, 0.0)

    # 7. Normalize height to [0.0, 1.0] with True Peak Curvature (Zero Plateau!)
    # Use actual peak height after 1px median smoothing (prevents hard percentile clipping on nose and chin)
    h_smooth = box_blur(h_final, 1)
    h_abs_max = float(np.max(h_smooth[clean_mask > 0.1]))
    h01 = np.clip(h_final / max(h_abs_max, 1e-5), 0.0, 1.0) * (clean_mask > 0.002)

    # 8. High-Precision Normal & Cavity
    print("  [>] Baking 2048px Normal & Cavity maps...")
    normal = normals_from_height(h01 * relief_depth_scale)
    bg_mask3 = (clean_mask < 0.005)[:, :, None]
    normal = np.where(bg_mask3, np.array([0.0, 0.0, 1.0], dtype=np.float32), normal)
    normal /= np.linalg.norm(normal, axis=2, keepdims=True)

    cavity = h01 - gauss_blur(h01, 5.0)
    cav01 = np.clip(0.5 + cavity * 8.0, 0.0, 1.0)

    # Save maps
    save_png16_rg(os.path.join(out_dir, 'height_rg16.png'), h01)
    save_normal(os.path.join(out_dir, 'normal.png'), normal)
    to_img(cav01, 0, 1).save(os.path.join(out_dir, 'cavity.png'))
    to_img(h01, 0, 1).save(os.path.join(out_dir, 'height_preview.png'))
    print(f"[+] Successfully baked {artist_key} -> {out_dir}")


def main():
    parser = argparse.ArgumentParser(description="Master Production Bas-Relief Baker")
    parser.add_argument("artist", help="Artist identifier key, e.g. eason, kaytse, aga")
    parser.add_argument("image", help="Path to source portrait image")
    parser.add_argument("scratch_dir", help="Directory containing matting/*.npy and normals/*.npy")
    parser.add_argument("out_dir", help="Output directory (e.g. public/relief/<artist>)")
    parser.add_argument("--w_ai", type=float, default=0.5, help="Weight for AI normal gradient (default: 0.5)")
    parser.add_argument("--w_alg", type=float, default=0.6, help="Weight for algorithmic luma gradient (default: 0.6)")
    parser.add_argument("--width", type=int, default=2048, help="Target baking resolution width (default: 2048)")
    parser.add_argument("--depth", type=float, default=85.0, help="Relief depth scale for normal map (default: 85.0)")

    args = parser.parse_args()
    bake_artist(
        artist_key=args.artist,
        image_path=args.image,
        scratch_artist_dir=args.scratch_dir,
        out_dir=args.out_dir,
        w_ai=args.w_ai,
        w_alg=args.w_alg,
        target_width=args.width,
        relief_depth_scale=args.depth
    )

if __name__ == '__main__':
    main()
