/* Turns a simulated game into plain-English reasons. Every number quoted comes from the game or the real season. */
(function(root){
'use strict';
var f1=function(x){return(Math.round(x*10)/10).toFixed(1)},pl=function(n,w,p){return n+' '+(n===1?w:p||w+'s')};
function pctl(z){var t=1/(1+.2316419*Math.abs(z)),d=.3989423*Math.exp(-z*z/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return Math.min(99,Math.max(1,Math.round(100*(z>0?1-p:p))))}
function why(g,A,B){
  var T=[A,B],S=g.S,same=A.id===B.id,nm=T.map(function(t){return same?t.year+' '+t.name:t.name}),full=T.map(function(t){return t.year+' '+t.name});
  var W=g.score[0]>g.score[1]?0:1,L=1-W,mg=g.score[W]-g.score[L],out=[],X=g.X;
  var ypa=function(i){return S[i].att?S[i].py/S[i].att:0},ypc=function(i){return S[i].ra?S[i].ry/S[i].ra:0};
  var off=function(i,k){var z=T[i].z;return z&&z.length>k?z[k]:null};
  function context(w,l,ok,dk,what,dwhat){ // why this should (or should not) have happened
    var o=off(w,ok),d=off(l,dk),r=[];
    if(o!=null&&o>.5)r.push('The real '+full[w]+' '+what+' was better than '+pctl(o)+'% of teams that season.');
    if(d!=null&&d<-.2)r.push(full[l]+' really did struggle here: its '+dwhat+' beat only '+pctl(d)+'% of teams.');
    if(!r.length&&d!=null&&d>.8)r.push('That was not the script: the real '+full[l]+' '+dwhat+' was better than '+pctl(d)+'% of teams.');
    if(!r.length&&o!=null&&o<-.3)r.push('That was a surprise: the real '+full[w]+' '+what+' beat only '+pctl(o)+'% of teams.');
    return r.length?' '+r.slice(0,2).join(' '):''}
  function add(v,title,body){var w=v>0?0:1;out.push({w:w,pts:Math.abs(v),title:title(w,1-w),body:body(w,1-w)})}
  if(Math.abs(X.pass)>=2)add(X.pass,function(w){return nm[w]+' won through the air'},function(w,l){
    var t=nm[w]+' gained '+S[w].py+' passing yards at '+f1(ypa(w))+' per throw. '+nm[l]+' managed '+S[l].py+' at '+f1(ypa(l))+'.';
    if(ypa(w)<=ypa(l))t=nm[w]+' got more value from its '+pl(S[w].att,'throw')+' ('+S[w].py+' yards, '+pl(S[w].ptd,'touchdown')+'), because the gains came on downs that mattered.';
    if(S[l].sk>=4)t+=' It also sacked '+nm[l]+' '+S[l].sk+' times.';return t+context(w,l,0,2,'passing game','pass defense')});
  if(Math.abs(X.run)>=2)add(X.run,function(w){return nm[w]+' won on the ground'},function(w,l){
    var t=ypc(w)>ypc(l)?nm[w]+' ran '+S[w].ra+' times for '+S[w].ry+' yards, '+f1(ypc(w))+' a carry. '+nm[l]+' got '+f1(ypc(l))+' a carry.':nm[w]+' ran for '+S[w].ry+' yards and kept getting them when it counted, while '+nm[l]+' stalled on key downs.';
    return t+context(w,l,1,3,'running game','run defense')});
  var gv=[S[0].int+S[0].fl,S[1].int+S[1].fl];
  if(Math.abs(X.to)>=2)add(X.to,function(w,l){return nm[l]+' paid for its turnovers'},function(w,l){
    var t=nm[l]+' gave the ball away '+(gv[l]===1?'once':gv[l]===2?'twice':gv[l]+' times')+' ('+pl(S[l].int,'interception')+', '+pl(S[l].fl,'lost fumble')+'). '+nm[w]+(gv[w]?' lost it '+(gv[w]===1?'once':gv[w]===2?'twice':gv[w]+' times')+'.':' never turned it over.');
    var td=g.rec.tos.filter(function(x){return x.o===l&&x.td}).length;if(td)t+=' '+(td===1?'One was':td+' were')+' returned for a touchdown.';if(S[w].pot)t+=' '+nm[w]+' scored '+S[w].pot+' points on drives that started with a takeaway.';return t});
  if(Math.abs(X.st)>=2)add(X.st,function(w){return nm[w]+' won the kicking game'},function(w,l){
    var t=[],ret=g.rec.scores.filter(function(s){return s.o===w&&(s.how.k==='kr'||s.how.k==='pr')});if(ret.length)t.push(nm[w]+' returned a '+(ret[0].how.k==='kr'?'kickoff':'punt')+' for a touchdown.');
    if(S[w].fgm>S[l].fgm||S[l].fga-S[l].fgm>S[w].fga-S[w].fgm)t.push(nm[w]+' made '+S[w].fgm+' of '+S[w].fga+' field goals; '+nm[l]+' made '+S[l].fgm+' of '+S[l].fga+'.');
    if(S[w].punts&&S[l].punts)t.push('Punts netted '+f1(S[w].puntY/S[w].punts)+' yards for '+nm[w]+' and '+f1(S[l].puntY/S[l].punts)+' for '+nm[l]+'.');var ds=function(i){return Math.round(100-S[i].start/Math.max(1,S[i].drives))};if(ds(w)>ds(l)||!t.length)t.push(nm[w]+' started its average drive at its own '+ds(w)+', '+nm[l]+' at its own '+ds(l)+'.');return t.join(' ')});
  if(Math.abs(X.pen)>=2)add(X.pen,function(w,l){return'Flags hurt '+nm[l]},function(w,l){return nm[l]+' was penalized '+pl(S[l].pen,'time')+' for '+S[l].penY+' yards, against '+S[w].pen+' for '+S[w].penY+' on '+nm[w]+'. When they came mattered as much as how many.'});
  out.sort(function(a,b){return(b.w===W)-(a.w===W)||b.pts-a.pts});
  var lead=out.filter(function(x){return x.w===W}),con=out.filter(function(x){return x.w===L});con.forEach(function(c){c.con=1});
  // going in
  var net=T.map(function(t){return t.o+t.d}),fav=g.win>=.5?0:1,gap=Math.abs(g.avg[0]-g.avg[1]),pw=Math.round(100*(W?1-g.win:g.win)),pre;
  if(Math.max(g.win,1-g.win)<.55)pre={title:'It was a coin flip going in',body:(g.m.adv?'With the gap in eras included':'Judged against their own seasons')+', these two are almost even. Over 1,000 games the average score is '+Math.round(g.avg[0])+'–'+Math.round(g.avg[1])+', so a few plays decide it.'};
  else if(fav===W)pre={title:nm[W]+' was the better team',body:'It rated No. '+T[W].k+' of '+T[W].n+' teams in '+T[W].year+', and '+nm[L]+' rated No. '+T[L].k+' of '+T[L].n+' in '+T[L].year+'. '+nm[W]+' wins this matchup '+pw+'% of the time, by about '+Math.max(1,Math.round(gap))+' points on average.'};
  else pre={title:'This was an upset',body:nm[L]+' rated higher coming in and wins this matchup '+(100-pw)+'% of the time. '+nm[W]+' pulled off the '+pw+'% result.'};
  if(g.m.adv)pre.body+=' The newer team got a '+Math.round(Math.abs(g.m.adv))+'-point edge for modern size and speed.';
  // biggest swing
  var wp=g.rec.wp,best=null;for(var i=1;i<wp.length;i++){if(wp[i][2]!==wp[i-1][2]||wp[i][3]!==wp[i-1][3]){var d=wp[i][1]-wp[i-1][1];if((W===0?d:-d)>(best?best.d:0))best={d:W===0?d:-d,e:wp[i],p:wp[i-1]}}}
  var turn=null;if(best){var sc=g.rec.scores.filter(function(s){return s.s[0]===best.e[2]&&s.s[1]===best.e[3]})[0];if(sc&&best.d>.06)turn={w:W,title:'The turning point',body:describe(sc,nm,1)+' '+(sc.ot?'in overtime':clock(sc))+' took '+nm[W]+' from '+Math.round(100*(W?1-best.p[1]:best.p[1]))+'% to '+Math.round(100*(W?1-best.e[1]:best.e[1]))+'% to win.',e:best.e,d:best.d}}
  var low=1;wp.forEach(function(p){low=Math.min(low,W?1-p[1]:p[1])});
  var sc=g.score[W]+'–'+g.score[L],top=lead[0],h;
  if(g.ot)h=nm[W]+' wins it in '+(g.ot>1?g.ot+' overtimes':'overtime')+', '+sc;else if(low<.15&&mg<=14)h=nm[W]+' storms back to win, '+sc;else if(mg<=3)h=nm[W]+' survives, '+sc;else if(mg>=28)h=nm[W]+' wins in a rout, '+sc;else if(fav!==W&&pw<40)h=nm[W]+' pulls the upset, '+sc;else h=nm[W]+' beats '+nm[L]+', '+sc;
  var cat={air:'the passing game',ground:'the running game',turnovers:'turnovers',kicking:'the kicking game',Flags:'penalties'},ck=top&&Object.keys(cat).filter(function(k){return top.title.indexOf(k)>=0})[0];
  var lede=top?'The biggest reason: '+(ck?cat[ck]:'execution')+', worth about '+Math.round(top.pts)+' points to '+nm[W]+'.':'Nothing separated them by much. '+nm[W]+' simply made one more play.';
  return{W:W,L:L,nm:nm,full:full,pre:pre,lead:lead,con:con,turn:turn,head:h,lede:lede,pw:pw,low:low}}
function clock(s){var t=Math.round(s.t);return'with '+Math.floor(t/60)+':'+('0'+t%60).slice(-2)+' left in '+(s.q===1?'the 1st':s.q===2?'the 2nd':s.q===3?'the 3rd':'the 4th')}
function describe(s,nm,sentence){var h=s.how,x;switch(h.k){case'pass':x=h.y+'-yard touchdown pass'+(h.pl&&!/^(Quarterback)$/.test(h.pl)?', '+h.pl+' to '+(/^Other/.test(h.pl2)?'an open receiver':/ receiver$/.test(h.pl2)?'the '+h.pl2.toLowerCase():h.pl2):'');break;case'run':x=h.y+'-yard touchdown run'+(/^(Lead|Second|Other|Quarterback)/.test(h.pl)?'':' by '+h.pl);break;case'fg':x=h.d+'-yard field goal';break;case'int':x='interception return for a touchdown';break;case'fum':x='fumble return for a touchdown';break;case'kr':x='kickoff return for a touchdown';break;case'pr':x='punt return for a touchdown';break;case'saf':x='safety';break;default:x='two-point play'}
  var art=/^(8|11|18|8\d)-/.test(x)||/^int/.test(x)?'An ':'A ';return sentence?art+x:x.charAt(0).toUpperCase()+x.slice(1)+(h.x?' ('+h.x+')':'')}
root.WHY={why:why,describe:describe,pctl:pctl,clock:clock};
})(typeof window!=='undefined'?window:globalThis);
