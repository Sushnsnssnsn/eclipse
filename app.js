const users = [
  {id:'maria',name:'Maria',nickname:'Maria',credentialHash:'3eb7ec8e590e497630253e79225d68e0dcf46c54523edbf768e80724e4ef097a',role:'OWNER',city:"",birthday:'',bio:'Dona e responsável principal pelo Eclipse.',social:"",permissions:["admin", "elevated"]},
  {id:'ranisson',name:'Ranisson',nickname:'Ranisson',credentialHash:'ab2c88f1c830f8bd325b5281732d7c9ac5804cd3ec2ceee709c12cf3b2b9aeea',role:'SUB-DONO',city:"",birthday:'',bio:'Subdono e apoio na organização da comunidade.',social:"",permissions:["admin", "elevated"]},
  {id:'ju',name:'Ju',nickname:'Ju',credentialHash:'790bdf8313ac8191ffce2dae3ecfe30bfc30cac61b04213b254a60f01aff7044',role:'ADM',city:"",birthday:'2026-09-12',bio:'Administradora e amiga do Eclipse.',social:"",permissions:["admin", "elevated"]},
  {id:'mudinho',name:'Mudinho',nickname:'Mudinho',credentialHash:'0c3a15c36dece993751d63601a4bef029d6d307b95d1e2bff5dfded059444c8b',role:'DEVELOPER',city:"",birthday:'',bio:'Responsável pela parte técnica do Eclipse.',social:"",permissions:["dev", "elevated"]},
  {id:'juanmiguel',name:'Juan Miguel',nickname:'Juan Miguel',credentialHash:'80253e6c27b750690eefa687f407fa72911625bb12beb629e14aa68949337dec',role:'DEVELOPER',city:"",birthday:'',bio:'Desenvolvedor autorizado a cuidar da parte técnica e analisar pedidos de entrada.',social:"",permissions:["dev", "admin", "elevated"]},
  {id:'silveira',name:'Silveira',nickname:'Silveira',credentialHash:'1c8e0e0eeb5fc9b514a6be6f214a12e8a93a258241eae86d9427477f18c3ee68',role:'MEMBRO',city:"",birthday:'',bio:'Membro fundador da comunidade.',social:"",permissions:[]}
];


const defaultChannelPosts = [];

const defaultPosts = [];

const albums = [
  {id:"momentos-2026",title:"Momentos de 2026",emoji:"📸",description:"Fotos e vídeos registrados durante 2026."},
  {id:"aniversarios",title:"Aniversários",emoji:"🎂",description:"Comemorações e mensagens de aniversário."},
  {id:"viagens",title:"Viagens",emoji:"🧳",description:"Passeios, viagens e lugares conhecidos pelo grupo."},
  {id:"fotos-antigas",title:"Fotos antigas",emoji:"🕰️",description:"Lembranças de outros anos e do começo da amizade."},
  {id:"momentos-engracados",title:"Momentos engraçados",emoji:"😂",description:"Registros divertidos que merecem ser lembrados."},
  {id:"videos-grupo",title:"Vídeos do grupo",emoji:"🎥",description:"Vídeos compartilhados pelos membros do Eclipse."}
];

const events = [
  {title:"Noite do Eclipse",date:"17 de agosto · 19h30",place:"Local a confirmar",desc:"Encontro para comemorar o início da comunidade.",going:4},
  {title:"Aniversário da Ju",date:"12 de setembro · Dia inteiro",place:"Mural de aniversários",desc:"Dia de deixar mensagens e organizar a comemoração.",going:5},
  {title:"Churrasco do grupo",date:"4 de outubro · 12h",place:"Área de lazer",desc:"Churrasco, música e tarde entre amigos.",going:3}
];

let currentUser = null;
let currentAlbumId = albums[0].id;
let pendingApprovalId = null;

const CONTENT_RESET_KEY="eclipse-empty-channels-v4";
if(!localStorage.getItem(CONTENT_RESET_KEY)){
  localStorage.removeItem("eclipseChannelPosts");
  localStorage.removeItem("eclipsePosts");
  localStorage.setItem(CONTENT_RESET_KEY,"done");
}


