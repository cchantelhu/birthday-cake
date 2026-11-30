#!/usr/bin/env python3
"""Bake pineapple-birthday-cake.glb into assets/cake/ for the static R3F bundle."""
from __future__ import annotations

import json
import struct
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
SRC = Path("/tmp/cake-kit/pineapple-birthday-cake.glb")
OUT = ROOT / "assets" / "cake"


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    raw = SRC.read_bytes()
    chunk_len = struct.unpack_from("<I", raw, 12)[0]
    gltf = json.loads(raw[20 : 20 + chunk_len])
    bin_len = struct.unpack_from("<I", raw, 20 + chunk_len)[0]
    blob = raw[20 + chunk_len + 8 : 20 + chunk_len + 8 + bin_len]

    images = []
    for i, img in enumerate(gltf.get("images", [])):
        bv = gltf["bufferViews"][img["bufferView"]]
        off = bv.get("byteOffset", 0)
        data = blob[off : off + bv["byteLength"]]
        ext = "jpg" if "jpeg" in img.get("mimeType", "") else "png"
        name = f"{img.get('name', f'img{i}')}.{ext}"
        (OUT / name).write_bytes(data)
        images.append(name)

    def read_accessor(acc_idx: int):
        acc = gltf["accessors"][acc_idx]
        bv = gltf["bufferViews"][acc["bufferView"]]
        off = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        count = acc["count"]
        ctype = acc["componentType"]
        typ = acc["type"]
        n = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[typ]
        fmt = {5120: "b", 5121: "B", 5122: "h", 5123: "H", 5125: "I", 5126: "f"}[ctype]
        size = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}[ctype]
        stride = bv.get("byteStride", size * n)
        dtype = np.float32 if ctype == 5126 else np.int64
        arr = np.zeros((count, n), dtype=dtype)
        for i in range(count):
            vals = struct.unpack_from("<" + fmt * n, blob, off + i * stride)
            arr[i] = vals
        if n == 1:
            arr = arr.reshape(count)
        return acc, arr

    def node_matrix(n: dict) -> np.ndarray:
        T = np.eye(4)
        if "matrix" in n:
            return np.array(n["matrix"], float).reshape(4, 4, order="F")
        if "translation" in n:
            t = n["translation"]
            T[0, 3], T[1, 3], T[2, 3] = t
        if "rotation" in n:
            x, y, z, w = n["rotation"]
            R = np.array(
                [
                    [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 0],
                    [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 0],
                    [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y), 0],
                    [0, 0, 0, 1],
                ],
                float,
            )
            T = T @ R
        if "scale" in n:
            sx, sy, sz = n["scale"]
            T = T @ np.diag([sx, sy, sz, 1.0])
        return T

    nodes = gltf["nodes"]
    meshes = gltf["meshes"]
    mats = gltf["materials"]

    def walk(ni: int, parent: np.ndarray):
        n = nodes[ni]
        M = parent @ node_matrix(n)
        out = []
        if "mesh" in n:
            out.append((n.get("name", "m"), n["mesh"], M.copy()))
        for c in n.get("children", []):
            out.extend(walk(c, M))
        return out

    roots = set(range(len(nodes)))
    for n in nodes:
        for c in n.get("children", []):
            roots.discard(c)
    parts = []
    for r in sorted(roots):
        parts.extend(walk(r, np.eye(4)))

    mat_recipes = []
    for m in mats:
        pbr = m.get("pbrMetallicRoughness", {})
        base = list(pbr.get("baseColorFactor", [1, 1, 1, 1]))
        metal = float(pbr.get("metallicFactor", 0) or 0)
        rough = float(pbr.get("roughnessFactor", 1) or 1)
        tex = None
        if "baseColorTexture" in pbr:
            tex = gltf["textures"][pbr["baseColorTexture"]["index"]]["source"]
        name = m["name"]
        emissive = [0.0, 0.0, 0.0]
        emissive_intensity = 0.0
        if "frosting" in name.lower() or "vanilla" in name.lower():
            rough = min(rough, 0.5)
            metal = 0.05
            emissive = [0.14, 0.1, 0.055]
            emissive_intensity = 0.2
        elif "Whipped" in name:
            rough = min(rough, 0.46)
            metal = 0.04
            emissive = [0.16, 0.13, 0.08]
            emissive_intensity = 0.24
        elif "Fresh cream" in name:
            rough = 0.56
            metal = 0.03
            emissive = [0.09, 0.07, 0.04]
            emissive_intensity = 0.12
        mat_recipes.append(
            {
                "name": name,
                "base": base,
                "metal": metal,
                "rough": rough,
                "tex": tex,
                "emissive": emissive,
                "emissiveIntensity": emissive_intensity,
            }
        )

    def align4(x: int) -> int:
        return (x + 3) & ~3

    chunks: list[bytes] = []
    cursor = 0
    prims = []

    def append_bytes(data: bytes) -> int:
        nonlocal cursor
        off = cursor
        chunks.append(data)
        cursor += len(data)
        pad = align4(cursor) - cursor
        if pad:
            chunks.append(b"\0" * pad)
            cursor += pad
        return off

    for name, mi, M in parts:
        mesh = meshes[mi]
        normal_mat = np.linalg.inv(M[:3, :3]).T
        for pi, prim in enumerate(mesh["primitives"]):
            _, pos = read_accessor(prim["attributes"]["POSITION"])
            pos = np.asarray(pos, dtype=np.float64)
            pw = np.hstack([pos, np.ones((pos.shape[0], 1))]) @ M.T
            pos_w = pw[:, :3].astype(np.float32)

            if "NORMAL" in prim["attributes"]:
                _, nor = read_accessor(prim["attributes"]["NORMAL"])
                nor = np.asarray(nor, dtype=np.float64)
                nor_w = nor @ normal_mat.T
                nrm = np.linalg.norm(nor_w, axis=1, keepdims=True)
                nrm[nrm < 1e-8] = 1
                nor_w = (nor_w / nrm).astype(np.float32)
            else:
                nor_w = np.zeros_like(pos_w)

            uvs = None
            if "TEXCOORD_0" in prim["attributes"]:
                _, uv = read_accessor(prim["attributes"]["TEXCOORD_0"])
                uvs = np.asarray(uv, dtype=np.float32)

            if "indices" in prim:
                _, idx = read_accessor(prim["indices"])
                idx = np.asarray(idx, dtype=np.uint32).reshape(-1)
            else:
                idx = np.arange(pos_w.shape[0], dtype=np.uint32)

            rec = {
                "name": f"{name}_{pi}",
                "mat": int(prim.get("material", 0)),
                "v": int(pos_w.shape[0]),
                "i": int(idx.shape[0]),
                "hasUv": uvs is not None,
                "posOff": append_bytes(pos_w.tobytes()),
                "norOff": append_bytes(nor_w.tobytes()),
                "uvOff": append_bytes(uvs.tobytes()) if uvs is not None else -1,
                "idxOff": append_bytes(idx.tobytes()),
            }
            prims.append(rec)

    bin_path = OUT / "mesh.bin"
    bin_path.write_bytes(b"".join(chunks))

    meta = {
        "images": images,
        "materials": mat_recipes,
        "prims": prims,
        # Kit bottom radius 1.0; particle cake footprint ~pp. Scale to sit just inside sparks.
        "scale": 7.35,
        # CandleAnchor ~ top of tier 4
        "candleLocalY": 0.98,
        "topLocalY": 0.98,
    }
    (OUT / "mesh.json").write_text(json.dumps(meta, separators=(",", ":")))
    print(
        "wrote",
        bin_path,
        bin_path.stat().st_size,
        "prims",
        len(prims),
        "images",
        images,
    )


if __name__ == "__main__":
    main()
