"""How each line should be said: which example it follows and how it is written.

The examples (work/examples/<mood>.wav) are pieces of the real recordings, so a
question copies the melody of a real question, praise that of real praise.
"""
import re

# How Indonesian children say the letters.
LETTERS = dict(zip('kinamhybuergtl', 'Ka I En A Em Ha Ye Be U É Err Ge Té El'.split()))
# Words that the voice program reads better this way. As "Delapan" it said "Lapan",
# and "Empat" and "Enam" began with an a.
SPELLING = {
    'oranye': 'Oranyé',
    'empat': 'Empaat',
    'enam': 'Enaam',
    'delapan': 'Dêlapan',
    'enam-lilin': 'Enaam lilin!',
}

# The first rule that fits decides.
RULES = [
    ('talk', r'^selamat tidur|bobok|mau tidur|^aku |^terima|^halo|^selamat pagi|sayang|^ya, itu|^kenyang'),
    ('ask', r'\?$'),
    ('happy', r'^(wiii|hore|asyik|hebat|kina hebat|lucu|cantik|segar|muah|krek|penuh)|pintar!|hebat!|sekali!|bersih|sembuh|hilang|cantik!|bagus|enak|habis|terbang|ciluk|^ketemu'),
    ('words', r'^[^ ]+$|^belah ketupat$|lilin!$'),
]  # fmt: skip


def mood(text):
    return next((name for name, rule in RULES if re.search(rule, text.lower())), 'invite')


def longer(word):
    """ikan -> iikaan. Mothers stretch the last two vowels when they talk to a small
    child. A plain e is left alone, because it is often hardly spoken ("penuh")."""
    vowels = list(re.finditer('[aiueo]', word, re.I))[-2:]
    for v in reversed(vowels):
        if v.group().lower() != 'e' and word[v.end() : v.end() + 1].lower() not in 'aiueo' or v.end() == len(word):
            word = word[: v.end()] + v.group().lower() + word[v.end() :]
    return word


def written(key, text, stretched=True):
    """The text for the voice program: letters by their name, and in a sentence the
    last word before every pause a little stretched, if you like."""
    text = LETTERS.get(key) or SPELLING.get(key) or text
    if stretched and ' ' in text:
        text = re.sub(r'(\w+)(?=\s*(?:[.,!?]|$))', lambda m: longer(m[1]), text)
    return text if text[-1] in '.!?' else text + '!'