function sha256(ascii){
  function rightRotate(value,amount){return(value>>>amount)|(value<<(32-amount));}
  const mathPow=Math.pow,maxWord=mathPow(2,32);
  let result="",words=[],asciiBitLength=ascii.length*8;
  const hash=[],k=[];
  let primeCounter=0,isComposite={};

  for(let candidate=2;primeCounter<64;candidate++){
    if(!isComposite[candidate]){
      for(let i=0;i<313;i+=candidate)isComposite[i]=candidate;
      hash[primeCounter]=(mathPow(candidate,.5)*maxWord)|0;
      k[primeCounter++]=(mathPow(candidate,1/3)*maxWord)|0;
    }
  }

  ascii+="\x80";
  while(ascii.length%64-56)ascii+="\x00";

  for(let i=0;i<ascii.length;i++){
    const j=ascii.charCodeAt(i);
    if(j>>8)return "";
    words[i>>2]|=j<<((3-i)%4)*8;
  }

  words[words.length]=(asciiBitLength/maxWord)|0;
  words[words.length]=asciiBitLength;

  for(let j=0;j<words.length;){
    const w=words.slice(j,j+=16),oldHash=hash.slice(0);

    for(let i=0;i<64;i++){
      const w15=w[i-15],w2=w[i-2],a=hash[0],e=hash[4];
      const temp1=hash[7]+(rightRotate(e,6)^rightRotate(e,11)^rightRotate(e,25))
        +((e&hash[5])^((~e)&hash[6]))+k[i]
        +(w[i]=(i<16)?w[i]:(w[i-16]+(rightRotate(w15,7)^rightRotate(w15,18)^(w15>>>3))
        +w[i-7]+(rightRotate(w2,17)^rightRotate(w2,19)^(w2>>>10)))|0);
      const temp2=(rightRotate(a,2)^rightRotate(a,13)^rightRotate(a,22))
        +((a&hash[1])^(a&hash[2])^(hash[1]&hash[2]));

      hash.unshift((temp1+temp2)|0);
      hash[4]=(hash[4]+temp1)|0;
      hash.pop();
    }

    for(let i=0;i<8;i++)hash[i]=(hash[i]+oldHash[i])|0;
  }

  for(let i=0;i<8;i++){
    for(let j=3;j+1;j--){
      const b=(hash[i]>>(j*8))&255;
      result+=(b<16?"0":"")+b.toString(16);
    }
  }
  return result;
}


const qs = s => document.querySelector(s);
const qsa = s => [...document.querySelectorAll(s)];

function initials(name){
  return name.split(/\s+/).map(x=>x[0]).join("").slice(0,2).toUpperCase();
}


function getChannelPosts(){
  const stored=localStorage.getItem("eclipseChannelPosts");
  return stored?JSON.parse(stored):defaultChannelPosts;
}
function saveChannelPosts(posts){
  localStorage.setItem("eclipseChannelPosts",JSON.stringify(posts));
}
function fileToDataUrl(file){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);
    reader.onerror=()=>reject(new Error("Não foi possível ler a imagem."));
    reader.readAsDataURL(file);
  });
}
function renderChannel(){
  if(!currentUser)return;
  qs("#channelAvatar").textContent=initials(currentUser.name);
  qs("#channelPublisher").textContent=currentUser.name;
  const posts=getChannelPosts();

  qs("#channelFeed").innerHTML=posts.length ? posts.map((post,index)=>{
    const user=mergedUser(allUsers().find(u=>u.id===post.userId)||users[0]);
    const image=post.image?`<img class="channel-image" src="${post.image}" alt="Imagem publicada por ${escapeHtml(user.name)}">`:"";
    return `<article class="channel-card motion-card" style="--delay:${Math.min(index,8)*70}ms">
      ${image}
      <div class="channel-card-body">
        <div class="post-head">
          <div class="user-avatar">${initials(user.name)}</div>
          <div><strong>${escapeHtml(user.name)}</strong><small>${escapeHtml(user.role)} · ${escapeHtml(post.date)}</small></div>
          <span class="channel-member-badge">MEMBRO</span>
        </div>
        <h2>${escapeHtml(post.title)}</h2>
        <p>${escapeHtml(post.text)}</p>
      </div>
    </article>`;
  }).join("") : `<div class="empty-channel-state">
      <span>◈</span>
      <strong>Canal vazio</strong>
      <small>A primeira publicação aparecerá aqui.</small>
    </div>`;

  qs("#homePosts").innerHTML=posts.length ? posts.slice(0,2).map(post=>{
    const user=mergedUser(allUsers().find(u=>u.id===post.userId)||users[0]);
    return `<div class="event-mini"><div class="user-avatar">${initials(user.name)}</div><div><strong>${escapeHtml(post.title)}</strong><small>${escapeHtml(user.name)} · ${escapeHtml(post.text.slice(0,78))}${post.text.length>78?"…":""}</small></div></div>`;
  }).join("") : `<div class="empty-state compact-empty">Nenhuma publicação no canal.</div>`;

  activateMotionCards();
}


