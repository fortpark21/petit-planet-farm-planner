# usage: pip install segno zxing-cpp pillow ; python tools/promptpay_qr.py 082-300-1682  (writes promptpay.svg/png in the current folder)
# PromptPay static QR (EMVCo) for a Thai mobile number; builds payload, checks CRC, writes SVG + PNG, decodes PNG back.
import sys, segno, zxingcpp
from PIL import Image
def tlv(t, v): return f'{t}{len(v):02d}{v}'
def crc16(s):
    c = 0xFFFF
    for b in s.encode('ascii'):
        c ^= b << 8
        for _ in range(8): c = ((c << 1) ^ 0x1021) if c & 0x8000 else c << 1; c &= 0xFFFF
    return f'{c:04X}'
phone = sys.argv[1].replace('-', '')
assert phone.startswith('0') and len(phone) == 10
acc = '0066' + phone[1:]
body = tlv('00', '01') + tlv('01', '11') + tlv('29', tlv('00', 'A000000677010111') + tlv('01', acc)) + tlv('53', '764') + tlv('58', 'TH') + '6304'
payload = body + crc16(body)
assert crc16('123456789') == '29B1'  # CRC-16/CCITT-FALSE check value
print(payload)
q = segno.make(payload, error='m', micro=False)
q.save('promptpay.svg', scale=1, border=2, dark='#000', light='#fff', xmldecl=False, svgns=True, nl=False)
q.save('promptpay.png', scale=10, border=4)
dec = zxingcpp.read_barcodes(Image.open('promptpay.png'))
got = dec[0].text if dec else None
print('decoded', got)
assert got == payload, 'decode mismatch'
assert acc in got and got[-4:] == crc16(got[:-4])
print('OK phone', phone, '->', acc)
