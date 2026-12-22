"""Optional regeneration with fonttools and NotoSansCJK-Regular.ttc."""
from pathlib import Path
import sys

from fontTools import subset
from fontTools.ttLib import TTFont

here = Path(__file__).resolve().parent
text = ''.join(p.read_text(encoding='utf-8') for p in (here.parent / 'src').glob('*.rs'))
font = TTFont(sys.argv[1], fontNumber=2)
assert font['name'].getDebugName(6) == 'NotoSansCJKsc-Regular'
options = subset.Options()
options.layout_features = []
options.hinting = False
options.name_IDs += [13, 14]
subset_font = subset.Subsetter(options=options)
subset_font.populate(unicodes={ord(c) for c in text if ord(c) >= 0x3000})
subset_font.subset(font)
names = font['name']
for record in names.names:
    name = {1: 'Studio SC', 3: 'StudioSC-Regular', 4: 'Studio SC Regular',
            6: 'StudioSC-Regular'}.get(record.nameID)
    if name:
        record.string = name.encode(record.getEncoding())
cff = font['CFF '].cff
cff.fontNames[0] = 'StudioSC-Regular'
cff[0].FamilyName = 'Studio SC'
cff[0].FullName = 'Studio SC Regular'
font.save(here / 'studio-sc.otf')