function getApprovedUsers(){
  try{
    const data=JSON.parse(localStorage.getItem("eclipseApprovedUsers") || "[]");
    return Array.isArray(data) ? data : [];
  }catch(error){
    return [];
  }
}

function saveApprovedUsers(data){
  localStorage.setItem("eclipseApprovedUsers",JSON.stringify(data));
}

function allUsers(){
  return [...users,...getApprovedUsers()];
}

function canReviewRequests(user=currentUser){
  return Boolean(user && (user.role==="ADM" || user.role==="DEVELOPER"));
}

function findUserById(id){
  return allUsers().find(user=>user.id===id);
}

function getProfiles(){
  return JSON.parse(localStorage.getItem("eclipseProfiles") || "{}");
}
function saveProfiles(data){
  localStorage.setItem("eclipseProfiles", JSON.stringify(data));
}
function getPosts(){
  const stored = localStorage.getItem("eclipsePosts");
  return stored ? JSON.parse(stored) : defaultPosts;
}
function savePosts(posts){
  localStorage.setItem("eclipsePosts", JSON.stringify(posts));
}
function getRequests(){
  return JSON.parse(localStorage.getItem("eclipseRequests") || "[]");
}
function saveRequests(reqs){
  localStorage.setItem("eclipseRequests", JSON.stringify(reqs));
}
function mergedUser(user){
  return {...user, ...(getProfiles()[user.id] || {})};
}
function showToast(message){
  const toast = qs("#toast");
  toast.textContent = message;
  toast.classList.remove("hidden");
  setTimeout(()=>toast.classList.add("hidden"),2600);
}
function openModal(id){
  qs("#"+id)?.classList.remove("hidden");
}
function closeModal(el){
  el.closest(".modal-backdrop")?.classList.add("hidden");
}

qsa("[data-open]").forEach(btn=>btn.addEventListener("click",()=>openModal(btn.dataset.open)));
qsa("[data-close]").forEach(btn=>btn.addEventListener("click",()=>closeModal(btn)));
qsa(".modal-backdrop").forEach(backdrop=>backdrop.addEventListener("click",e=>{
  if(e.target===backdrop) backdrop.classList.add("hidden");
}));

qs("#requestForm").addEventListener("submit",e=>{
  e.preventDefault();
  const reqs = getRequests();
  reqs.push({
    id:Date.now(),
    name:qs("#requestName").value.trim(),
    email:qs("#requestEmail").value.trim(),
    invitedBy:qs("#requestInvite").value.trim(),
    message:qs("#requestMessage").value.trim(),
    status:"pending"
  });
  saveRequests(reqs);
  e.target.reset();
  qs("#requestModal").classList.add("hidden");
  showToast("Solicitação enviada. Aguarde a aprovação da administração.");
});

qs("#loginForm").addEventListener("submit",e=>{
  e.preventDefault();
  const email = qs("#loginEmail").value.trim().toLowerCase();
  const password = qs("#loginPassword").value.trim();
  const attemptedHash = sha256(`${email}|${password}|eclipse-private-v2`);
  const user = allUsers().find(u=>u.credentialHash===attemptedHash);

  if(!user){
    showToast("E-mail ou senha incorretos. Confira os dados e tente novamente.");
    return;
  }

  currentUser = mergedUser(user);

  if(qs("#keepConnected").checked){
    localStorage.setItem("eclipseSession",user.id);
  }else{
    localStorage.removeItem("eclipseSession");
  }

  enterCommunity();
  qs("#loginModal").classList.add("hidden");
  e.target.reset();
});

