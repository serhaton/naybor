"""Naybors'un uygulama içi ürününü (noads) Play'de oluşturur ve etkinleştirir.

  python3 scripts/play/play_products.py

Ürün varsa günceller (allowMissing). Fiyat ABD doları olarak verilir (App Store
ile aynı kademe); diğer ülkelerinkini Play'in convertRegionPrices servisi hesaplar
(elle değiştirilen ülke fiyatlarının üstüne yazar!). Metinler docs/store/google-play.md
4. bölümdekiyle aynıdır.

Yeni "one-time products" API'si: eski inappproducts kapalı. Adresler tutarsız:
oluşturma `onetimeproducts`, etkinleştirme ve listeleme `oneTimeProducts`.
Uygulamada en az bir AAB (BILLING izniyle) yüklü olmadan ürün oluşturulamaz.
"""
import urllib.parse

import play_api as p

OPTION = 'buy'
PRODUCTS = [
    ('noads', '2.99', 'Remove Ads', 'Removes the banner and the ads between levels, gives you 3 free hints a day and makes undo unlimited.',
     'Reklamları Kaldır', "Banner'ı ve bölüm aralarındaki reklamları kaldırır, günde 3 ücretsiz ipucu verir ve geri almayı sınırsız yapar."),
]


def money(currency, amount):
    units, _, frac = amount.partition('.')
    return {'currencyCode': currency, 'units': units, 'nanos': int((frac + '000000000')[:9])}


for pid, usd, en_t, en_d, tr_t, tr_d in PRODUCTS:
    conv = p.call('POST', f'{p.API}/pricing:convertRegionPrices', {'price': money('USD', usd)})
    version = conv['regionVersion']['version']
    regions = [{'regionCode': code, 'price': v['price'], 'availability': 'AVAILABLE'}
               for code, v in sorted(conv['convertedRegionPrices'].items())]
    other = conv.get('convertedOtherRegionsPrice', {})
    body = {
        'packageName': p.PACKAGE,
        'productId': pid,
        'listings': [
            {'languageCode': 'en-US', 'title': en_t, 'description': en_d},
            {'languageCode': 'tr-TR', 'title': tr_t, 'description': tr_d},
        ],
        'purchaseOptions': [{
            'purchaseOptionId': OPTION,
            'buyOption': {'legacyCompatible': True, 'multiQuantityEnabled': False},
            'regionalPricingAndAvailabilityConfigs': regions,
            'newRegionsConfig': {
                'usdPrice': other.get('usdPrice', money('USD', usd)),
                'eurPrice': other['eurPrice'],
                'availability': 'AVAILABLE',
            },
        }],
    }
    q = urllib.parse.urlencode({'allowMissing': 'true', 'regionsVersion.version': version,
                                'updateMask': 'listings,purchaseOptions'})
    p.call('PATCH', f'{p.API}/onetimeproducts/{pid}?{q}', body)
    p.call('POST', f'{p.API}/oneTimeProducts/{pid}/purchaseOptions:batchUpdateStates', {'requests': [{
        'activatePurchaseOptionRequest': {'packageName': p.PACKAGE, 'productId': pid, 'purchaseOptionId': OPTION},
    }]})
    tr = next((r['price'] for r in regions if r['regionCode'] == 'TR'), None)
    print(f'{pid}: {len(regions)} ülke, ABD ${usd}, Türkiye {tr and tr["units"]} {tr and tr["currencyCode"]} — etkin')

for product in p.call('GET', f'{p.API}/oneTimeProducts').get('oneTimeProducts', []):
    print(' ', product['productId'], [o.get('state') for o in product.get('purchaseOptions', [])])
