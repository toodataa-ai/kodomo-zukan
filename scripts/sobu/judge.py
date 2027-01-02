"""点検の記録を読んで、決めた基準から外れた項目を出す（all.sh の最後に動く）：python3 scripts/sobu/judge.py <出力フォルダ>
基準は docs/sobu-drive/new-town-plan.md の表と同じ。外れたら終了1"""
import glob,json,os,re,sys
O=sys.argv[1];bad=[];R=lambda f:'\n'.join(open(x).read() for x in sorted(glob.glob(f'{O}/{f}.log')+glob.glob(f'{O}/{f}-*.log')))
for n,j in re.findall(r'^(\S+) (\{.*\})$',R('motion'),re.M):
    d=json.loads(j)
    if d['とび']:bad.append(f"{n} 車のとび {d['とび']}")
    if d['重なり組']>1:bad.append(f"{n} 重なり {d['重なり組']}組")
    if d['反対側%']>3:bad.append(f"{n} 反対側 {d['反対側%']}%")
for m in re.findall(r'\{"cars".*\}',R('traffic')):
    d=json.loads(m)
    if d['red']:bad.append(f"信号無視 {d['red']}件（通過 {d['passed']}台）")
    if d['overlap']>1 or d['off']:bad.append(f"重なり {d['overlap']} 道から外れ {d['off']}")
for n,w,g,r in re.findall(r"'([^']+) 調査 [^']*' +│ (\d+) +│ (\d+) +│ ([\d.]+)",R('flow')):
    if not .6<=float(r)<=1.4:bad.append(f'{n} 台数 {r}倍（調査{w} 画面{g}）')
for a,b in re.findall(r'"近くの人":(\d+),"近くの人の推定":(\d+)',R('flow')):
    if not .8<=int(a)/max(1,int(b))<=1.3:bad.append(f'人 {a}／推定{b}')
if glob.glob(f'{O}/flow-*.log'):
    for f,w in(('motion','重なり組'),('traffic','"red"'),('flow','近くの人の推定')):
        if not re.search(w,R(f)):bad.append(f'{f} が動いていない')
L=[json.loads(x) for x in R('ride').splitlines() if x.startswith('{')]
for d in L:
    if d['readyMs'] is not None and not(d.get('cars') and d.get('people')):bad.append(f"運転中 {d['d']}m 車{d.get('cars')} 人{d.get('people')}")
if os.path.exists(f'{O}/ride.log') and not L:bad.append('ride が動いていない')
m=re.search(r'エラー (\d+)',R('ride'))
if m and int(m[1]):bad.append(f'運転中の画面のエラー {m[1]}')
if 'エラー' in R('motion')+R('traffic')+R('flow'):bad.append('画面のエラー')
print('== 基準から外れた項目',len(bad),'件');[print('  ',b) for b in bad];sys.exit(1 if bad else 0)