qs("#forgotPassword").addEventListener("click",()=>showToast("No site publicado, a recuperação será enviada por e-mail."));

function togglePasswordField(inputId,buttonId){
  const input=qs(inputId);
  const button=qs(buttonId);
  const showing=input.type==="text";
  input.type=showing ? "password" : "text";
  button.textContent=showing ? "Mostrar" : "Ocultar";
}

qs("#togglePassword").addEventListener("click",()=>togglePasswordField("#loginPassword","#togglePassword"));
qs("#toggleApprovePassword").addEventListener("click",()=>togglePasswordField("#approvePassword","#toggleApprovePassword"));
qs("#confirmApproval").addEventListener("click",approvePendingRequest);


function enterCommunity(){
  qs("#publicView").classList.add("hidden");
  qs("#publicHeader").classList.add("hidden");
  qs("#publicFooter").classList.add("hidden");
  qs("#privateView").classList.remove("hidden");
  const name = currentUser.nickname || currentUser.name;
  qs("#welcomeTitle").textContent = `Olá, ${name}!`;
  qs("#headerName").textContent = currentUser.name;
  qs("#headerRole").textContent = currentUser.role;
  qs("#headerAvatar").textContent = initials(currentUser.name);
  qs("#mobileAvatar").textContent = initials(currentUser.name);
  setPermissions();
  renderAll();
}

function setPermissions(){
  const reviewer=canReviewRequests(currentUser);
  const developer=currentUser.role==="DEVELOPER";

  qsa(".approval-only").forEach(el=>el.classList.toggle("hidden",!reviewer));
  qsa(".dev-only").forEach(el=>el.classList.toggle("hidden",!developer));
  qsa(".elevated-only").forEach(el=>el.classList.toggle("hidden",!currentUser.permissions.includes("elevated")));
}

function renderAll(){
  renderChannel();
  renderPosts();
  renderMembers();
  renderAlbums();
  renderEvents();
  renderBirthdays();
  renderProfile();
  renderRequests();
  qs("#memberCount").textContent = allUsers().length;
  renderChannel();
  activateMotionCards();
}

function renderPosts(){
  const posts = getPosts();
  const html = posts.length ? posts.map(post=>{
    const user = mergedUser(allUsers().find(u=>u.id===post.userId) || users[0]);
    return `<article class="post-card motion-card">
      <div class="post-head">
        <div class="user-avatar">${initials(user.name)}</div>
        <div><strong>${escapeHtml(user.name)}</strong><small>${escapeHtml(user.role)} · ${escapeHtml(post.date)}</small></div>
        <span class="tag">${escapeHtml(post.type)}</span>
      </div>
      <p>${escapeHtml(post.text)}</p>
      <div class="post-actions">
        <button data-like="${post.id}">♡ ${post.likes}</button>
        <button>💬 Comentar</button>
      </div>
    </article>`;
  }).join("") : `<div class="empty-channel-state">
      <span>✦</span>
      <strong>Mural vazio</strong>
      <small>As novas publicações aparecerão aqui.</small>
    </div>`;

  qs("#wallPosts").innerHTML = html;
  qs("#postCount").textContent = posts.length;
  qsa("[data-like]").forEach(btn=>btn.addEventListener("click",()=>{
    const id = Number(btn.dataset.like);
    const updated = getPosts().map(p=>p.id===id?{...p,likes:p.likes+1}:p);
    savePosts(updated);
    renderPosts();
  }));
  activateMotionCards();
}


qs("#publishChannel").addEventListener("click",async()=>{
  const title=qs("#channelTitle").value.trim();
  const text=qs("#channelText").value.trim();
  const file=qs("#channelImage").files[0];
  if(!title||!text){showToast("Preencha o título e a mensagem.");return;}
  if(file&&file.size>1572864){showToast("A imagem deve ter no máximo 1,5 MB.");return;}
  let image="";
  try{
    if(file)image=await fileToDataUrl(file);
  }catch(error){
    showToast(error.message);
    return;
  }
  const posts=getChannelPosts();
  posts.unshift({id:Date.now(),userId:currentUser.id,title,text,image,date:"Agora"});
  try{
    saveChannelPosts(posts);
  }catch(error){
    showToast("A imagem é grande demais para o armazenamento deste protótipo.");
    return;
  }
  qs("#channelTitle").value="";
  qs("#channelText").value="";
  qs("#channelImage").value="";
  renderChannel();
  showToast("Publicado no Canal Eclipse.");
});

