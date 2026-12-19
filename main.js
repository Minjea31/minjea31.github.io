const $ = s => document.querySelector(s);
function theme(dark){
 document.documentElement.classList.toggle('dark',dark);
 $('#theme use').setAttribute('href',dark?'#sun':'#moon');
}
theme(localStorage.theme==='dark');
$('#theme').onclick=()=>{
 const next=!document.documentElement.classList.contains('dark');
 theme(next);localStorage.theme=next?'dark':'light';
};
function menu(open){
 $('nav').classList.toggle('open',open);
 $('#menu').setAttribute('aria-expanded',open);
 $('#menu').setAttribute('aria-label',open?'메뉴 닫기':'메뉴 열기');
}
$('#menu').onclick=()=>menu(!$('nav').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
function active(){
 let id='home';
 document.querySelectorAll('main section').forEach(s=>{if(s.getBoundingClientRect().top<=150)id=s.id});
 if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)id='about';
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+id));
}
window.addEventListener('scroll',active,{passive:true});active();
const featured=[
 ['Replicate-PTQ','yolo26_quantization.png','Replicate-PTQ','QUANTIZATION','적은 보정 데이터로 Qwen과 Mistral을 3·4비트로 양자화하고 GPTQ와 비교했습니다.'],
 ['ceiling-rail-firefighting','robot.jpg','Ceiling-Rail Firefighting','REINFORCEMENT LEARNING'],
 ['yolov12_pruning','MKsolution.png','YOLOv12 Fire Detection','MODEL PRUNING','비슷한 필터를 군집으로 묶고 층별로 채널을 줄여 엣지 환경용 화재 검출기를 만들었습니다.'],
 ['Visual-Sensitivity-PTQ','LLAVA_ARCH_study.png','Visual Sensitivity','VISION LANGUAGE'],
 ['PG_erp_ws','PG_erp_ws.png','ERP42 Autonomous Driving','ROBOTICS'],
 ['int4-matrix-decomposition','yolo26_FPGM_pruning.png','INT4 Output Heads','MODEL COMPRESSION']
];
let archive=false,category='All';
for(const c of ['All','AI','Robotics','Software','Study','Fork']){
 const btn=document.createElement('button');btn.textContent=c;
 btn.onclick=()=>{category=c;render()};$('#categories').append(btn);
}
function render(){
 const q=$('#search').value.toLowerCase().trim();
 const items=archive?window.projects.filter(p=>(category==='All'||p.category===category)&&[p.repo,p.title,p.description].join(' ').toLowerCase().includes(q)):featured.map(([repo,img,title,tag,description])=>{
 const p=window.projects.find(x=>x.repo===repo);return {...p,img,title,category:tag,description:description||p.description}
 });
 $('#categories').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===category));
 $('#cards').classList.toggle('archive',archive);
 $('#cards').innerHTML=items.map(p=>`<a class="card" href="https://github.com/Minjea31/${p.repo}" target="_blank" rel="noopener">${p.img?'<figure><img src="assets/img/'+p.img+'" alt="'+(p.img==='robot.jpg'?'MuJoCo 시뮬레이션':'프로젝트 개념 일러스트')+'"></figure>':''}<small>${p.category.toUpperCase()}</small><h3>${p.title} <svg><use href="#up"/></svg></h3><p>${p.description}</p></a>`).join('')||'<p>검색 결과가 없습니다.</p>';
}
$('#view').onclick=()=>{
 archive=!archive;$('#filters').hidden=!archive;
 $('#projects h2').textContent=archive?'All Projects':'Selected Projects';
 $('#view').innerHTML=archive?'← Selected projects':'View all projects <svg><use href="#up"/></svg>';
 $('#projects').scrollIntoView();render();
};
$('#search').oninput=render;render();
