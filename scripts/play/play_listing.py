"""Play mağaza girişini (metin + görseller) yükler.

  python3 scripts/play/play_listing.py [--dry-run]

Metinler docs/store/google-play.md içindeki kod bloklarından okunur (tek kaynak);
görseller docs/store ve docs/screenshots altından. fastlane supply, hiçbir kanalda
sürüm yokken mağaza girişini yükleyemediği için bu betik var.
"""
import os
import re
import sys

import play_api as p

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DOC = os.path.join(ROOT, 'docs', 'store', 'google-play.md')
LOCALES = {'en-US': 'en', 'tr-TR': 'tr'}
LIMITS = {'title': 30, 'shortDescription': 80, 'fullDescription': 4000}
SHOTS = [('phoneScreenshots', 'play-phone'), ('sevenInchScreenshots', 'play-tablet-7'), ('tenInchScreenshots', 'play-tablet-10')]


def texts():
    doc = open(DOC, encoding='utf-8').read()
    out = {}
    for locale in LOCALES:
        section = doc.split(f'### {locale}\n', 1)[1].split('\n## ', 1)[0].split('\n### ', 1)[0]
        blocks = re.findall(r'```\n(.*?)\n```', section, re.S)
        out[locale] = {'title': blocks[0], 'shortDescription': blocks[1], 'fullDescription': blocks[2]}
        for field, limit in LIMITS.items():
            assert len(out[locale][field]) <= limit, (locale, field, len(out[locale][field]))
    return out


def images(lang):
    files = {'icon': [os.path.join(ROOT, 'docs', 'store', 'icon-512.png')],
             'featureGraphic': [os.path.join(ROOT, 'docs', 'screenshots', 'play-feature', lang, 'feature.png')]}
    for kind, folder in SHOTS:
        d = os.path.join(ROOT, 'docs', 'screenshots', folder, lang)
        files[kind] = [os.path.join(d, name) for name in sorted(os.listdir(d)) if name.endswith('.png')]
    return files


def main():
    dry = '--dry-run' in sys.argv
    listing = texts()
    for locale, lang in LOCALES.items():
        t = listing[locale]
        print(locale, repr(t['title']), len(t['shortDescription']), len(t['fullDescription']),
              {kind: len(paths) for kind, paths in images(lang).items()})
    if dry:
        return
    edit = p.call('POST', f'{p.API}/edits')['id']
    E, EU = f'{p.API}/edits/{edit}', f'{p.UPLOAD}/edits/{edit}'
    p.call('PUT', f'{E}/details', {'defaultLanguage': 'en-US', 'contactEmail': 'serhaton@gmail.com',
                                   'contactWebsite': 'https://serhaton.com/naybor/'})
    for locale, lang in LOCALES.items():
        p.call('PUT', f'{E}/listings/{locale}', {'language': locale, **listing[locale]})
        for kind, paths in images(lang).items():
            p.call('DELETE', f'{E}/listings/{locale}/{kind}')
            for path in paths:
                p.call('POST', f'{EU}/listings/{locale}/{kind}?uploadType=media', open(path, 'rb').read(), 'image/png')
        print(locale, 'yüklendi')
    print('commit:', p.call('POST', f'{E}:commit'))


if __name__ == '__main__':
    main()