qs("#publishPost").addEventListener("click",()=>{
  const text = qs("#postText").value.trim();
  if(!text){ showToast("Escreva algo antes de publicar."); return; }
  const posts = getPosts();
  posts.unshift({
    id:Date.now(),
    userId:currentUser.id,
    type:qs("#postType").value,
    text,
    likes:0,
    date:"Agora"
  });
  savePosts(posts);
  qs("#postText").value="";
  renderPosts();
  showToast("Publicação adicionada ao mural.");
});

function renderMembers(){
  qs("#memberGrid").innerHTML = allUsers().map(user=>{
    const profile=mergedUser(user);
    return `<article class="member-card motion-card">
      <div class="large-avatar">${initials(profile.name)}</div>
      <h3>${escapeHtml(profile.name)}</h3>
      <p>${escapeHtml(profile.nickname || profile.name)} · ${escapeHtml(profile.city || "Cidade não informada")}</p>
      <span class="role-badge">${escapeHtml(profile.role)}</span>
    </article>`;
  }).join("");
  activateMotionCards();
}


function getAlbumMedia(){
  return JSON.parse(localStorage.getItem("eclipseAlbumMedia") || "{}");
}

function saveAlbumMedia(data){
  localStorage.setItem("eclipseAlbumMedia",JSON.stringify(data));
}

function albumItems(albumId){
  const media=getAlbumMedia();
  return Array.isArray(media[albumId]) ? media[albumId] : [];
}

function albumById(albumId){
  return albums.find(album=>album.id===albumId) || albums[0];
}

function populateAlbumSelect(){
  const select=qs("#albumSelect");
  select.innerHTML=albums.map(album=>`<option value="${album.id}">${escapeHtml(album.title)}</option>`).join("");
  select.value=currentAlbumId;
}

function openAlbum(albumId){
  currentAlbumId=albumId || albums[0].id;
  populateAlbumSelect();
  renderAlbumModal();
  openModal("albumModal");
}

function renderAlbumModal(){
  const album=albumById(currentAlbumId);
  const items=albumItems(currentAlbumId);
  qs("#albumModalTitle").textContent=album.title;
  qs("#albumModalDescription").textContent=album.description;
  qs("#albumModalCount").textContent=`${items.length} ${items.length===1?"item":"itens"}`;
  qs("#albumSelect").value=currentAlbumId;

  qs("#albumItemsGrid").innerHTML=items.length ? items.map((item,index)=>{
    const media=item.kind==="video"
      ? `<video controls preload="metadata" src="${item.data}"></video>`
      : `<img src="${item.data}" alt="${escapeHtml(item.caption || album.title)}">`;
    return `<article class="album-media-card motion-card" style="--delay:${Math.min(index,10)*45}ms">
      ${media}
      <div>
        <strong>${escapeHtml(item.caption || "Sem legenda")}</strong>
        <small>${escapeHtml(item.author)} · ${escapeHtml(item.date)}</small>
      </div>
      <button class="media-remove elevated-only ${currentUser && currentUser.permissions.includes("elevated") ? "" : "hidden"}" data-remove-media="${item.id}" aria-label="Remover item">×</button>
    </article>`;
  }).join("") : `<div class="empty-album-state">
      <span>${album.emoji}</span>
      <strong>Álbum vazio</strong>
      <small>Use “Adicionar ao álbum” para enviar a primeira lembrança.</small>
    </div>`;

  qsa("[data-remove-media]").forEach(button=>button.addEventListener("click",event=>{
    event.stopPropagation();
    const media=getAlbumMedia();
    media[currentAlbumId]=albumItems(currentAlbumId).filter(item=>String(item.id)!==button.dataset.removeMedia);
    saveAlbumMedia(media);
    renderAlbums();
    renderAlbumModal();
    showToast("Item removido do álbum.");
  }));

  activateMotionCards();
}

