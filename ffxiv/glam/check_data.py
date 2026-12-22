"""
自動更新後的安全檢查：拿重新產生的 json 跟目前 commit 裡的版本比，
看起來不對（資料變少、大量空白、繁中服取得方式不見）就失敗，避免壞資料上線。
在 ffxiv/glam 底下執行：python check_data.py
"""
import json, subprocess, sys


def new(name):
    with open(name, encoding='utf-8') as f:
        return json.load(f)


def old(name):
    return json.loads(subprocess.check_output(['git', 'show', 'HEAD:./' + name]).decode('utf-8'))


def ratio(rows, ok):
    return sum(1 for r in rows if ok(r)) / max(1, len(rows))


def check(new=new, old=old):
    bad = []
    for name, keep in [('items.json', 0.99), ('stains.json', 1), ('jobs.json', 1), ('jobcats.json', 0.95)]:
        a, b = len(old(name)), len(new(name))
        print(name, a, '->', b)
        if b < a * keep:
            bad.append(f'{name} 筆數從 {a} 減少到 {b}')

    # 欄位位移時，名稱、圖示、等級通常會大量變空或變成怪值
    oi, ni = old('items.json'), new('items.json')
    for label, ok in [
        ('繁中名稱', lambda r: isinstance(r[3], str) and r[3] != '' and not r[3].isdigit()),
        ('圖示', lambda r: r[7] > 1000),
        ('穿戴等級', lambda r: 0 < r[8] <= 200),
        ('職業分類', lambda r: r[9] > 0),
    ]:
        a, b = ratio(oi, ok), ratio(ni, ok)
        if b < a - 0.02:
            bad.append(f'items.json {label}正常比例從 {a:.1%} 掉到 {b:.1%}')

    names = {r[0]: r[6] for r in ni}
    changed = sum(1 for r in oi if r[0] in names and names[r[0]] != r[6])
    if changed > len(oi) * 0.02:
        bad.append(f'items.json 有 {changed} 件的英文名稱改變，可能欄位錯位')

    extra = lambda rows: sum(1 for s in rows if len(s) > 6)
    if extra(new('stains.json')) < extra(old('stains.json')):
        bad.append('stains.json 的繁中服取得方式變少了')
    return bad


if __name__ == '__main__':
    bad = check()
    if bad:
        sys.exit('資料檢查失敗：\n- ' + '\n- '.join(bad))
    print('資料檢查通過')
