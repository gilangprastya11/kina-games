"""Did the listener hear the right words? 0 is perfect, 1 is all wrong."""
import re

# The listener does not know the family, and writes numbers as digits. A last k
# or h is hardly heard in Indonesian, so "kota" for "kotak" is right.
SAME = {
    'gina': 'kina', 'kena': 'kina', 'gena': 'kina', 'kino': 'kina', 'qina': 'kina', 'akong': 'akung', 'aya': 'ayah',
    'mama': 'mamah', 'ralin': 'raline', 'jiluk': 'ciluk', 'cilok': 'ciluk', 'hooray': 'hore', 'horay': 'hore',
    'nyamnyam': 'nyam nyam', 'mua': 'muah', 'mwah': 'muah', 'asik': 'asyik', 'doma': 'domba', 'yah': 'ya',
    'bobo': 'bobok', 'wii': 'wiii', 'whee': 'wiii', 'crack': 'krek', 'klick': 'klik', 'click': 'klik',
    'tuju': 'tujuh', 'kota': 'kotak', 'nene': 'nenek', 'utti': 'uti', 'uty': 'uti', 'mercurius': 'merkurius',
    'coinnya': 'koinnya', 'kinklong': 'kinclong', 'donutnya': 'donatnya', 'plasternya': 'plesternya',
    '1': 'satu', '2': 'dua', '3': 'tiga', '4': 'empat', '5': 'lima', '6': 'enam', '7': 'tujuh', '8': 'delapan',
    '9': 'sembilan', '10': 'sepuluh',
}  # fmt: skip

# What a single letter should sound like to the listener.
LETTER = {
    'k': 'ka', 'i': 'i|e$|ee', 'n': 'n$|en', 'a': 'a', 'm': 'm$|em', 'h': 'ha', 'y': 'ye|ya', 'b': 'b', 'u': 'u|w?uu',
    'e': 'e', 'r': 'r$|er|air', 'g': 'g[^t]*$', 't': 't', 'l': 'l$|el',
}  # fmt: skip


def plain(text):
    words = re.sub(r'[^a-z0-9 ]+', ' ', text.lower().replace('é', 'e')).split()
    together = ''.join(SAME.get(w, w) for w in words).replace(' ', '')
    return re.sub(r'([aiueo])\1+', r'\1', together)  # "jaalan" is "jalan", only stretched


def distance(a, b):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        last, row[0] = row[0], i
        for j, y in enumerate(b, 1):
            last, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, last + (x != y))
    return row[-1] / max(1, len(b))


def wrong(key, text, heard):
    if len(key) == 1:
        return 0 if re.match(LETTER[key], heard.strip().lower()) else 0.4
    return min(1, distance(plain(heard), plain(text)))
