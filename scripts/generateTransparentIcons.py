import os
import shutil
from collections import deque
import numpy as np
from PIL import Image, ImageFilter

def generate_transparent_icons():
    root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
    
    # Paths
    src_icon_path = os.path.join(root_dir, 'assets', 'icons', 'icon.png')
    if not os.path.exists(src_icon_path):
        src_icon_path = os.path.join(root_dir, 'assets', 'icon.png')

    print(f"Loading source icon: {src_icon_path}")
    icon_src = Image.open(src_icon_path).convert('RGB')
    arr = np.array(icon_src).astype(float)
    bg = np.array([18.0, 20.0, 29.0])

    # 1. Compute color gradient edges to outline emblem silhouette
    dx = np.diff(arr, axis=1)
    dy = np.diff(arr, axis=0)
    grad_x = np.pad(np.sqrt(np.sum(dx**2, axis=-1)), ((0, 0), (0, 1)))
    grad_y = np.pad(np.sqrt(np.sum(dy**2, axis=-1)), ((0, 1), (0, 0)))
    grad = np.sqrt(grad_x**2 + grad_y**2)

    # Zero out outer margins to avoid edge-seam artifacts
    grad[:16, :] = 0
    grad[240:, :] = 0
    grad[:, :16] = 0
    grad[:, 240:] = 0

    edges = (grad > 22).astype(np.uint8) * 255
    edge_img = Image.fromarray(edges, 'L')

    # 2. Morphological dilation to close gaps in perimeter
    closed_edges = edge_img.filter(ImageFilter.MaxFilter(7))
    closed_arr = np.array(closed_edges) > 0

    # 3. BFS flood fill from all 4 borders to map outer background
    h, w = closed_arr.shape
    is_outer = np.zeros((h, w), dtype=bool)
    q = deque()

    for x in range(w):
        if not closed_arr[0, x]:
            is_outer[0, x] = True
            q.append((0, x))
        if not closed_arr[h - 1, x]:
            is_outer[h - 1, x] = True
            q.append((h - 1, x))

    for y in range(h):
        if not closed_arr[y, 0] and not is_outer[y, 0]:
            is_outer[y, 0] = True
            q.append((y, 0))
        if not closed_arr[y, w - 1] and not is_outer[y, w - 1]:
            is_outer[y, w - 1] = True
            q.append((y, w - 1))

    while q:
        y, x = q.popleft()
        for dy, dx in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and not is_outer[ny, nx] and not closed_arr[ny, nx]:
                is_outer[ny, nx] = True
                q.append((ny, nx))

    # Silhouette is everything that is NOT outer background
    silhouette = (~is_outer).astype(np.uint8) * 255
    sil_img = Image.fromarray(silhouette, 'L')

    # 4. Erode outer boundary slightly so neon edges hug perimeter without dark border
    eroded = sil_img.filter(ImageFilter.MinFilter(5))

    # 5. Antialiasing with Gaussian blur
    blurred = eroded.filter(ImageFilter.GaussianBlur(1.2))
    alpha = np.array(blurred).astype(float) / 255.0

    # 6. Defringing: un-premultiply dark background contribution from border pixels
    alpha_exp = alpha[:, :, np.newaxis]
    clean_rgb = np.zeros_like(arr)
    mask = alpha > 0.01
    clean_rgb[mask] = np.clip(
        (arr[mask] - (1.0 - alpha_exp[mask]) * bg) / alpha_exp[mask],
        0.0,
        255.0
    )

    rgba = np.dstack([clean_rgb.astype(np.uint8), (alpha * 255.0).astype(np.uint8)])
    transparent_icon = Image.fromarray(rgba, 'RGBA')

    # 7. Create multi-resolution Windows ICO (32-bit RGBA)
    ico_sizes = [(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (24, 24), (16, 16)]

    # Target destinations
    dest_pngs = [
        os.path.join(root_dir, 'assets', 'icons', 'icon.png'),
        os.path.join(root_dir, 'assets', 'icon.png'),
        os.path.join(root_dir, 'build', 'icon.png'),
        os.path.join(root_dir, 'public', 'assets', 'icons', 'icon.png'),
        os.path.join(root_dir, 'website', 'public', 'favicon.png'),
    ]

    dest_icos = [
        os.path.join(root_dir, 'assets', 'icons', 'icon.ico'),
        os.path.join(root_dir, 'assets', 'icon.ico'),
        os.path.join(root_dir, 'build', 'icon.ico'),
        os.path.join(root_dir, 'build', 'icons', 'icon.ico'),
        os.path.join(root_dir, 'public', 'assets', 'icons', 'icon.ico'),
        os.path.join(root_dir, 'public', 'favicon.ico'),
    ]

    for png_path in dest_pngs:
        os.makedirs(os.path.dirname(png_path), exist_ok=True)
        transparent_icon.save(png_path, format='PNG')
        print(f"Saved PNG: {png_path}")

    for ico_path in dest_icos:
        os.makedirs(os.path.dirname(ico_path), exist_ok=True)
        transparent_icon.save(ico_path, format='ICO', sizes=ico_sizes)
        print(f"Saved ICO: {ico_path}")

    print("Successfully generated all transparent application icons!")

if __name__ == '__main__':
    generate_transparent_icons()
