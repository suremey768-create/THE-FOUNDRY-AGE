#!/usr/bin/env python3
"""Quantitative seam analysis: measures the visual discontinuity across the
projected plot-boundary polyline in a screenshot and compares it with control
lines (interior + exterior ground lines of the same length/scale).

A visible border (kerb ring, elevation step, worn band) produces a large
RGB discontinuity and/or a dark line at the boundary. A seamless ground
produces discontinuity equal to the natural colour variation of the field.

Usage: seam-analysis.py <screenshot.png> <polyline.json> <label>
"""
import json
import math
import sys

import numpy as np
from PIL import Image

SCREENSHOT, POLYLINE, LABEL = sys.argv[1], sys.argv[2], sys.argv[3]

img = np.asarray(Image.open(SCREENOUT := SCREENSHOT).convert('RGB'), dtype=np.float32)
H, W, _ = img.shape

polylines = json.load(open(POLYLINE))

def sample(px, py):
    x, y = int(round(px)), int(round(py))
    if 0 <= x < W and 0 <= y < H:
        return img[y, x]
    return None

def edge_metrics(points):
    """For each polyline point: RGB distance between symmetric samples
    across the line (+/- k px along the local normal)."""
    results = {3: [], 6: []}
    used = 0
    for i, p in enumerate(points):
        if i == 0 or i == len(points) - 1:
            continue
        prev, nxt = points[i - 1], points[i + 1]
        dx, dy = nxt[0] - prev[0], nxt[1] - prev[1]
        norm = math.hypot(dx, dy)
        if norm < 1e-6:
            continue
        nx, ny = -dy / norm, dx / norm
        ok = True
        vals = {}
        for k in (3, 6):
            a = sample(p[0] + k * nx, p[1] + k * ny)
            b = sample(p[0] - k * nx, p[1] - k * ny)
            if a is None or b is None:
                ok = False
                break
            vals[k] = float(np.linalg.norm(a - b))
        if ok:
            used += 1
            for k, v in vals.items():
                results[k].append(v)
    out = {'samples': used}
    for k, arr in results.items():
        if arr:
            out[f'median_dE{k}'] = round(float(np.median(arr)), 1)
            out[f'p90_dE{k}'] = round(float(np.percentile(arr, 90)), 1)
        else:
            out[f'median_dE{k}'] = None
    return out

def luminance_dip(points):
    """Line detector: darkest pixel within +/-3px of the line vs. mean
    luminance 8-12px away. A kerb/shadow edge produces a strong dip."""
    dips = []
    for i, p in enumerate(points):
        if i == 0 or i == len(points) - 1:
            continue
        prev, nxt = points[i - 1], points[i + 1]
        dx, dy = nxt[0] - prev[0], nxt[1] - prev[1]
        norm = math.hypot(dx, dy)
        if norm < 1e-6:
            continue
        nx, ny = -dy / norm, dx / norm
        line_px, off_px = [], []
        for t in (-3, -2, -1, 0, 1, 2, 3):
            v = sample(p[0] + t * nx, p[1] + t * ny)
            if v is not None:
                line_px.append(v)
        for t in (-12, -10, -8, 8, 10, 12):
            v = sample(p[0] + t * nx, p[1] + t * ny)
            if v is not None:
                off_px.append(v)
        if len(line_px) == 7 and len(off_px) == 6:
            line_l = min(np.dot(v, [0.299, 0.587, 0.114]) for v in line_px)
            off_l = np.mean([np.dot(v, [0.299, 0.587, 0.114]) for v in off_px])
            dips.append(float(off_l - line_l))
    if not dips:
        return None
    return {'median_dip': round(float(np.median(dips)), 1),
            'p90_dip': round(float(np.percentile(dips, 90)), 1)}

report = {'label': LABEL, 'screenshot': SCREENSHOT.rsplit('/', 1)[-1]}
for name in ('north', 'south', 'east', 'west', 'ctrlIn', 'ctrlOut'):
    pts = polylines[name]
    m = edge_metrics(pts)
    m['dip'] = luminance_dip(pts)
    report[name] = m

bound = [report[e] for e in ('north', 'south', 'east', 'west') if report[e]['samples'] > 0]
ctrl = [report[c] for c in ('ctrlIn', 'ctrlOut') if report[c]['samples'] > 0]

if bound and ctrl:
    b_med6 = np.median([m['median_dE6'] for m in bound])
    c_med6 = np.median([m['median_dE6'] for m in ctrl])
    b_dip = np.median([m['dip']['median_dip'] for m in bound if m['dip']])
    c_dip = np.median([m['dip']['median_dip'] for m in ctrl if m['dip']])
    report['summary'] = {
        'boundary_median_dE6': round(float(b_med6), 1),
        'control_median_dE6': round(float(c_med6), 1),
        'ratio': round(float(b_med6 / max(c_med6, 0.1)), 2),
        'boundary_median_dip': round(float(b_dip), 1),
        'control_median_dip': round(float(c_dip), 1),
    }

print(json.dumps(report, indent=1))
