#!/usr/bin/env python3
"""
Reads devpost/route.json, applies Douglas-Peucker simplification (tolerance in
world-cm, where world = slabCoord × ROUTE_SCALE), and prints the TypeScript
WAYPOINTS array for RouteData.ts.

Usage:
  python3 tools/clean_route.py              # tolerance 0 → all 620 points
  python3 tools/clean_route.py --tol 0.06   # ~5 m real-world (default for --dp)
  python3 tools/clean_route.py --dp         # apply DP with default tolerance

ROUTE_SCALE = 20, so 1 slab unit = 20 world cm.
5 m real ≈ 0.06 world cm at the slab's geographic scale.
"""

import json
import math
import sys
import os
import argparse

ROUTE_SCALE = 20

def dp_simplify(pts, tol_sq):
    """Douglas-Peucker in world XZ. pts = list of (x, z, orig_dict)."""
    if len(pts) <= 2:
        return list(range(len(pts)))
    stack = [(0, len(pts) - 1)]
    keep = {0, len(pts) - 1}
    while stack:
        lo, hi = stack.pop()
        x0, z0 = pts[lo][0], pts[lo][1]
    x1, z1 = pts[hi][0], pts[hi][1]
    dx, dz = x1 - x0, z1 - z0
    seg_len_sq = dx * dx + dz * dz
    max_d2 = -1
    max_i = lo
    for i in range(lo + 1, hi):
        x, z = pts[i][0], pts[i][1]
        if seg_len_sq == 0:
            d2 = (x - x0)**2 + (z - z0)**2
        else:
            t = max(0.0, min(1.0, ((x - x0)*dx + (z - z0)*dz) / seg_len_sq))
            px, pz = x0 + t*dx, z0 + t*dz
            d2 = (x - px)**2 + (z - pz)**2
        if d2 > max_d2:
            max_d2 = d2
            max_i = i
    if max_d2 > tol_sq:
        keep.add(max_i)
        stack.append((lo, max_i))
        stack.append((max_i, hi))
    return sorted(keep)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--dp', action='store_true', help='Apply Douglas-Peucker')
    parser.add_argument('--tol', type=float, default=0.06,
                        help='DP tolerance in world-cm (default 0.06 ≈ 5 m real)')
    args = parser.parse_args()

    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    route_path = os.path.join(root, 'devpost', 'route.json')
    with open(route_path) as f:
        data = json.load(f)
    pts = data['points']

    # Build world-space list
    world = [(p['slabX'] * ROUTE_SCALE, -p['slabZ'] * ROUTE_SCALE, p) for p in pts]

    if args.dp:
        indices = dp_simplify(world, args.tol ** 2)
    else:
        indices = list(range(len(pts)))

    selected = [pts[i] for i in indices]
    print(f'// {len(selected)} waypoints ({"all" if not args.dp else f"DP tol={args.tol} world-cm"})',
          flush=True)
    print('export const WAYPOINTS: Waypoint[] = [')
    for p in selected:
        bridge_flag = 'true' if p['bridge'] else 'false'
        print(f'  {{ distM: {p["distM"]:.1f}, slabX: {p["slabX"]:.4f}, slabZ: {p["slabZ"]:.4f}, bridge: {bridge_flag} }},')
    print('];')


if __name__ == '__main__':
    main()
