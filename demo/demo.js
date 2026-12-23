(() => {
  const lines=[['여울','*봉투를 뒤집자 은빛 소인이 희미하게 빛난다.* "오늘 우편은 조금 특별해요."'],['나','"보낸 사람이 없는데요?"'],['여울','(벽시계를 바라보며) "아직 보내지 않았으니까요."']];
  const more=['*서랍에서 낡은 만년필을 꺼낸다.* "답장을 쓸 시간이에요."','"한 줄이면 충분해요. 내일의 당신이 알아볼 거예요."','(종이 울린다) "막차가 오네요."'];let i=0;
  function add(who,text){const a=document.createElement('article'),s=document.createElement('span'),p=document.createElement('p');
    a.className='message'+(who==='나'?' user':'');a.dataset.sceneMessage='';a.dataset.character=who;
    s.dataset.speaker='';s.className='speaker';s.textContent=who;p.dataset.sceneBody='';p.textContent=text;a.append(s,p);document.getElementById('feed').append(a);}
  lines.forEach(([w,t])=>add(w,t));
  document.getElementById('sample').onclick=()=>add('여울',more[i++%more.length]);
  document.getElementById('composer').onsubmit=e=>{e.preventDefault();const input=document.getElementById('draft');if(input.value.trim()){add('나',input.value.trim());input.value='';}};
})();
