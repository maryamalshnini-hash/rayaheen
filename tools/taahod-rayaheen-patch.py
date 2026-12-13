"""نسخة رياحين من تعاهد: تفتح على المقطع المطلوب، وترسل نتيجة كل تسميع إلى رياحين."""
import sys
p = sys.argv[1]
s = open(p, encoding="utf-8").read()

def rep(old, new):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit("MISMATCH %d: %r" % (n, old[:80]))
    s = s.replace(old, new)

# 1) يعمل داخل رياحين كأنه موقع مستقل (التعرف على الصوت من المتصفح)، ويعرف أنه داخل رياحين
IN_ART_ORIG = "IN_ART=('claude' in window)||window.top!==window.self}catch(e){IN_ART=true}"
IN_ART_PATCHED = "IN_ART=('claude' in window)||(window.top!==window.self&&!(()=>{try{return window.top.location.origin===location.origin}catch(e){return false}})())}catch(e){IN_ART=true}"
if s.count(IN_ART_ORIG) == 1:
    s = s.replace(IN_ART_ORIG, IN_ART_PATCHED)
elif s.count(IN_ART_PATCHED) != 1:
    raise SystemExit("IN_ART line not found")
rep(IN_ART_PATCHED,
    IN_ART_PATCHED + "\n// نسخة رياحين: تُفتح داخل رياحين وترسل نتيجة التسميع إلى حساب الطالبة\n"
    "const RYH=(()=>{try{return window.top!==window.self&&window.parent.location.origin===location.origin}catch(e){return false}})();\n"
    "function ryhPost(m){if(!RYH)return false;try{window.parent.postMessage(Object.assign({src:'taahod'},m),location.origin);return true}catch(e){return false}}\n")

# 2) إرسال النتيجة عند إتمام التسميع
rep("const{acc}=stats();logPass(S.g0,S.g1+1);if(S.kh)khDone(S.kh);",
    "const{acc}=stats();logPass(S.g0,S.g1+1);if(S.kh)khDone(S.kh);"
    "S.ryhSent=false;if(RYH){try{const x=stats(),sp=splitErr(),A0=AY[GW[S.g0].ay],A1=AY[GW[S.g1].ay];"
    "const ref=g=>{const A=AY[GW[g].ay];return{w:GW[g].t,s:A.s,a:A.a}};"
    "S.ryhSent=ryhPost({type:'result',label:S.label,s:A0.s,a1:A0.a,s2:A1.s,a2:A1.a,acc:x.acc,tot:x.tot,done:x.done,err:S.nErr,hint:S.nHint,peek:S.nPeek,stuck:S.nStuck,dur:x.dur,nazar:!!S.nazar,forgot:sp.r.map(ref),fixed:sp.c.map(ref)})}catch(e){}}")
rep("$('#repSub').textContent=S.label+' — نسبة الكلمات التي قرأتها دون خطأ أو تلميح';",
    "$('#repSub').textContent=S.label+' — نسبة الكلمات التي قرأتها دون خطأ أو تلميح'+(S.ryhSent&&!S.nazar?' · ✓ أُرسلت الدرجة إلى حسابك في رياحين':'');")

# 3) الفتح على المقطع المطلوب من رياحين (?s=&a1=&a2=) بدل آخر مقطع
rep(" const last=store.get('last',null);\n if(last&&last.g1<GW.length)setRange(last.g0,last.g1,last.label);else rangeSura(1,1,7);\n setTimeout(resOffer,300);",
    " const RQ=new URLSearchParams(location.search),rqS=+RQ.get('s');\n const last=store.get('last',null);\n"
    " if(rqS>=1&&rqS<=114)rangeSura(rqS,+RQ.get('a1')||1,+RQ.get('a2')||0);else if(last&&last.g1<GW.length)setRange(last.g0,last.g1,last.label);else rangeSura(1,1,7);\n"
    " if(!rqS)setTimeout(resOffer,300);")

# 4) لا تظهر داخل رياحين: نافذة النسخة التجريبية وزر التثبيت
rep("setTimeout(()=>{if(IN_ART||store.get('betaT',0))return;", "setTimeout(()=>{if(IN_ART||RYH||store.get('betaT',0))return;")
rep("function i1Maybe(){if(IN_ART||window.top!==window.self", "function i1Maybe(){if(IN_ART||RYH||window.top!==window.self")
rep("if(!standalone()&&!IN_ART)$('#instBtn').hidden=false;", "if(!standalone()&&!IN_ART&&!RYH)$('#instBtn').hidden=false;")
rep("addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEvt=e;if(!standalone()&&!IN_ART)$('#instBtn').hidden=false});",
    "addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEvt=e;if(!standalone()&&!IN_ART&&!RYH)$('#instBtn').hidden=false});")

# 5) العنوان
rep("<title>تعاهُد — حفظ وتسميع وقراءة ومتشابهات بخط المصحف</title>", "<title>تعاهُد · نسخة رياحين</title>")


# 6) تحسينات صغيرة في الوصول والعرض (تُطبَّق على نسخة رياحين)
for old,new in [('<select id="cmpJ" style="margin-top:6px">','<select id="cmpJ" aria-label="الجزء" style="margin-top:6px">'),
                ('<select id="cmpS" style="margin-top:6px">','<select id="cmpS" aria-label="السورة" style="margin-top:6px">')]:
    if s.count(old)==1: s=s.replace(old,new)
if "/*ryh-css*/" not in s:
    s=s.replace("</head>","<style>/*ryh-css*/html,body{overflow-x:clip}</style>\n</head>",1)

open(p, "w", encoding="utf-8").write(s)
print("ok")
