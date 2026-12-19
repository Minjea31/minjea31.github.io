(()=>{
 const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
 const prune=document.querySelector('#prune'),bits=document.querySelector('#bits');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let w,h,t=0,px=.5,py=.5,tx=.5,ty=.5,hover=0,target=0,visible=true,frame=0;
 const {sin,cos,exp,PI}=Math;
 function resize(){
  w=canvas.clientWidth;h=canvas.clientHeight;
  const ratio=Math.min(2,devicePixelRatio);
  canvas.width=w*ratio;canvas.height=h*ratio;ctx.setTransform(ratio,0,0,ratio,0,0);paint();
 }
 const dot=(x,y,r)=>{ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fill()};
 function draw(){
  const dark=document.documentElement.classList.contains('dark');
  const ink=dark?'#eff2f7':'#181e26',fire=dark?'#ff814d':'#ff541b';
  ctx.clearRect(0,0,w,h);
  ctx.fillStyle=dark?'#35383c':'#dcdedc';
  for(let i=12;i<w;i+=17)for(let j=12;j<h;j+=17)dot(i,j,.75);
  const level=2**Number(bits.value)-1,amount=Number(prune.value)/100;
  const scale=w/700;
  ctx.save();ctx.scale(scale,h/400);
  const rows=49,cols=106,prev=[];
  for(let j=0;j<=rows;j++){
   let last=null;
   for(let i=0;i<=cols;i++){
    const u=i/cols,v=j/rows,z=v-.5;
    const x=68+565*u+116*z;
    const k=((i*317+j*101+13)**2%10007)%997;
    const a=2*PI*(u*1.34-z*.43)+t;
    const y0=201+157*z;
    
    let val=.53*sin(a-.78)+.19*sin(9*v+4*u+t*.7)+.2*cos(13*u-5*v-t*.55);
    const dist=((x-px*700)/102)**2+((y0-137*val-py*400)/100)**2;
    val+=hover*.48*exp(-dist)*cos(2*dist-t);
    val=Math.max(-1,Math.min(1,val));
    const mix=Math.min(1,Math.max(0,(u-.39)*5));
    const quant=2*Math.round((val+1)*level/2)/level-1;
    const y=y0-126*(val+(quant-val)*mix);
    const gone=(k/997)<amount;
    const orange=u>.52+.07*sin(v*6+t)+.027*cos(i*39+j*17);
    const color=orange?fire:ink;
    const point={x,y,gone};
    if(!gone){
     ctx.strokeStyle=color;ctx.lineWidth=.7;
     ctx.globalAlpha=orange?.36:.26;
     ctx.beginPath();
     for(const other of [last,prev[i]])if(other&&!other.gone){
      ctx.moveTo(x,y);ctx.lineTo(other.x,other.y);
     }
     ctx.stroke();
     ctx.globalAlpha=.63+.35*v;
     ctx.fillStyle=color;
     const size=(1.22+v*.72)*(1+hover*.67*exp(-dist));
     if(orange)ctx.fillRect(x-size,y-size,size*2,size*2);
     else dot(x,y,size);
    }else if(k%7===0){
     ctx.globalAlpha=.35;ctx.fillStyle=color;
     dot(x+sin(k)*22,y-38*cos(k*3+t),1.1);
    }
    last=point;prev[i]=point;
   }
  }
  ctx.restore();
 }
 function loop(now){
  frame=0;if(!visible)return;
  px+=(tx-px)*.13;py+=(ty-py)*.13;hover+=(target-hover)*.12;
  t=reduce.matches?0:sin(now*.00036)*.32;
  draw();
  if(!reduce.matches||Math.abs(target-hover)+Math.abs(px-tx)+Math.abs(py-ty)>.002)paint();
 }
 function paint(){if(!frame&&visible)frame=requestAnimationFrame(loop)}
 canvas.onpointermove=canvas.onpointerdown=e=>{
  const box=canvas.getBoundingClientRect();tx=(e.clientX-box.left)/w;ty=(e.clientY-box.top)/h;target=1;paint()
 };
 canvas.onpointerup=e=>{if(e.pointerType==='touch'){target=0;paint()}};
 canvas.onpointerleave=canvas.onpointercancel=()=>{target=0;paint()};
 function update(){
  for(const el of [prune,bits])el.style.setProperty('--p',100*(el.value-el.min)/(el.max-el.min)+'%');
  document.querySelector('#pv').value=prune.value+'%';
  document.querySelector('#qv').value=bits.value+'-bit';paint();
 }
 prune.oninput=bits.oninput=update;
 document.querySelector('#resetBtn').onclick=()=>{prune.value=30;bits.value=4;target=0;update()};
 new ResizeObserver(resize).observe(canvas);
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;paint()}).observe(canvas);
 new MutationObserver(paint).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 reduce.onchange=paint;resize();update();
})();