async function addItemToAlbum(){
  const file=qs("#albumFile").files[0];
  const caption=qs("#albumCaption").value.trim();
  if(!file){
    showToast("Escolha uma foto ou um vídeo.");
    return;
  }
  if(file.size>2097152){
    showToast("O arquivo deve ter no máximo 2 MB neste protótipo.");
    return;
  }

  let data;
  try{
    data=await fileToDataUrl(file);
  }catch(error){
    showToast(error.message);
    return;
  }

  const media=getAlbumMedia();
  const items=albumItems(currentAlbumId);
  items.unshift({
    id:Date.now(),
    kind:file.type.startsWith("video/") ? "video" : "image",
    data,
    caption,
    author:currentUser.name,
    date:"Agora"
  });
  media[currentAlbumId]=items;

  try{
    saveAlbumMedia(media);
  }catch(error){
    showToast("O armazenamento do navegador está cheio.");
    return;
  }

  qs("#albumFile").value="";
  qs("#albumCaption").value="";
  renderAlbums();
  renderAlbumModal();
  showToast("Lembrança adicionada ao álbum.");
}

function renderAlbums(){
  qs("#galleryGrid").innerHTML = albums.map((album,index)=>{
    const count=albumItems(album.id).length;
    return `<article class="album-card motion-card" data-album="${album.id}" role="button" tabindex="0" style="--delay:${index*65}ms">
      <span class="album-shine"></span>
      <div>
        <span class="album-icon">${album.emoji}</span>
        <small>${count} ${count===1?"item":"itens"}</small>
        <h3>${escapeHtml(album.title)}</h3>
        <button class="button soft album-open-button" type="button">Abrir álbum</button>
      </div>
    </article>`;
  }).join("");

  qsa("[data-album]").forEach(card=>{
    const open=()=>openAlbum(card.dataset.album);
    card.addEventListener("click",open);
    card.addEventListener("keydown",event=>{
      if(event.key==="Enter" || event.key===" "){
        event.preventDefault();
        open();
      }
    });
  });

  activateMotionCards();
}

function renderEvents(){
  qs("#eventGrid").innerHTML = events.map((e,i)=>`<article class="event-card">
    <span class="date-line">${e.date}</span><h3>${e.title}</h3><p>${e.desc}<br><strong>Local:</strong> ${e.place}</p>
    <footer><small>${e.going} confirmados</small><button class="button soft rsvp" data-event="${i}">Confirmar presença</button></footer>
  </article>`).join("");
  qsa(".rsvp").forEach(btn=>btn.addEventListener("click",()=>{btn.textContent="Presença confirmada";btn.disabled=true;showToast("Sua presença foi confirmada.");}));
}

function renderBirthdays(){
  const withBirthday = allUsers().map(mergedUser).filter(u=>u.birthday);
  const fallback = withBirthday.length ? withBirthday : [mergedUser(users[2])];
  qs("#birthdayList").innerHTML = fallback.map(u=>`<article class="birthday-card">
    <div class="large-avatar">${initials(u.name)}</div>
    <div><strong>${escapeHtml(u.name)}</strong><small>${formatBirthday(u.birthday || "2026-09-12")}</small></div>
    <button class="button soft">Deixar mensagem</button>
  </article>`).join("");
}

function formatBirthday(date){
  const d = new Date(date+"T12:00:00");
  return d.toLocaleDateString("pt-BR",{day:"2-digit",month:"long"});
}

function renderProfile(){
  const p = mergedUser(findUserById(currentUser.id));
  currentUser = p;
  qs("#profileAvatar").textContent = initials(p.name);
  qs("#profileDisplayName").textContent = p.name;
  qs("#profileRole").textContent = p.role;
  qs("#profileName").value = p.name || "";
  qs("#profileNickname").value = p.nickname || "";
  qs("#profileBirthday").value = p.birthday || "";
  qs("#profileCity").value = p.city || "";
  qs("#profileBio").value = p.bio || "";
  qs("#profileSocial").value = p.social || "";
}

qs("#profileForm").addEventListener("submit",e=>{
  e.preventDefault();
  const profiles = getProfiles();
  profiles[currentUser.id] = {
    name:qs("#profileName").value.trim() || currentUser.name,
    nickname:qs("#profileNickname").value.trim(),
    birthday:qs("#profileBirthday").value,
    city:qs("#profileCity").value.trim(),
    bio:qs("#profileBio").value.trim(),
    social:qs("#profileSocial").value.trim()
  };
  saveProfiles(profiles);
  currentUser = mergedUser(findUserById(currentUser.id));
  enterCommunity();
  showPage("profile");
  showToast("Perfil atualizado.");
});

