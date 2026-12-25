"""
重新產生 items.json / stains.json（遊戲改版後執行）
需要：pip install opencc-python-reimplemented
資料來源：
  繁中  thewakingsands/ffxiv-datamining-tc
  簡中  InfSein/ffxiv-datamining-mixed (chs)
  日/英 InfSein/ffxiv-datamining-mixed (ja, en)
"""
import csv, io, json, urllib.request, opencc

SRC = {
    'tc':  'https://raw.githubusercontent.com/thewakingsands/ffxiv-datamining-tc/master/{}.csv',
    'chs': 'https://raw.githubusercontent.com/infsein/ffxiv-datamining-mixed/master/chs/{}.csv',
    'ja':  'https://raw.githubusercontent.com/infsein/ffxiv-datamining-mixed/master/ja/{}.csv',
    'en':  'https://raw.githubusercontent.com/infsein/ffxiv-datamining-mixed/master/en/{}.csv',
}
cc = opencc.OpenCC('s2tw')

def rows(lang, sheet):
    print('download', lang, sheet)
    txt = urllib.request.urlopen(SRC[lang].format(sheet)).read().decode('utf-8-sig')
    r = csv.reader(io.StringIO(txt))
    for _ in range(3): next(r)   # key / 欄位名 / 型別
    return list(r)

# EquipSlotCategory -> 部位索引：0主手 1副手 2頭 3身 4手 5腿 6腳 7耳 8頸 9腕 10指環
SL = {1:0,13:0,14:0, 2:1, 3:2, 4:3,15:3,16:3,19:3,20:3,21:3,22:3,23:3, 5:4, 7:5,18:5, 8:6, 9:7, 10:8, 11:9, 12:10}

# Item.csv 欄位：10=Name, 11=Icon, 18=EquipSlotCategory, 29=DyeCount, 41=Level{Equip}, 44=ClassJobCategory
names = {}
en_rows = None
for l in ['tc','chs','ja','en']:
    rs = rows(l, 'Item')
    if l == 'en': en_rows = rs
    for row in rs:
        if len(row) > 18 and row[10]:
            names.setdefault(int(row[0]), {})[l] = row[10]

out = []
for row in en_rows:
    i = int(row[0]); esc = int(row[18] or 0)
    if esc not in SL: continue
    n = names.get(i, {})
    if not n.get('en') and not n.get('chs'): continue
    chs = n.get('chs', '')
    tc = n.get('tc') or (cc.convert(chs) if chs else '')
    # [id, 部位, 可染色數, 繁中, 簡中(與繁中相同則空), 日, 英, 圖示id, 穿戴等級, 職業分類id, (1=繁中服未實裝暫譯)]
    out.append([i, SL[esc], int(row[29] or 0), tc, chs if chs != tc else '', n.get('ja',''), n.get('en',''), int(row[11] or 0), int(row[41] or 0), int(row[44] or 0)]
               + ([1] if not n.get('tc') else []))
json.dump(out, open('items.json','w',encoding='utf-8'), ensure_ascii=False, separators=(',',':'))
print('items', len(out))

# 繁中服取得方式與繁中服名稱別名是手動從試算表合併的，不在遊戲資料裡：重產前先記下，依色碼帶回去
import os
old_extra = {}
if os.path.exists('stains.json'):
    for s in json.load(open('stains.json', encoding='utf-8')):
        if len(s) > 6: old_extra[s[1]] = s[6:8]

dye_item = {n['tc']: i for i, n in names.items() if n.get('tc', '').endswith('染劑')}
sn = {}; en_st = None
for l in ['tc','chs','ja','en']:
    rs = rows(l, 'Stain')
    if l == 'en': en_st = rs
    for row in rs:
        strs = [x for x in row[4:] if x and x not in ('True','False') and not x.isdigit()]
        if strs: sn.setdefault(int(row[0]), {})[l] = strs[-1]
st = []
for row in en_st:
    i = int(row[0]); n = sn.get(i, {})
    if i == 0 or not (n.get('en') or n.get('chs')): continue
    chs = n.get('chs', ''); tc = n.get('tc') or (cc.convert(chs) if chs else '')
    # [id, 顏色, 繁中, 簡中, 日, 英, 繁中服取得方式, 繁中服名稱別名(與資料名稱不同時才有), 染劑道具id]
    color = '#%06x' % int(row[1])
    extra = (old_extra.get(color, []) + ['', ''])[:2]
    alt_name = extra[1]
    item = dye_item.get(tc + '染劑') or dye_item.get(alt_name + '染劑') or 0   # 染劑道具 id，市場查價用
    st.append([i, color, tc, chs if chs != tc else '', n.get('ja',''), n.get('en','').strip()] + extra + [item])
json.dump(st, open('stains.json','w',encoding='utf-8'), ensure_ascii=False, separators=(',',':'))
print('stains', len(st))

# ClassJob.csv 欄位：1=Name, 2=Abbreviation, 31=Name{English}（只收 1~42 的戰鬥／生產／採集職業）
cj = {}
for l in ['tc','chs','ja','en']:
    for row in rows(l, 'ClassJob'):
        if row[2] and 0 < int(row[0]) <= 42:
            cj.setdefault(row[2], {})[l] = row[31] if l == 'en' else row[1]
jobs = []
for ab, n in cj.items():
    chs = n.get('chs', ''); tc = n.get('tc') or cc.convert(chs)
    # [縮寫, 繁中, 簡中, 日, 英]
    jobs.append([ab, tc, chs if chs != tc else '', n.get('ja',''), n.get('en','')])
json.dump(jobs, open('jobs.json','w',encoding='utf-8'), ensure_ascii=False, separators=(',',':'))
print('jobs', len(jobs))

# ClassJobCategory.csv：欄位 1=Name，欄位 2 起為各職業是否可穿（表頭是職業縮寫，ADV 不算）
def cat_rows(lang):
    txt = urllib.request.urlopen(SRC[lang].format('ClassJobCategory')).read().decode('utf-8-sig')
    r = list(csv.reader(io.StringIO(txt)))
    return r[1], r[3:]
hdr, en_c = cat_rows('en'); _, tc_c = cat_rows('tc'); _, chs_c = cat_rows('chs')
tcn = {int(r[0]): r[1] for r in tc_c}; chn = {int(r[0]): r[1] for r in chs_c}
used = {o[9] for o in out}
cats = {}
for r in en_c:
    i = int(r[0])
    if i in used and i:
        abbr = [hdr[k] for k in range(3, len(hdr)) if r[k] == 'True' and hdr[k]]   # 跳過 ADV
        name = tcn.get(i) or (cc.convert(chn[i]) if chn.get(i) else r[1])
        cats[i] = [name, abbr]
json.dump(cats, open('jobcats.json','w',encoding='utf-8'), ensure_ascii=False, separators=(',',':'))
print('jobcats', len(cats))
