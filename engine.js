/* Play-by-play college football simulator. Pure and seeded: same teams + same seed = same game, on every phone. */
(function(root){
'use strict';
var clamp=function(x,a,b){return x<a?a:x>b?b:x};
function rng(s){s>>>=0;return function(){s=(s+0x6D2B79F5)>>>0;var t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
function hash(str){var h=2166136261;for(var i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);h^=h>>>16;return h>>>0}
function cdf(x){var t=1/(1+.2316419*Math.abs(x)),d=.3989423*Math.exp(-x*x/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return x>0?1-p:p}
/* expected points for the offence, by yards to goal / down / distance */
function ep(yl,down,dist){var b=yl<=10?6.1-.16*yl:4.75-.056*(yl-10);if(yl>90)b-=.06*(yl-90);
  return b-(down===2?.35+.055*(dist-7):down===3?.95+.085*(dist-6):down===4?2.1:0)}
var KO=ep(75,1,10);
var PR=[[1905,.03],[1912,.12],[1930,.19],[1945,.25],[1955,.27],[1968,.38],[1975,.31],[1985,.43],[2000,.46],[2010,.47],[2026,.48]];
var TOV=[[1930,1.75],[1955,1.7],[1975,1.65],[1985,1.4],[2000,1.2],[2015,1],[2026,.88]];
function lerp(t,y){if(y<=t[0][0])return t[0][1];for(var i=1;i<t.length;i++)if(y<=t[i][0]){var a=t[i-1],b=t[i];return a[1]+(b[1]-a[1])*(y-a[0])/(b[0]-a[0])}return t[t.length-1][1]}

/* turn two season records into a matchup the simulator can play */
function setup(A,B,opt){
  opt=opt||{};var env=clamp((A.e+B.e)/2,18,28),hf=opt.venue==='a'?1.3:opt.venue==='b'?-1.3:0,adv=0;
  if(opt.mode==='time'){var g=A.year-B.year;adv=(g>0?1:-1)*Math.min(34,Math.abs(g)*.42)}
  var lin=function(x){return x>9?x:9*Math.exp((x-9)/9)};            // scores flatten out near zero
  var target=[lin(env+.93*(A.o-B.d)+hf+adv/2),lin(env+.93*(B.o-A.d)-hf-adv/2)];
  var T=[A,B].map(function(t,i){var u=i?A:B,z=t.z||[],w=u.z||[],pass=z[0]||0,run=z.length>1?z[1]:0;
    var tilt=z.length||w.length?.16*((pass+(w[2]||0)*-1)-(run-(w[3]||0))):0;
    var pr=t.pr!=null?t.pr:clamp(lerp(PR,t.year)+(t.pz||0)*.06,.02,.68);
    var to=lerp(TOV,t.year)*Math.exp(-.13*(z[4]||0)+.1*(w[5]||0));
    return{tilt:clamp(tilt,-.5,.5),pr:pr,to:to,kick:t.year<1960?-9:t.year<1985?-3:0,e:0}});
  var m={T:T,target:target,adv:adv,env:env,sd:15};
  var f=[0,0];T.forEach(function(t,i){t.e=clamp((target[i]-24)/13,-2.6,2.6)});
  for(var k=0;k<5;k++){var n=k<2?120:300;f=[0,0];for(var j=0;j<n;j++){var r=play(m,rng(hash('c'+k+'_'+j)),null);f[0]+=r.s[0]/n;f[1]+=r.s[1]/n}
    T.forEach(function(t,i){t.e=Math.round(clamp(t.e+(target[i]-f[i])/15*(k<2?1:.8),-3.6,3.6)*1000)/1000})}
  return m}

function blank(){return{plays:0,att:0,cmp:0,py:0,ptd:0,int:0,sk:0,skY:0,ra:0,ry:0,rtd:0,fl:0,fd:0,td3:0,tda:0,fd4:0,fda:0,pen:0,penY:0,top:0,big:0,rz:0,rzTD:0,pot:0,drives:0,start:0,punts:0,puntY:0,fgm:0,fga:0,long:0,q:[0,0,0,0]}}

function play(m,R,rec){
  var T=m.T,s=[0,0],clock=3600,half=1,off=R()<.5?0:1,first=off,q2=1,yl,down,dist,ot=0,opened=null;
  var S=rec?[blank(),blank()]:null,X=rec?{pass:0,run:0,to:0,st:0,pen:0}:null,drive=null,afterTO=false,F=rec&&rec.flavor;
  var N=function(){return Math.sqrt(-2*Math.log(1-R()))*Math.cos(6.283185307*R())};
  var E=function(mean){return -Math.log(1-R())*mean};
  var qtr=function(){return ot?5:clock>2700?1:clock>1800?2:clock>900?3:4};
  function wp(){var t=ot?0:clock/3600,d=s[0]-s[1]+(rec.mu||0)*t+(down?(off?-1:1)*ep(yl,down,dist)*.8:0);return clamp(cdf(d/(m.sd*Math.sqrt(t)+.9)),.002,.998)}
  function log(k){if(rec)rec.wp.push([ot?3600+ot*120:3600-clock,Math.round(wp()*1000)/1000,s[0],s[1],k||0])}
  function credit(cat,o,v){if(X)X[cat]+=(o?-1:1)*v}
  function score(o,p,how,cat){var q=qtr();s[o]+=p;if(S){while(S[0].q.length<q){S[0].q.push(0);S[1].q.push(0)}S[o].q[q-1]+=p;if(drive&&drive.to&&drive.o===o)S[o].pot+=p;
    rec.scores.push({o:o,p:p,how:how,q:q,t:ot?0:clock%900===0&&clock<3600?900:clock%900,s:[s[0],s[1]],drive:drive&&drive.o===o?{n:drive.n,y:drive.y,t:drive.clk-clock,to:drive.to}:null,ot:ot})}}
  function start(o,y,to){endDrive();off=o;yl=clamp(Math.round(y),1,99);down=1;dist=Math.min(10,yl);drive={o:o,n:0,y:0,clk:clock,yl0:yl,to:!!to,q:qtr(),rz:yl<=20};
    if(S){S[o].drives++;S[o].start+=yl;if(yl<=20)S[o].rz++}log()}
  function endDrive(res){if(drive&&!drive.done){drive.done=1;drive.res=drive.res||res||'End of half';drive.tEnd=clock;if(rec)rec.drives.push(drive)}}
  function kickoff(to){ // "to" receives
    if(ot)return;if(R()<.004){if(S)S[to].top+=0;drive=null;clock=Math.max(half===1?1800:0,clock-13);credit('st',to,7-2*KO);score(to,7,{k:'kr',pl:F?F(to,'wr'):''});log(1);return kickoff(1-to)}
    var y=R()<.55?75:clamp(Math.round(74+N()*7-E(3)+3),40,96);credit('st',to,ep(y,1,10)-KO);start(to,y)}
  function tryAfter(o,how){var d=s[o]-s[1-o]+6,late=qtr()>=4||ot,two=(late&&(d===-2||d===-5||d===1||d===5||d===-10||d===-13))||ot>=2,x;
    if(two){x=R()<clamp(.45+.06*T[o].e,.25,.65)?2:0;how.x=x?'2-pt good':'2-pt no good'}else{x=R()<.965+T[o].kick*.008?1:0;how.x=x?'':'kick no good'}
    return 6+x}
  function td(o,how,cat,epb,byDef){how.yl=yl;if(drive&&drive.o===o)drive.res='Touchdown';else if(drive)drive.res='Turnover';var p=tryAfter(o,how);if(X){if(byDef)credit(cat,o,p-KO+epb);else credit(cat,o,p-KO-epb)}
    if(S&&drive&&drive.o===o&&drive.rz)S[o].rzTD++;score(o,p,how);endDrive();down=0;log(1);if(!ot)kickoff(1-o)}
  function turnover(kind,spot,epb,o){ // spot = yards to goal for NEW offence
    if(drive)drive.res=kind==='int'?'Interception':kind==='fum'?'Fumble':'Turnover on downs';
    var d=1-o,ret=kind!=='downs'&&R()<(kind==='int'?.085:.05);
    if(ret){if(rec)rec.tos.push({o:o,kind:kind,q:qtr(),td:1});return td(d,{k:kind==='int'?'int':'fum',pl:''},'to',epb,true)}
    spot=clamp(Math.round(spot),1,99);credit(kind==='downs'?'run':'to',o,-ep(spot,1,10)-epb);if(rec&&kind!=='downs')rec.tos.push({o:o,kind:kind,q:qtr()});
    start(d,spot,kind!=='downs')}
  function tick(sec){var f=half===1?1800:0,c=Math.max(f,clock-sec);if(S)S[off].top+=clock-c;clock=c}
  function snap(){
    var o=off,t=T[o],d=1-o,epb=ep(yl,down,dist),diff=s[o]-s[d],left=clock-(half===1?1800:0),q=qtr(),end=!ot&&left<120&&(half===1||diff<=0)&&yl<85,hurry=!ot&&((half===2&&diff<0&&clock<420&&diff>-25)||end),fgd=yl+17;
    var fg=.0;fg=1/(1+Math.exp(-(6.0+t.kick*.14-fgd*(.108-t.kick*.003))));
    // clock kill
    if(!ot&&half===2&&diff>0&&clock<=40*(4-down)+6&&clock<125){if(S){S[o].ra++;S[o].ry-=1;S[o].plays++}if(drive){drive.n++;drive.res='Ran out the clock'}tick(40);yl=Math.min(99,yl+1);down++;if(down>4)clock=0;return}
    // fourth down / last-second kicks
    var lastKick=!ot&&left<14&&down<4&&yl<=40&&!(half===2&&diff<-3)&&!(half===2&&diff>0);
    if(down===4||lastKick){
      var go=lastKick?false:ot?(diff<-3||(diff<0&&false)):(q===4&&diff<0&&((diff<-8&&clock<480)||(diff<-3&&clock<200)||(clock<130&&fg<.35)))||(dist<=2&&yl<60&&yl>2&&R()<.42)||(yl<=2&&R()<.5)||(yl<45&&fg<.55&&dist<=6&&R()<.65);
      if(!go){if(fg>.5||(lastKick)||(ot)||(q===4&&clock<60&&diff<0&&diff>=-3)){
          if(S)S[o].fga++;if(drive)drive.n++;tick(5);
          if(R()<fg){if(S)S[o].fgm++;credit('st',o,3-KO-epb);if(drive)drive.res='Field goal';score(o,3,{k:'fg',d:fgd});endDrive();down=0;log(1);if(!ot)kickoff(d);return}
          var sp=ot?25:100-Math.min(yl+7,80);credit('st',o,-ep(sp,1,10)-epb);if(drive)drive.res='Missed field goal';if(rec)rec.miss.push({o:o,d:fgd,q:q,diff:diff,clock:clock});start(d,sp);return}
        // punt
        var dst=clamp(41+N()*8-E(4),15,68),land=yl-dst,ny=land<=0?80:100-land;tick(9);if(S){S[o].punts++;S[o].puntY+=Math.round(yl-(100-ny))}
        if(drive){drive.n++;drive.res='Punt'}
        if(R()<.008){if(drive)drive.res='Punt';endDrive();return td(d,{k:'pr',pl:F?F(d,'wr'):''},'st',epb,true)}
        credit('st',o,-ep(ny,1,10)-epb);start(d,ny);return}}
    // penalties
    if(R()<.07){var dp=R()<.42,yd=dp?(R()<.5?5:15):(R()<.6?5:10);if(dp){yd=Math.min(yd,Math.floor(yl/2))}else yd=Math.min(yd,Math.floor((100-yl)/2));
      if(yd>0){if(S){var pz=S[dp?d:o];pz.pen++;pz.penY+=yd}yl+=dp?-yd:yd;dist+=dp?-yd:yd;if(dp&&(yd>=10||dist<=0)){down=1;dist=Math.min(10,yl);if(S)S[o].fd++}dist=Math.min(dist,yl);credit('pen',o,ep(yl,down,dist)-epb);tick(4);return}}
    // choose a play
    var pr=t.pr+(down===3?(dist>=6?.3:dist<=2?-.2:.08):down===2?(dist>=9?.06:dist<=3?-.12:0):down===4?.05:-.05);
    if(t.pr<.1)pr=t.pr+(hurry?.05:0);else if(hurry)pr+=.32;else if(half===2&&diff>0)pr-=(clock<900?.14:.04)*(diff>8?1.3:1);else if(half===2&&diff<-13)pr+=.12;
    var pass=R()<clamp(pr,.005,.93),mom=t.e,sec,y=0,r,third=down===3,fourth=down===4,old=yl,pl=null,pl2=null,res='';
    if(S){S[o].plays++;if(third)S[o].tda++;if(fourth)S[o].fda++}if(drive)drive.n++;
    if(pass){var e=mom+t.tilt*(1-t.pr);r=R();var sk=.062*Math.exp(-.33*e)+(down===3&&dist>7?.015:0),it=.026*t.to*Math.exp(-.26*e);
      if(F)pl=F(o,'qb');
      if(r<sk){y=-Math.round(3+E(4));if(yl-y>=100){y=yl-100}if(S){S[o].sk++;S[o].skY-=y;S[o].ra++;S[o].ry+=y}sec=hurry?18:31;
        if(R()<.09*t.to){yl-=y;tick(sec);if(S)S[o].fl++;credit('pass',o,0);return turnover('fum',100-yl,epb,o)}}
      else if(r<sk+it){if(S){S[o].att++;S[o].int++}if(F)rec.stat(o,pl,'int',0);var air=clamp(Math.round(10+E(9)-3),0,yl+8),sp2=100-(yl-air);tick(7);if(sp2>=100)sp2=80;sp2=clamp(sp2-Math.round(E(7)),1,99);return turnover('int',sp2,epb,o)}
      else{if(S)S[o].att++;var cp=clamp(.612+.055*e-(dist>9?.02:0)-(yl<12?.03:0)-(t.to>1.3?.06:0),.25,.82);
        if(R()<cp){var mean=12.6*(1+.12*e)*(t.to>1.3?1.12:1);y=Math.round(-1.5-Math.log((1-R())*(1-R()))*mean*.56);if(R()<.035*Math.exp(.3*e))y+=Math.round(8+E(22));y=Math.min(y,yl);if(F)pl2=F(o,'wr');
          if(S){S[o].cmp++;S[o].py+=y;if(y>=20)S[o].big++}if(F){rec.stat(o,pl,'pass',y,y>=yl);rec.stat(o,pl2,'rec',y,y>=yl)}sec=hurry?16:29;res='c'}
        else{sec=6;if(F)rec.stat(o,pl,'inc',0)}}
    }else{var e2=mom-t.tilt*t.pr;if(F)pl=F(o,'run');y=3.35+.72*e2+N()*2.6;if(R()<.17*Math.exp(.24*e2))y+=E(8);if(R()<.018*Math.exp(.4*e2))y+=8+E(24);
      if(yl<=3)y=y*.8+.5;y=Math.round(y);y=clamp(y,Math.max(-6,yl-100),yl);if(S){S[o].ra++;S[o].ry+=y;if(y>=20)S[o].big++}if(F)rec.stat(o,pl,'rush',y,y>=yl);sec=hurry?18:(half===2&&diff>0&&clock<600?38:31);
      if(y<yl&&R()<.0085*t.to){yl-=y;tick(sec);if(S)S[o].fl++;return turnover('fum',100-yl,epb,o)}}
    yl-=y;dist-=y;if(S&&y>S[o].long)S[o].long=y;if(drive)drive.y+=y;tick(sec);var cat=pass?'pass':'run';
    if(S&&yl<=20&&yl>0&&drive&&!drive.rz){drive.rz=true;S[o].rz++}
    if(yl<=0){if(S){S[o].fd++;if(third)S[o].td3++;if(fourth)S[o].fd4++;if(pass)S[o].ptd++;else S[o].rtd++;if(drive&&!drive.rz&&0){}}yl=0;return td(o,{k:pass?'pass':'run',y:y,pl:pl,pl2:pl2},cat,epb)}
    if(yl>=100){credit(cat,o,-2-KO-epb);if(drive)drive.res='Safety';score(d,2,{k:'saf'});endDrive();down=0;log(1);if(!ot)start(d,65);return}
    if(dist<=0){if(S){S[o].fd++;if(third)S[o].td3++;if(fourth)S[o].fd4++}down=1;dist=Math.min(10,yl)}
    else{down++;if(down>4){yl=Math.round(yl);if(drive)drive.y+=0;credit(cat,o,-ep(100-yl,1,10)-epb);return turnover2(100-yl,o)}}
    credit(cat,o,ep(yl,down,dist)-epb);if(rec&&(y>=25||y<=-8))log();
    function turnover2(sp,oo){if(drive)drive.res='Turnover on downs';start(1-oo,sp)}
  }
  kickoff(off);var guard=0;
  while(clock>1800&&guard++<400)snap();
  endDrive();half=2;clock=1800;drive=null;if(rec)rec.halfScore=[s[0],s[1]];
  kickoff(1-first);while(clock>0&&guard++<800)snap();endDrive('End of game');
  while(s[0]===s[1]&&ot<12){ot++;down=0;var f0=ot%2;for(var i=0;i<2;i++){var o=i?1-f0:f0,d0=s[o];
      if(ot>=3){if(R()<clamp(.44+.06*T[o].e,.2,.7)){drive=null;score(o,2,{k:'2pt'})}}
      else{drive=null;start(o,25);var mine=drive,lim=0;while(drive===mine&&!mine.done&&off===o&&lim++<40)snap();if(drive!==mine){drive=null}
        if(rec&&!mine.done){mine.done=1;rec.drives.push(mine)}
        if(rec&&rec.drives.length&&S){/* opponent "start" after a miss is not a real drive */}}
      if(s[1-f0]>s[f0]&&i===0)break;}}
  if(s[0]===s[1])s[0]+=2;
  down=0;if(rec){rec.wp.push([3600+ot*120,s[0]>s[1]?1:0,s[0],s[1],1]);rec.S=S;rec.X=X}
  return{s:s,ot:ot}}

/* who touches the ball */
function roster(t){var q=t.qb,p={qb:q?q[0]:'Quarterback',run:[],wr:[]},tot=0,known=!!(t.rb&&t.rb.length);
  if(known){t.rb.forEach(function(r){p.run.push([r[0],r[1]]);tot+=r[1]});p.run.push(['Other backs',tot*.22]);p.run.push([p.qb,tot*.12])}
  else p.run=[['Lead back',50],['Second back',27],['Other backs',13],[p.qb,10]];
  tot=0;if(t.wr&&t.wr.length){t.wr.forEach(function(r){p.wr.push([r[0],r[1]]);tot+=r[1]});p.wr.push(['Other receivers',tot*.6])}
  else p.wr=[['Top receiver',42],['Second receiver',27],['Other receivers',31]];
  return p}
function pick(R,l){var t=0,i;for(i=0;i<l.length;i++)t+=l[i][1];var x=R()*t;for(i=0;i<l.length;i++){x-=l[i][1];if(x<=0)return l[i][0]}return l[0][0]}

function simulate(A,B,seed,opt){
  var m=setup(A,B,opt),n=1000,w=0,sum=[0,0],ma=[],i,r,tot=[];
  for(i=0;i<n;i++){r=play(m,rng(hash('k'+i)),null);var d=r.s[0]-r.s[1];if(d>0)w++;sum[0]+=r.s[0];sum[1]+=r.s[1];ma.push(d)}
  var mu=(sum[0]-sum[1])/n,v=0;ma.forEach(function(d){v+=(d-mu)*(d-mu)});m.sd=Math.sqrt(v/n);
  var key=hash(A.id+A.year+'|'+B.id+B.year+'|'+seed),fr=rng(key^0x5bd1e995),P=[roster(A),roster(B)],box=[{},{}];
  var rec={wp:[],scores:[],drives:[],tos:[],miss:[],mu:mu,flavor:function(o,k){return k==='qb'?P[o].qb:pick(fr,k==='run'?P[o].run:P[o].wr)},
    stat:function(o,pl,k,y,td){var b=box[o][pl]||(box[o][pl]={n:pl,c:0,a:0,py:0,ptd:0,i:0,ra:0,ry:0,rtd:0,rc:0,rcy:0,rctd:0});
      if(k==='pass'){b.c++;b.a++;b.py+=y;if(td)b.ptd++}else if(k==='inc')b.a++;else if(k==='int'){b.a++;b.i++}else if(k==='rush'){b.ra++;b.ry+=y;if(td)b.rtd++}else if(k==='rec'){b.rc++;b.rcy+=y;if(td)b.rctd++}}};
  r=play(m,rng(key),rec);var g=r.s[0]-r.s[1];
  var asBig=ma.filter(function(d){return g>0?d>=g:d<=g}).length/n;
  return{score:r.s,ot:r.ot,rec:rec,S:rec.S,X:rec.X,box:box,win:w/n,avg:[sum[0]/n,sum[1]/n],sd:m.sd,asBig:asBig,m:m,margins:ma,n:n}}
root.CFB={simulate:simulate,setup:setup,play:play,rng:rng,hash:hash,version:1};
})(typeof window!=='undefined'?window:globalThis);
