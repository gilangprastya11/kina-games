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


def written(key, text):
    """The text for the voice program: letters by their name. Do not stretch the
    vowels of sentences ("hiduungnyaa"): that was tried and sounded like a robot."""
    text = LETTERS.get(key) or SPELLING.get(key) or text
    return text if text[-1] in '.!?' else text + '!'
