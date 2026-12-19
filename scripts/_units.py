import json,subprocess
ROUTES=['home','our-story','details','rsvp']; WIDTHS=[320,390,768,1280,1440,1920]
def load(r,w): return json.load(open(f'src/scenes/{r}-{w}.json'))
def units(rows):
    """returns list of units: dict(kind,'L'|'B', idx list, text lines)"""
    out=[];i=0;n=len(rows)
    while i<n:
        r=rows[i]
        if r['k']!='t' or r['y']<0: i+=1;continue
        if len(r['s'])==1 and r['f'] in('abramo','rox','msans','grandi','lora','body') and i+1<n and rows[i+1]['k']=='t' and len(rows[i+1]['s'])==1:
            j=i
            while j<n and rows[j]['k']=='t' and len(rows[j]['s'])==1 and rows[j]['f']==r['f']: j+=1
            idx=list(range(i,j)); parts=[[idx[0]]]
            for k in idx[1:]:
                if rows[k]['x']<rows[k-1]['x']-3: parts.append([k])
                else: parts[-1].append(k)
            for p in parts: out.append(dict(kind='L',idx=p,text=''.join(rows[k]['s'] for k in p)))
            i=j;continue
        j=i+1
        while j<n and rows[j]['k']=='t' and rows[j]['y']>=0 and len(rows[j]['s'])>1 and rows[j]['f']==r['f'] and rows[j]['z']==r['z'] and rows[j]['c']==r['c'] and 0<rows[j]['y']-rows[j-1]['y']<=rows[j-1]['h']*1.9 and rows[j]['y']-rows[j-1]['y']>1 and len(r['s'])>1: j+=1
        idx=list(range(i,j)); out.append(dict(kind='B',idx=idx,text=' / '.join(rows[k]['s'] for k in idx))); i=j
    return out
if __name__=='__main__':
    import sys
    for r in ROUTES:
        for w in ([int(sys.argv[1])] if len(sys.argv)>1 else WIDTHS):
            d=load(r,w); print('==',r,w)
            for k,u in enumerate(units(d['rows'])):
                f=d['rows'][u['idx'][0]]; print(k,u['kind'],f['f'],f['z'],round(f['y']),u['text'][:70])
