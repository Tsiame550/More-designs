"""Expand the installed SCOWL/Hunspell en_US dictionary; no network needed.
Usage: python scripts/build-writer-dictionary.py [dictionary-directory]
The generated list is an English report vocabulary, not a complete Hunspell engine.
"""
import pathlib, re, sys
root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/usr/share/hunspell')
rules, cross = {}, {}
for line in (root / 'en_US.aff').read_text().splitlines():
    pieces = line.split()
    if not pieces or pieces[0] not in ('PFX', 'SFX'): continue
    if len(pieces) == 4: cross[(pieces[0], pieces[1])] = pieces[2] == 'Y'; continue
    if len(pieces) >= 5:
        kind, flag, strip, add, cond = pieces[:5]
        rules.setdefault((kind, flag), []).append(('' if strip == '0' else strip, '' if add == '0' else add, re.compile(('^' + cond) if kind == 'PFX' else (cond + '$'))))
def apply(word, kind, flag):
    """Return word variants matching a Hunspell prefix/suffix flag without mutating the source word or global affix rules."""
    result = []
    for strip, add, condition in rules.get((kind, flag), []):
        if not condition.search(word): continue
        if kind == 'PFX' and word.startswith(strip): result.append(add + word[len(strip):])
        if kind == 'SFX' and (not strip or word.endswith(strip)): result.append((word[:-len(strip)] if strip else word) + add)
    return result
words = set()
for line in (root / 'en_US.dic').read_text().splitlines()[1:]:
    parts = line.split('/', 1); word, flags = parts[0], parts[1].split()[0] if len(parts) > 1 else ''
    if '!' in flags or 'c' in flags: continue
    variants = [word]
    for flag in flags:
        variants += apply(word, 'PFX', flag) + apply(word, 'SFX', flag)
    for prefix in flags:
        if not cross.get(('PFX', prefix)): continue
        for prefixed in apply(word, 'PFX', prefix):
            for suffix in flags:
                if cross.get(('SFX', suffix)): variants += apply(prefixed, 'SFX', suffix)
    words.update(w.lower().replace('’', "'") for w in variants if re.fullmatch(r"[^\W\d_]+(?:['-][^\W\d_]+)*", w, re.UNICODE))
target = pathlib.Path(__file__).resolve().parent.parent / 'dictionaries/en-US/words.txt'
target.write_text('\n'.join(sorted(words)) + '\n')
print(f'{len(words)} vocabulary entries written to {target.name}')
