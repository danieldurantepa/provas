"""Regenera apenas se for preciso mudar a cobertura do PDF. Requer fontTools."""
import base64,io,json,os
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
root=Path(__file__).resolve().parents[1]
font=TTFont(Path(os.environ.get('FITCH_FONTS','/usr/share/fonts/truetype/dejavu'))/'DejaVuSans.ttf',recalcTimestamp=False)
chars=''.join(map(chr,range(32,127)))+''.join(map(chr,range(160,256)))+'¬∧∨→↔⊥₀₁₂₃₄₅₆₇₈₉–—…“”‘’□'
opts=subset.Options()
opts.hinting=False
opts.layout_features=[]
opts.name_IDs=[0,1,2,3,4,5,6,13,14]
sub=subset.Subsetter(opts)
sub.populate(text=chars)
sub.subset(font)
out=io.BytesIO()
font.save(out)
upm=font['head'].unitsPerEm
glyphs={chr(n):font.getGlyphID(name) for n,name in font.getBestCmap().items()}
widths=[round(font['hmtx'][name][0]*1000/upm) for name in font.getGlyphOrder()]
assert set(chars)<=glyphs.keys()
(root/'src/interface/pdf-font.json').write_text(json.dumps(dict(glyphs=glyphs,widths=widths,ttf=base64.b64encode(out.getvalue()).decode()),ensure_ascii=False,separators=(',',':'))+'\n')
