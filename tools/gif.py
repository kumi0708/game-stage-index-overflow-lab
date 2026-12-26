# 連番PNGを1枚のGIFにまとめる: gif.py 入力フォルダ 出力 1コマのミリ秒 拡大率
import sys
from pathlib import Path
from PIL import Image
src, out, ms, k = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
im = [Image.open(p).convert('RGB') for p in sorted(Path(src).glob('*.png'))]
w, h = im[0].size
pal = Image.new('RGB', (w, h * 8 + 40))
for i in range(8): pal.paste(im[len(im) * i // 8], (0, h * i))
# 小さく写る主人公の色が減色で消えないよう、見本の帯を足しておく
for i, c in enumerate(['#3a1a58', '#ffc02e', '#f2453e', '#fff0dc', '#4af0dc', '#ff4f86']): pal.paste(c, (w * i // 6, h * 8, w * (i + 1) // 6, h * 8 + 40))
pal = pal.quantize(128, dither=Image.Dither.NONE)
q = [i.resize((w * k, h * k), Image.NEAREST).quantize(palette=pal, dither=Image.Dither.NONE) for i in im]
q[0].save(out, save_all=True, append_images=q[1:], duration=ms, loop=0, optimize=True)
