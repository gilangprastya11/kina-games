"""Which lines are said together, in one breath.

A word that a voice program says all alone sounds hurried and strange. In a row
("Satu! Dua! Tiga! …") it gets the calm, natural melody of a mother who counts
or names things with her child. So lines that belong together are said together
and cut apart afterwards (cut_groups.py). Whole sentences are said one by one.
"""
from moods import mood, written

WORDS = {
    'angka': 'satu dua tiga empat lima enam tujuh delapan sembilan sepuluh',
    'warna': 'merah kuning biru hijau ungu oranye',
    'bentuk': 'lingkaran kotak segitiga bintang hati belah-ketupat',
    'planet': 'merkurius venus bumi mars jupiter saturnus uranus neptunus matahari',
    'wajah': 'mata telinga pipi mulut',
    # Letters as children learn them: the vowels in a row, the others by rhyme.
    'huruf-a': 'a i u e',
    'huruf-b': 'b t g y',
    'huruf-k': 'k h',
    'huruf-m': 'm n l r',
    'lilin': 'dua-lilin tiga-lilin empat-lilin lima-lilin enam-lilin',
    'mana': 'mana-sapi mana-kucing mana-ayam mana-bebek mana-domba mana-gajah',
    'itu-1': 'ya-itu-sapi ya-itu-kucing ya-itu-ayam',
    'itu-2': 'ya-itu-bebek ya-itu-domba ya-itu-gajah',
    'temu': 'ketemu ketemu-semua',
    'sayang-1': 'ayah-sayang-kina kina-sayang-mamah akung-sayang-raline uti-sayang-kina',
    'sayang-2': 'mamah-sayang-ayah nenek-sayang-kina bubu-sayang-kina',
    'pujian': 'hore pintar hebat kina-hebat asyik',
}


def groups(lines, done):
    """{ name: [keys] } for all lines, except those with a real recording (`done`)."""
    found = {name: [k for k in keys.split() if k in lines and k not in done] for name, keys in WORDS.items()}
    placed = set(done) | {k for keys in found.values() for k in keys}
    found |= {key: [key] for key in lines if key not in placed}  # sentences come out best one by one
    return {name: keys for name, keys in found.items() if keys}


def text_of(keys, lines, stretched):
    return ' '.join(written(k, lines[k], stretched) for k in keys)


def mood_of(keys, lines):
    """The mood of most lines in the group."""
    moods = [mood(lines[k]) for k in keys]
    return max(set(moods), key=moods.count)