function renderRequests(){
  const requests=getRequests();
  const pending=requests.filter(request=>request.status==="pending");
  const approvedUsers=getApprovedUsers();

  qs("#requestCount").textContent=pending.length;
  qs("#approvedCount").textContent=approvedUsers.length;
  qs("#availableCount").textContent=Math.max(0,25-allUsers().length);

  const navCount=qs("#navRequestCount");
  navCount.textContent=pending.length;
  navCount.classList.toggle("hidden",pending.length===0);

  qs("#requestList").innerHTML=pending.length ? pending.map(request=>`
    <article class="request-card motion-card">
      <div class="request-person">
        <div class="user-avatar">${initials(request.name)}</div>
        <div>
          <strong>${escapeHtml(request.name)}</strong>
          <small>${escapeHtml(request.email)}</small>
        </div>
      </div>
      <div class="request-details">
        <span>Convidado por <b>${escapeHtml(request.invitedBy)}</b></span>
        <p>${escapeHtml(request.message || "Nenhuma mensagem enviada.")}</p>
      </div>
      <div class="request-actions">
        <button class="deny request-action-button" data-deny="${request.id}">Recusar</button>
        <button class="approve request-action-button" data-approve="${request.id}">Aceitar pessoa</button>
      </div>
    </article>
  `).join("") : `<div class="empty-state">Nenhuma solicitação pendente.</div>`;

  qs("#approvedMemberList").innerHTML=approvedUsers.length ? approvedUsers.map(user=>`
    <article class="approved-member-row">
      <div class="user-avatar">${initials(user.name)}</div>
      <div>
        <strong>${escapeHtml(user.name)}</strong>
        <small>MEMBRO · acesso liberado</small>
      </div>
      <span>✓</span>
    </article>
  `).join("") : `<div class="empty-state">Nenhuma conta nova aprovada ainda.</div>`;

  qsa("[data-approve]").forEach(button=>button.addEventListener("click",()=>openApproval(button.dataset.approve)));
  qsa("[data-deny]").forEach(button=>button.addEventListener("click",()=>denyRequest(button.dataset.deny)));
  activateMotionCards();
}

function openApproval(id){
  if(!canReviewRequests()){
    showToast("Somente ADM e DEVELOPER podem aceitar pessoas.");
    return;
  }

  const request=getRequests().find(item=>String(item.id)===String(id) && item.status==="pending");
  if(!request)return;

  pendingApprovalId=request.id;
  qs("#approveName").textContent=request.name;
  qs("#approveEmail").textContent=request.email;
  qs("#approveAvatar").textContent=initials(request.name);
  qs("#approvePassword").value="";
  qs("#approvePassword").type="password";
  qs("#toggleApprovePassword").textContent="Mostrar";
  openModal("approveRequestModal");
}

function approvePendingRequest(){
  if(!canReviewRequests()){
    showToast("Acesso não autorizado.");
    return;
  }

  const password=qs("#approvePassword").value.trim();
  if(password.length<6){
    showToast("A senha temporária precisa ter no mínimo 6 caracteres.");
    return;
  }

  const requests=getRequests();
  const request=requests.find(item=>String(item.id)===String(pendingApprovalId) && item.status==="pending");
  if(!request){
    showToast("Esse pedido não está mais disponível.");
    return;
  }

  const credentialHash=sha256(`${request.email.trim().toLowerCase()}|${password}|eclipse-private-v2`);

  const approvedUsers=getApprovedUsers();
  approvedUsers.push({
    id:`approved-${Date.now()}`,
    name:request.name,
    nickname:request.name.split(/\s+/)[0],
    credentialHash,
    role:"MEMBRO",
    city:"",
    birthday:"",
    bio:"Membro aprovado pela equipe ADM/DEV.",
    social:"",
    permissions:[]
  });
  saveApprovedUsers(approvedUsers);

  request.status="approved";
  request.approvedBy=currentUser.name;
  request.approvedAt=new Date().toISOString();
  saveRequests(requests);

  qs("#approveRequestModal").classList.add("hidden");
  pendingApprovalId=null;
  renderAll();
  showPage("requests");
  showToast("Pessoa aprovada e conta criada com sucesso.");
}

