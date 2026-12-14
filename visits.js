/* Anonymous visitor counts via GoatCounter: no cookies, no names. Off until visit-stats in index.html holds a GoatCounter site code.
   Reports three things, each at most once per visit: "/" (came to the site), "played" (started a game), "opened-shared-link".
   To leave your own visits out, open the site once with #dontcountme on the end of the address (#countme undoes it). */
var VISITS=(function(){
  var m=document.querySelector('meta[name=visit-stats]'),code=m&&/^[a-z0-9-]+$/.test(m.content)?m.content:'',sent={};
  try{if(location.hash==='#dontcountme')localStorage.setItem('dontcount','1');if(location.hash==='#countme')localStorage.removeItem('dontcount')}catch(e){}
  function skip(){if(!code||/^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname)||navigator.webdriver)return true;try{return localStorage.getItem('dontcount')==='1'}catch(e){return false}}
  function send(path,title,event){
    if(sent[path]||skip())return;sent[path]=1;
    var ref='';try{if(document.referrer&&new URL(document.referrer).hostname!==location.hostname)ref=document.referrer}catch(e){}
    var q='?p='+encodeURIComponent(path)+'&t='+encodeURIComponent(title)+(event?'&e=true':'')+(ref?'&r='+encodeURIComponent(ref):'')+'&s='+screen.width+'&b=0&rnd='+Math.random().toString(36).slice(2,7);
    try{navigator.sendBeacon('https://'+code+'.goatcounter.com/count'+q)}catch(e){/* never get in the way of the game */}
  }
  send('/','Any Era Football',false);
  return{played:function(){send('played','Played a game',true)},shared:function(){send('opened-shared-link','Opened a shared link',true)}};
})();
