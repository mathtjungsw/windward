// Display-only helpers. Nothing here changes the navigation mask or a save.
export function createQualityMonitor(onStep=()=>{}){
 let level=0,start=null,count=0,slow=0;
 return {
   get level(){return level;},
   sample(now,running=true){
     if(level>=2)return level;
     if(!running){start=null;count=slow=0;return level;}
     if(start===null){start=now;return level;}
     count++;
     if(now-start>=3000){
       slow=count*1000/(now-start)<25?slow+1:0;
       start=now;count=0;
       if(slow>=2){slow=0;onStep(++level);}
     }
     return level;
   }
 };
}

export function createTrail(layer,project){
 let points=[],lastUpdate=-Infinity,kind=null,active=false;
 function clear(){
   if(active){layer.removeAttribute('points');active=false;}
   points.length=0;kind=null;lastUpdate=-Infinity;
 }
 function sample(now,mode,point){
   if(!mode||!point){clear();return;}
   if(kind!==mode)clear();
   if(now-lastUpdate<155)return;
   lastUpdate=now;kind=mode;
   const [x,y]=project(point);
   while(points.length&&now-points[0].at>4000)points.shift();
   let last=points.at(-1);
   if(last&&(Math.abs(x-last.x)>20||Math.abs(y-last.y)>20)){points.length=0;last=null;}
   if(!last||Math.abs(x-last.x)+Math.abs(y-last.y)>.001){
     points.push({x,y,at:now});
     if(points.length>20)points.shift();
   }
   if(points.length<2){if(active)layer.removeAttribute('points');active=false;return;}
   layer.setAttribute('points',points.map(p=>p.x.toFixed(4)+','+p.y.toFixed(4)).join(' '));
   layer.setAttribute('opacity',(.62*Math.max(0,1-(now-points.at(-1).at)/3500)).toFixed(2));
   layer.setAttribute('stroke',mode==='sea'?'#fffdf1':'#986133');
   active=true;
 }
 return {sample,clear};
}

const soil=[['#f1dbab','#efce95','#f0d3a0'],['#bad6aa','#a3c396','#aace9d'],['#e1e7bf','#d9e4b5','#d4deb1'],['#d4dbc1','#d0d8bb','#becfae']];
export function litCellColor(kind,x,y,terrain,near){
 const n=Math.abs((x*733^y*997) % 3);
 if(!kind){
   if(near&&(terrain.kind(x-1,y)===1||terrain.kind(x+1,y)===1||terrain.kind(x,y-1)===1||terrain.kind(x,y+1)===1))return '#abdcd6';
   return '#93c4d3';
 }
 if(kind===2)return '#538fa9';
 if(kind===3)return ['#a5825b','#bf9d75','#c9a47b'][n];
 if(kind===4)return '#84becd';
 const [lon,lat]=terrain.geo([x,y]);
 const dry=lat>=15&&lat<=34&&lon>-18&&lon<68||lat<-18&&lat>-34&&lon>112&&lon<145||lat<-15&&lat>-32&&lon>-74&&lon<-67;
 return soil[dry?0:Math.abs(lat)<14?1:Math.abs(lat)<54?2:3][n];
}

export function dockMark(level){
 const n=Math.max(0,Math.min(Math.trunc(level),4));
 return n?'M-7 9h14M-5 7v4M5 7v4'+Array.from({length:n},(_,i)=>'M'+(-3*(n-1)+i*6)+' -7v-4l2 -2 2 2v4z').join(''):'';
}