function denyRequest(id){
  if(!canReviewRequests()){
    showToast("Acesso não autorizado.");
    return;
  }
  const requests=getRequests().map(request=>
    String(request.id)===String(id) ? {...request,status:"denied",reviewedBy:currentUser.name} : request
  );
  saveRequests(requests);
  renderRequests();
  showToast("Solicitação recusada.");
}


function activateMotionCards(){
  const supportsHover=window.matchMedia("(hover:hover) and (pointer:fine)").matches;
  const cards=qsa(".motion-card,.actionable-card,.stat-card,.member-card,.event-card,.rules-grid article,.leader-card");

  cards.forEach(card=>{
    if(card.dataset.motionReady==="true")return;
    card.dataset.motionReady="true";

    if(supportsHover){
      card.addEventListener("pointermove",event=>{
        const rect=card.getBoundingClientRect();
        const x=(event.clientX-rect.left)/rect.width;
        const y=(event.clientY-rect.top)/rect.height;
        const rotateY=(x-.5)*9;
        const rotateX=(.5-y)*9;
        card.style.setProperty("--pointer-x",`${x*100}%`);
        card.style.setProperty("--pointer-y",`${y*100}%`);
        card.style.transform=`perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-8px) scale(1.015)`;
      });
      card.addEventListener("pointerleave",()=>{
        card.style.transform="";
      });
    }

    if(card.matches(".actionable-card")){
      card.addEventListener("keydown",event=>{
        if(event.key==="Enter" || event.key===" "){
          event.preventDefault();
          showPage(card.dataset.page);
        }
      });
    }
  });
}

function showPage(page){
  if(page==="requests" && !canReviewRequests()){
    showToast("Somente ADM e DEVELOPER podem visualizar os pedidos.");
    page="home";
  }
  if(page==="dev" && currentUser && currentUser.role!=="DEVELOPER"){
    showToast("Esta área é exclusiva para DEVELOPER.");
    page="home";
  }

  qsa(".app-page").forEach(section=>section.classList.toggle("active",section.dataset.section===page));
  qsa(".nav-item").forEach(button=>button.classList.toggle("active",button.dataset.page===page));
  qs(".sidebar").classList.remove("open");
  window.scrollTo({top:0,behavior:"smooth"});
}

qsa("[data-page]").forEach(btn=>btn.addEventListener("click",e=>{
  e.preventDefault();
  if(btn.dataset.page) showPage(btn.dataset.page);
}));

qs("#menuButton").addEventListener("click",()=>qs(".sidebar").classList.toggle("open"));
qs("#logoutButton").addEventListener("click",()=>{
  localStorage.removeItem("eclipseSession");
  currentUser=null;
  qs("#privateView").classList.add("hidden");
  qs("#publicView").classList.remove("hidden");
  qs("#publicHeader").classList.remove("hidden");
  qs("#publicFooter").classList.remove("hidden");
  showPage("home");
  window.scrollTo(0,0);
});
qs("#createEventButton").addEventListener("click",()=>showToast("Criador de eventos disponível na versão com banco de dados."));
qs("#addGalleryButton").addEventListener("click",()=>openAlbum(albums[0].id));
qs("#albumSelect").addEventListener("change",event=>{
  currentAlbumId=event.target.value;
  renderAlbumModal();
});
qs("#saveAlbumItem").addEventListener("click",addItemToAlbum);

qsa("#pollOptions button").forEach(btn=>btn.addEventListener("click",()=>{
  qsa("#pollOptions button").forEach(x=>x.classList.remove("selected"));
  btn.classList.add("selected");
  qs("#pollFeedback").textContent = `Seu voto em “${btn.dataset.option}” foi registrado.`;
  showToast("Voto registrado.");
}));

function escapeHtml(value=""){
  return String(value).replace(/[&<>"']/g, m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]));
}

activateMotionCards();

const savedSession = localStorage.getItem("eclipseSession");
if(savedSession){
  const user = findUserById(savedSession);
  if(user){currentUser=mergedUser(user);enterCommunity();}
}
