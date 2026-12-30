import csv, statistics as st, sys
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
plt.rcParams['font.family']='Noto Sans CJK TC'; plt.rcParams['axes.unicode_minus']=False
D='data/'; OUT='docs/images/'  # 在專案根目錄執行：python tools/analyze.py
S=[('2026-12-24_1_balcony_1458.csv','第一次：九宿走廊陽台','14:58～15:18'),
   ('2026-12-24_2_indoor_1557.csv','第二次：九宿房間內','15:57～16:17'),
   ('2026-12-24_3_dorm10-entrance_1643.csv','第三次：十宿門口','16:43～17:03')]
def num(x):
    try: return float(x)
    except: return None
res=[]
for fn,name,span in S:
    rows=[r for r in list(csv.reader(open(D+fn,encoding='utf-8-sig')))[1:] if len(r)>=7]
    n=len(rows); t=list(range(n))  # 每秒一筆
    lux=[num(r[1]) for r in rows]; pv=[num(r[2]) for r in rows]; pp=[num(r[4]) for r in rows]
    bv=[num(r[5]) for r in rows]; bc=[num(r[6]) for r in rows]
    # 清理：VE.Direct 殘缺數值
    bad_bv=sum(1 for v in bv if v is not None and v<10); bad_pv=sum(1 for v in pv if v is not None and v<5 and (pp[pv.index(v)] or 0)>0)
    bvc=[v if (v is not None and v>=10) else None for v in bv]
    pvc=[v if (v is not None and not (v<5 and False)) else None for v in pv]
    L=[v for v in lux if v is not None]; P=[v for v in pp if v is not None]; B=[v for v in bvc if v is not None]; C=[v for v in bc if v is not None]
    floor=sum(1 for v in L if abs(v-319.1)<0.06)
    r=dict(name=name,span=span,n=n,lux_min=min(L),lux_med=st.median(L),lux_max=max(L),floor=floor,
           p_mean=st.mean(P),p_max=max(P),p_on=100*sum(1 for v in P if v>0)/len(P),
           b_first=B[0],b_last=B[-1],b_min=min(B),b_max=max(B),bc_med=st.median(C),
           bad_bv=bad_bv,bad_pct=100*bad_bv/len([v for v in bv if v is not None]))
    res.append((r,t,lux,pp,bvc))
for r,*_ in res: print({k:(round(v,2) if isinstance(v,float) else v) for k,v in r.items()})
# 圖1：三次量測時間序列
fig,axs=plt.subplots(3,1,figsize=(11,9),sharex=False)
for ax,(r,t,lux,pp,bv) in zip(axs,res):
    m=[i/60 for i in t]
    ax.plot(m,[v if v is not None else float('nan') for v in lux],color='#d97706',lw=1.2,label='照度 (lux)')
    ax.set_ylabel('照度 (lux)',color='#b45309'); ax.set_ylim(0,4000)
    ax2=ax.twinx(); ax2.plot(m,[v if v is not None else float('nan') for v in pp],color='#2563eb',lw=1.2,label='太陽能板功率 (W)')
    ax2.set_ylabel('功率 (W)',color='#1d4ed8'); ax2.set_ylim(0,8)
    ax.set_title(f"{r['name']}（{r['span']}）",fontsize=12,loc='left'); ax.grid(alpha=.3); ax.set_xlim(0,20)
axs[-1].set_xlabel('經過時間（分鐘；依每秒一筆推算，第一次中間約 3 分鐘缺資料，故曲線較短）')
h1=[plt.Line2D([],[],color='#d97706'),plt.Line2D([],[],color='#2563eb')]
fig.legend(h1,['照度 (lux，左軸)','太陽能板功率 (W，右軸)'],loc='upper right',ncol=2,frameon=False)
fig.tight_layout(rect=(0,0,1,.97)); fig.savefig(OUT+'chart_timeseries.png',dpi=130)
# 圖2：照度 vs 功率 散佈
fig,ax=plt.subplots(figsize=(8,5.2))
cols=['#d97706','#64748b','#2563eb']
for (r,t,lux,pp,bv),c in zip(res,cols):
    xs=[l for l,p in zip(lux,pp) if l is not None and p is not None]; ys=[p for l,p in zip(lux,pp) if l is not None and p is not None]
    ax.scatter(xs,ys,s=8,alpha=.35,color=c,label=r['name'])
ax.axvline(800,color='#dc2626',ls='--',lw=1); ax.text(820,7.3,'約 800 lux',color='#dc2626')
ax.set_xlabel('照度 (lux，光敏電阻估計值)'); ax.set_ylabel('太陽能板功率 (W)'); ax.set_ylim(-0.3,8); ax.grid(alpha=.3)
ax.legend(frameon=False); ax.set_title('照度與太陽能板功率的關係（三次量測，每秒一點）',loc='left')
fig.tight_layout(); fig.savefig(OUT+'chart_lux_vs_power.png',dpi=130)
