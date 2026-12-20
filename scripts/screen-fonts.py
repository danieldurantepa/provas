"""Subconjuntos para a tela. Use fontTools e os TTF do DejaVu Sans."""
import os
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._c_m_a_p import CmapSubtable

target = Path(__file__).resolve().parents[1] / 'src/interface'
fonts = Path(os.environ.get('FITCH_FONTS', '/usr/share/fonts/truetype/dejavu'))

def subset_font(name, text):
    font = TTFont(fonts / name, recalcTimestamp=False)
    opts = subset.Options()
    opts.layout_features = []
    opts.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
    sub = subset.Subsetter(opts)
    sub.populate(text=text)
    sub.subset(font)
    font.flavor = 'woff'
    return font

arrows = subset_font('DejaVuSans.ttf', '→↔')
arrows.save(target / 'setas.woff')
# Os seletores nativos requerem texto simples. Mapear o x oblíquo para o
# caractere matemático itálico, inclusive em aparelhos sem fonte matemática.
book = subset_font('DejaVuSans-Oblique.ttf', 'x')
cmap = CmapSubtable.newSubtable(12)
cmap.platformID, cmap.platEncID, cmap.language = 3, 10, 0
cmap.cmap = {ord('𝑥'): book.getBestCmap()[ord('x')]}
book['cmap'].tables.append(cmap)
book.save(target / 'livro.woff')
