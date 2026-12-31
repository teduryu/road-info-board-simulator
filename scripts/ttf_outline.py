"""TrueType（glyf）フォントから1文字の輪郭を SVG パスとして取り出す小さな読み取り器（標準ライブラリのみ）"""

import struct


class TrueTypeFont:
    def __init__(self, path):
        with open(path, "rb") as f:
            self.d = f.read()
        self.tables = {}
        for i in range(struct.unpack(">H", self.d[4:6])[0]):
            tag, _, off, length = struct.unpack(">4sLLL", self.d[12 + 16 * i:28 + 16 * i])
            self.tables[tag.decode("latin-1")] = (off, length)
        if "glyf" not in self.tables:
            raise ValueError(f"glyf テーブルのある TrueType フォントを指定してください: {path}")
        head = self.tables["head"][0]
        self.units_per_em = self._u16(head + 18)
        self.long_loca = self._u16(head + 50) == 1
        self.cmap = self._read_cmap()

        self.h_metrics = self._u16(self.tables["hhea"][0] + 34)

    def _u16(self, o):
        return struct.unpack(">H", self.d[o:o + 2])[0]

    def _s16(self, o):
        return struct.unpack(">h", self.d[o:o + 2])[0]

    def _u32(self, o):
        return struct.unpack(">L", self.d[o:o + 4])[0]

    def _read_cmap(self):
        base = self.tables["cmap"][0]
        subtables = {}
        for i in range(self._u16(base + 2)):
            off = base + self._u32(base + 8 + 8 * i)
            subtables[self._u16(off)] = off
        out = {}
        if 12 in subtables:
            o = subtables[12]
            for i in range(self._u32(o + 12)):
                start, end, gid = struct.unpack(">LLL", self.d[o + 16 + 12 * i:o + 28 + 12 * i])
                for c in range(start, end + 1):
                    out[c] = gid + c - start
        elif 4 in subtables:
            o = subtables[4]
            n = self._u16(o + 6) // 2
            ends, starts = o + 14, o + 16 + 2 * n
            deltas, ranges = starts + 2 * n, starts + 4 * n
            for i in range(n):
                s, e = self._u16(starts + 2 * i), self._u16(ends + 2 * i)
                delta, ro = self._u16(deltas + 2 * i), self._u16(ranges + 2 * i)
                for c in range(s, min(e, 0xFFFE) + 1):
                    if ro == 0:
                        gid = (c + delta) & 0xFFFF
                    else:
                        gid = self._u16(ranges + 2 * i + ro + 2 * (c - s))
                        gid = (gid + delta) & 0xFFFF if gid else 0
                    if gid:
                        out[c] = gid
        return out

    def _glyph_contours(self, gid):
        loca, glyf = self.tables["loca"][0], self.tables["glyf"][0]
        if self.long_loca:
            a, b = self._u32(loca + 4 * gid), self._u32(loca + 4 * gid + 4)
        else:
            a, b = self._u16(loca + 2 * gid) * 2, self._u16(loca + 2 * gid + 2) * 2
        if a == b:
            return []
        o = glyf + a
        n = self._s16(o)
        o += 10
        return self._simple(o, n) if n >= 0 else self._composite(o)

    def _simple(self, o, n):
        ends = [self._u16(o + 2 * i) for i in range(n)]
        o += 2 * n
        o += 2 + self._u16(o)  # ヒント命令は読み飛ばす
        total = ends[-1] + 1
        flags = []
        while len(flags) < total:
            f = self.d[o]
            o += 1
            flags.append(f)
            if f & 8:
                flags += [f] * self.d[o]
                o += 1

        def coords(short, same):
            nonlocal o
            v, out = 0, []
            for f in flags:
                if f & short:
                    v += self.d[o] if f & same else -self.d[o]
                    o += 1
                elif not f & same:
                    v += self._s16(o)
                    o += 2
                out.append(v)
            return out

        xs = coords(2, 16)
        ys = coords(4, 32)
        contours, start = [], 0
        for e in ends:
            contours.append([(xs[i], ys[i], flags[i] & 1) for i in range(start, e + 1)])
            start = e + 1
        return contours

    def _composite(self, o):
        contours = []
        while True:
            flags, gid = self._u16(o), self._u16(o + 2)
            o += 4
            if flags & 1:
                dx, dy = self._s16(o), self._s16(o + 2)
                o += 4
            else:
                dx, dy = struct.unpack(">bb", self.d[o:o + 2])
                o += 2
            a, b, c, d = 1.0, 0.0, 0.0, 1.0
            f2 = lambda p: self._s16(p) / 16384
            if flags & 8:
                a = d = f2(o)
                o += 2
            elif flags & 0x40:
                a, d = f2(o), f2(o + 2)
                o += 4
            elif flags & 0x80:
                a, b, c, d = f2(o), f2(o + 2), f2(o + 4), f2(o + 6)
                o += 8
            for ct in self._glyph_contours(gid):
                contours.append([(a * x + c * y + dx, b * x + d * y + dy, on) for x, y, on in ct])
            if not flags & 0x20:
                return contours

    def advance(self, ch):
        """1000 × 1000 の字面での送り幅。収録がなければ None"""
        gid = self.cmap.get(ord(ch))
        if not gid:
            return None
        o = self.tables["hmtx"][0] + 4 * min(gid, self.h_metrics - 1)
        return round(self._u16(o) * 1000 / self.units_per_em)

    def svg_path(self, ch):
        """1000 × 1000 の字面（上が＋）に合わせた SVG パス。収録がなければ None"""
        gid = self.cmap.get(ord(ch))
        if not gid:
            return None
        k = 1000 / self.units_per_em
        fmt = lambda x, y: f"{round(x * k)} {round(y * k)}"
        out = []
        for ct in self._glyph_contours(gid):
            # 曲線の制御点が続くところには、間に実点を補う
            pts = []
            for i, p in enumerate(ct):
                prev = ct[i - 1]
                if not p[2] and not prev[2]:
                    pts.append(((p[0] + prev[0]) / 2, (p[1] + prev[1]) / 2, 1))
                pts.append(p)
            first = next(i for i, p in enumerate(pts) if p[2])
            pts = pts[first:] + pts[:first]
            d = [f"M{fmt(*pts[0][:2])}"]
            i = 1
            while i < len(pts):
                if pts[i][2]:
                    d.append(f"L{fmt(*pts[i][:2])}")
                    i += 1
                else:
                    end = pts[(i + 1) % len(pts)]
                    d.append(f"Q{fmt(*pts[i][:2])} {fmt(*end[:2])}")
                    i += 2
            out.append("".join(d) + "Z")
        return "".join(out)
