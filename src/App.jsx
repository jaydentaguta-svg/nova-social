import { useEffect, useRef, useState } from 'react';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { supabase } from './supabase';
import {
  Heart, MessageCircle, Home, Compass, UserRound, LogOut, Send, Sparkles,
  ImagePlus, LoaderCircle, Bell, Search, Plus, Camera as CameraIcon, Images,
  MessageSquare, Bookmark, MoreHorizontal, ArrowLeft, Smile, X, Grid3X3,
  UserPlus, Check, Settings, WandSparkles, Film, Play, GraduationCap, Video, Bot, Radio, ShieldCheck
} from 'lucide-react';

const STICKERS = ['❤️','😂','🔥','😍','🥹','👏','✨','🙌','💯','🌻','🫶','🎉'];
const initials = (s='N') => String(s || 'N').trim().slice(0,1).toUpperCase();
const dateLabel = value => new Date(value).toLocaleDateString(undefined,{month:'short',day:'numeric'});
const errorText = e => e?.message || 'Something went wrong. Please try again.';

export default function App(){
  const [session,setSession]=useState(null),[profile,setProfile]=useState(null),[posts,setPosts]=useState([]),[people,setPeople]=useState([]);
  const [tab,setTab]=useState('home'),[authMode,setAuthMode]=useState('login'),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[username,setUsername]=useState(''),[fullName,setFullName]=useState('');
  const [draft,setDraft]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[search,setSearch]=useState('');
  const [media,setMedia]=useState(null),[chatUser,setChatUser]=useState(null),[chatMessages,setChatMessages]=useState([]),[chatText,setChatText]=useState(''),[chatMedia,setChatMedia]=useState(null),[userSearch,setUserSearch]=useState(''),[userResults,setUserResults]=useState([]),[inbox,setInbox]=useState([]);
  const [commentsPost,setCommentsPost]=useState(null),[comments,setComments]=useState([]),[commentDraft,setCommentDraft]=useState(''),[showStickers,setShowStickers]=useState(false);
  const [reels,setReels]=useState([]),[reelFilter,setReelFilter]=useState('for_you'),[reelVideo,setReelVideo]=useState(null),[reelCaption,setReelCaption]=useState(''),[showReelComposer,setShowReelComposer]=useState(false),[reelType,setReelType]=useState('for_you');
  const [assistantMessages,setAssistantMessages]=useState([{role:'assistant',content:'Hey! I’m NOVA AI, your assistant inside NOVA. Ask me anything, get ideas, learn something new or plan your next move.'}]),[assistantDraft,setAssistantDraft]=useState(''),[assistantBusy,setAssistantBusy]=useState(false);
  const fileInput=useRef(null),chatFileInput=useRef(null),reelFileInput=useRef(null),assistantEndRef=useRef(null);

  useEffect(()=>{
    supabase.auth.getSession().then(({data})=>setSession(data.session));
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s));
    return()=>subscription.unsubscribe();
  },[]);
  useEffect(()=>{if(session){loadProfile();loadPosts();loadPeople();loadInbox()}else{setProfile(null);setPosts([]);setPeople([])}},[session]);
  useEffect(()=>{if(tab==='messages' && !chatUser)loadInbox()},[tab]);
  useEffect(()=>{if(tab==='reels')loadReels()},[tab]);
  useEffect(()=>{assistantEndRef.current?.scrollIntoView({behavior:'smooth',block:'end'})},[assistantMessages,tab]);
  useEffect(()=>{if(chatUser)loadConversation(chatUser.id)},[chatUser]);
  useEffect(()=>{
    if(!chatUser||!session)return;
    const channel=supabase.channel('nova-chat-'+[session.user.id,chatUser.id].sort().join('-'))
      .on('postgres_changes',{event:'*',schema:'public',table:'messages'},()=>loadConversation(chatUser.id)).subscribe();
    return()=>{supabase.removeChannel(channel)};
  },[chatUser,session]);

  async function loadProfile(){
    const {data,error}=await supabase.from('profiles').select('*').eq('id',session.user.id).maybeSingle();
    if(error)setNotice(error.message); else if(data){setProfile(data);setFullName(data.full_name||'');setUsername(data.username||'')}
  }
  async function loadPosts(){
    setBusy(true);
    const {data,error}=await supabase.from('posts').select('*, profiles(id,username,full_name,avatar_url,is_verified), likes(id,user_id)').order('created_at',{ascending:false}).limit(80);
    if(error)setNotice(error.message);else setPosts(data||[]);
    setBusy(false);
  }
  async function askNOVA(e){
    e.preventDefault();const prompt=assistantDraft.trim();if(!prompt||assistantBusy)return;
    const next=[...assistantMessages,{role:'user',content:prompt}];setAssistantMessages(next);setAssistantDraft('');setAssistantBusy(true);
    try{
      const {data,error}=await supabase.functions.invoke('nova-assistant',{body:{messages:next.slice(-12).map(m=>({role:m.role,content:m.content}))}});
      if(error)throw error;
      if(data?.error)throw new Error(data.error);
      setAssistantMessages(v=>[...v,{role:'assistant',content:data?.reply||'I could not form a reply just now. Please try again.'}]);
    }catch(err){setAssistantMessages(v=>[...v,{role:'assistant',content:'NOVA AI is not connected yet. '+errorText(err)}])}
    setAssistantBusy(false);
  }
  async function loadReels(){
    const {data,error}=await supabase.from('reels').select('*, profiles(id,username,full_name,avatar_url)').order('created_at',{ascending:false}).limit(80);
    if(error)setNotice(error.message);else setReels(data||[]);
  }
  async function loadPeople(){
    const {data,error}=await supabase.from('profiles').select('id,username,full_name,avatar_url,is_verified').neq('id',session.user.id).limit(24);
    if(!error)setPeople(data||[]);
  }
  async function loadInbox(){
    if(!session)return;
    const {data,error}=await supabase.from('messages').select('*').or('sender_id.eq.'+session.user.id+',receiver_id.eq.'+session.user.id).order('created_at',{ascending:false}).limit(150);
    if(error){setNotice(error.message);return}
    const latest=new Map();
    (data||[]).forEach(m=>{const id=m.sender_id===session.user.id?m.receiver_id:m.sender_id;if(!latest.has(id))latest.set(id,m)});
    const ids=[...latest.keys()];
    if(!ids.length){setInbox([]);return}
    const {data:profiles}=await supabase.from('profiles').select('id,username,full_name,avatar_url,is_verified').in('id',ids);
    setInbox((profiles||[]).map(p=>({user:p,last:latest.get(p.id)})).sort((a,b)=>new Date(b.last.created_at)-new Date(a.last.created_at)));
  }
  async function loadConversation(userId){
    if(!session)return;
    const {data,error}=await supabase.from('messages').select('*').or('and(sender_id.eq.'+session.user.id+',receiver_id.eq.'+userId+'),and(sender_id.eq.'+userId+',receiver_id.eq.'+session.user.id+')').order('created_at',{ascending:true}).limit(250);
    if(error)setNotice(error.message);else{const signed=await Promise.all((data||[]).map(async m=>{if(!m.media_url)return m;const {data:asset}=await supabase.storage.from('nova-chat').createSignedUrl(m.media_url,3600);return {...m,media_url:asset?.signedUrl||''}}));setChatMessages(signed)}
    await supabase.from('messages').update({is_read:true}).eq('sender_id',userId).eq('receiver_id',session.user.id).eq('is_read',false);
    loadInbox();
  }
  async function authenticate(e){
    e.preventDefault();setBusy(true);setNotice('');
    let result;
    if(authMode==='signup')result=await supabase.auth.signUp({email,password,options:{data:{username:username.toLowerCase().replace(/[^a-z0-9_]/g,''),full_name:fullName}}});
    else result=await supabase.auth.signInWithPassword({email,password});
    setBusy(false);setNotice(result.error?.message||(authMode==='signup'?'Account created. Check your email if confirmation is enabled.':'Welcome back.'));
  }
  async function chooseMedia(source='gallery',target='post'){
    try{
      if(Capacitor.isNativePlatform()){
        let webPath='';
        if(source==='camera'){
          const photo=await Camera.getPhoto({quality:88,allowEditing:true,resultType:CameraResultType.Uri,source:CameraSource.Camera,width:1800});
          webPath=photo.webPath;
        }else{
          const result=await Camera.pickImages({quality:88,limit:1,width:1800});
          webPath=result.photos?.[0]?.webPath;
        }
        if(!webPath)return;
        const blob=await fetch(webPath).then(r=>r.blob());
        const item={blob,type:blob.type||'image/jpeg',name:'nova-photo.jpg',preview:webPath};
        target==='chat'?setChatMedia(item):setMedia(item);
      }else{
        (target==='chat'?chatFileInput:fileInput).current?.click();
      }
    }catch(e){setNotice(errorText(e))}
  }
  function onReelSelected(e){
    const file=e.target.files?.[0];if(!file)return;
    if(!['video/mp4','video/webm','video/quicktime'].includes(file.type)){setNotice('Choose an MP4, WebM or MOV video.');return}
    if(file.size>100*1024*1024){setNotice('Choose a video smaller than 100 MB.');return}
    setReelVideo({blob:file,name:file.name,preview:URL.createObjectURL(file),type:file.type});
    e.target.value='';
  }
  async function publishReel(e){
    e.preventDefault();if(!reelVideo||!session)return;
    setBusy(true);setNotice('');
    try{
      const ext=(reelVideo.type==='video/quicktime'?'mov':reelVideo.type==='video/webm'?'webm':'mp4');
      const path=session.user.id+'/'+Date.now()+'-'+Math.random().toString(36).slice(2,8)+'.'+ext;
      const {error:uploadError}=await supabase.storage.from('nova-reels').upload(path,reelVideo.blob,{contentType:reelVideo.type,upsert:false});
      if(uploadError)throw uploadError;
      const videoUrl=supabase.storage.from('nova-reels').getPublicUrl(path).data.publicUrl;
      const {error}=await supabase.from('reels').insert({user_id:session.user.id,caption:reelCaption.trim(),video_url:videoUrl,reel_type:reelType});
      if(error)throw error;
      setReelVideo(null);setReelCaption('');setShowReelComposer(false);setReelFilter(reelType);setNotice('Your NOVA Reel is live 🎬');await loadReels();
    }catch(e){setNotice(errorText(e))}
    setBusy(false);
  }
  function onFileSelected(e,target='post'){
    const file=e.target.files?.[0];if(!file)return;
    if(!file.type.startsWith('image/')){setNotice('Please choose an image.');return}
    if(file.size>10*1024*1024){setNotice('Choose an image smaller than 10 MB.');return}
    const item={blob:file,type:file.type,name:file.name,preview:URL.createObjectURL(file)};
    target==='chat'?setChatMedia(item):setMedia(item);
    e.target.value='';
  }
  async function uploadMedia(item,bucket='nova-media',recipientId=null){
    if(!item)return null;
    const ext=(item.type.split('/')[1]||'jpg').replace('jpeg','jpg').replace('svg+xml','png');
    const filename=Date.now()+'-'+Math.random().toString(36).slice(2,8)+'.'+ext;const path=bucket==='nova-chat'?session.user.id+'/'+recipientId+'/'+filename:session.user.id+'/'+filename;
    const {error}=await supabase.storage.from(bucket).upload(path,item.blob,{contentType:item.type||'image/jpeg',upsert:false});
    if(error)throw error;
    return bucket==='nova-media'?supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl:path;
  }
  async function publish(e){
    e.preventDefault();if((!draft.trim()&&!media)||!session)return;
    setBusy(true);setNotice('');
    try{
      const mediaUrl=media?await uploadMedia(media):null;
      const {error}=await supabase.from('posts').insert({user_id:session.user.id,content:draft.trim(),media_url:mediaUrl,media_type:media?'image':null,visibility:'public'});
      if(error)throw error;
      setDraft('');setMedia(null);setNotice('Your moment is live ✨');await loadPosts();setTab('home');
    }catch(e){setNotice(errorText(e))}
    setBusy(false);
  }
  async function toggleLike(post){
    const liked=post.likes?.some(x=>x.user_id===session.user.id);
    const result=liked?await supabase.from('likes').delete().eq('post_id',post.id).eq('user_id',session.user.id):await supabase.from('likes').insert({post_id:post.id,user_id:session.user.id});
    if(result.error)setNotice(result.error.message);else loadPosts();
  }
  async function updateProfile(e){
    e.preventDefault();setBusy(true);
    const {error}=await supabase.from('profiles').update({username:username.toLowerCase().replace(/[^a-z0-9_]/g,''),full_name:fullName}).eq('id',session.user.id);
    setBusy(false);setNotice(error?.message||'Profile updated.');loadProfile();
  }
  async function searchUsers(value){
    setUserSearch(value);
    if(value.trim().length<2){setUserResults([]);return}
    const {data,error}=await supabase.from('profiles').select('id,username,full_name,avatar_url,is_verified').neq('id',session.user.id).or('username.ilike.%'+value+'%,full_name.ilike.%'+value+'%').limit(15);
    if(error)setNotice(error.message);else setUserResults(data||[]);
  }
  async function sendMessage(e,sticker=null){
    e?.preventDefault();if(!chatUser)return;
    if(!chatText.trim()&&!chatMedia&&!sticker)return;
    setBusy(true);
    try{
      const mediaUrl=chatMedia?await uploadMedia(chatMedia,'nova-chat',chatUser.id):null;
      const {error}=await supabase.from('messages').insert({sender_id:session.user.id,receiver_id:chatUser.id,content:chatText.trim(),media_url:mediaUrl,sticker});
      if(error)throw error;
      setChatText('');setChatMedia(null);setShowStickers(false);await loadConversation(chatUser.id);
    }catch(e){setNotice(errorText(e))}
    setBusy(false);
  }
  async function openComments(post){
    setCommentsPost(post);
    const {data,error}=await supabase.from('comments').select('*').eq('post_id',post.id).order('created_at',{ascending:true}).limit(100);
    if(error)setNotice(error.message);else{
      const ids=[...new Set((data||[]).map(c=>c.user_id))];
      const {data:ps}=ids.length?await supabase.from('profiles').select('id,username,full_name').in('id',ids):{data:[]};
      setComments((data||[]).map(c=>({...c,author:(ps||[]).find(p=>p.id===c.user_id)})));
    }
  }
  async function addComment(e){
    e.preventDefault();if(!commentDraft.trim()||!commentsPost)return;
    const {error}=await supabase.from('comments').insert({post_id:commentsPost.id,user_id:session.user.id,content:commentDraft.trim()});
    if(error)setNotice(error.message);else{setCommentDraft('');openComments(commentsPost)}
  }
  async function toggleFollow(person){
    const followed=person.followed;
    const result=followed?await supabase.from('follows').delete().eq('follower_id',session.user.id).eq('following_id',person.id):await supabase.from('follows').insert({follower_id:session.user.id,following_id:person.id});
    if(result.error)setNotice(result.error.message);else loadPeople();
  }

  if(!session)return <main className="auth-shell"><div className="auth-glow"/><div className="auth-logo">N<span>.</span></div><div className="eyebrow"><Sparkles size={14}/> YOUR WORLD. YOUR PEOPLE.</div><h1>Life looks better<br/>when it's <span>shared.</span></h1><p className="muted intro">A place for your moments, your people and everything worth remembering.</p><form className="auth-card" onSubmit={authenticate}><div className="switch"><button type="button" className={authMode==='login'?'active':''} onClick={()=>setAuthMode('login')}>Sign in</button><button type="button" className={authMode==='signup'?'active':''} onClick={()=>setAuthMode('signup')}>Create account</button></div>{authMode==='signup'&&<><label>Full name<input required value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Your name"/></label><label>Username<input required value={username} onChange={e=>setUsername(e.target.value)} placeholder="yourhandle"/></label></>}<label>Email address<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label><label>Password<input required minLength="6" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters"/></label><button className="primary full" disabled={busy}>{busy?<LoaderCircle className="spin"/>:authMode==='login'?'Sign in to NOVA':'Create my account'} <span>→</span></button>{notice&&<p className="notice">{notice}</p>}</form><p className="tiny muted">Made with purpose by Jayden Taguta.</p></main>;

  const visiblePosts=posts.filter(p=>(p.content||'').toLowerCase().includes(search.toLowerCase())||(p.profiles?.username||'').toLowerCase().includes(search.toLowerCase()));
  const visibleReels=reels.filter(r=>r.reel_type===reelFilter);
  const ownPosts=posts.filter(p=>p.user_id===session.user.id);
  const avatar=(p,size='')=><div className={'avatar '+size}>{p?.avatar_url?<img src={p.avatar_url} alt=""/>:initials(p?.full_name||p?.username||'N')}</div>;
  const postCard=post=><article className="post-card" key={post.id}><div className="post-head"><button className="avatar-button" onClick={()=>setTab('profile')}>{avatar(post.profiles)}</button><div className="post-author"><b>{post.profiles?.full_name||post.profiles?.username||'NOVA member'} {post.profiles?.is_verified&&<span className="verified">✓</span>}</b><small>@{post.profiles?.username||'member'} · {dateLabel(post.created_at)}</small></div><button className="plain-icon"><MoreHorizontal/></button></div>{post.content&&<p className="post-content">{post.content}</p>}{post.media_url&&<div className="post-image-wrap"><img className="post-image" src={post.media_url} alt="Shared moment" loading="lazy"/></div>}<div className="post-actions"><button className={post.likes?.some(x=>x.user_id===session.user.id)?'liked':''} onClick={()=>toggleLike(post)}><Heart size={22}/><span>{post.likes?.length||0}</span></button><button onClick={()=>openComments(post)}><MessageCircle size={22}/><span>Comment</span></button><button onClick={()=>{setChatUser(post.profiles);setTab('messages')}}><Send size={20}/></button><button className="save-action"><Bookmark size={21}/></button></div><div className="post-caption"><b>{post.profiles?.username||'member'}</b> {post.content}</div></article>;

  return <div className="nova-app">
    <header className="mobile-top"><button className="wordmark" onClick={()=>setTab('home')}>NOVA<span>.</span></button><div className="top-icons"><button onClick={()=>setTab('explore')}><Search/></button><button onClick={()=>{setTab('messages');setChatUser(null)}}><MessageCircle/></button></div></header>
    <aside className="sidebar"><button className="wordmark" onClick={()=>setTab('home')}>NOVA<span>.</span></button><nav>{[['home',Home,'Home'],['reels',Film,'Reels'],['live',Radio,'Live'],['explore',Compass,'Explore'],['create',Plus,'Create'],['messages',MessageCircle,'Messages'],['assistant',Bot,'NOVA AI'],['notifications',Bell,'Activity'],['profile',UserRound,'Profile']].map(([key,Icon,label])=><button key={key} className={tab===key?'selected':''} onClick={()=>{setTab(key);if(key==='create')setMedia(null)}}><Icon size={21}/>{label}</button>)}</nav><button className="primary compose-side" onClick={()=>setTab('create')}>＋ Create post</button><div className="side-user">{avatar(profile)}<div><b>{profile?.full_name||profile?.username||'NOVA member'}</b><small>@{profile?.username||'member'}</small></div><button className="plain-icon" title="Sign out" onClick={()=>supabase.auth.signOut()}><LogOut size={17}/></button></div></aside>
    <main className="main-content">
      <div className="page-top"><div><div className="eyebrow">YOUR SOCIAL UNIVERSE</div><h1>{tab==='home'?'Home':tab==='reels'?'NOVA Reels':tab==='explore'?'Discover':tab==='create'?'Create a moment':tab==='messages'?'Messages':tab==='assistant'?'NOVA AI':tab==='live'?'NOVA Live':tab==='profile'?'Your profile':'Activity'}</h1></div>{tab!=='messages'&&<button className="top-profile" onClick={()=>setTab('profile')}>{avatar(profile)}</button>}</div>

      {tab==='home'&&<><section className="stories"><button className="story add-story" onClick={()=>setTab('create')}><span className="story-ring add-ring"><Plus/></span><small>Your story</small></button>{people.slice(0,12).map(p=><button className="story" key={p.id} onClick={()=>{setUserSearch(p.username);setTab('explore')}}><span className="story-ring">{avatar(p)}</span><small>{p.username||'nova_user'}</small></button>)}</section><div className="feed-toolbar"><span>For you</span><button onClick={loadPosts}>Latest <span>⌄</span></button></div>{busy&&!posts.length?<div className="loading"><LoaderCircle className="spin"/> Loading your feed…</div>:visiblePosts.map(postCard)}{!visiblePosts.length&&!busy&&<div className="empty"><Sparkles/><h3>Your story starts here</h3><p>Share the first photo or moment with the NOVA community.</p><button className="primary" onClick={()=>setTab('create')}>Create your first post</button></div>}</>}

      {tab==='reels'&&<section className="reels-page"><div className="reels-topline"><div><span className="eyebrow">SHORT VIDEOS · REAL PEOPLE</span><h2>Explore the moment.</h2></div><button className="primary reel-create-btn" onClick={()=>setShowReelComposer(!showReelComposer)}><Video size={17}/> Create Reel</button></div><div className="reel-tabs"><button className={reelFilter==='for_you'?'active':''} onClick={()=>setReelFilter('for_you')}><Play size={15}/> For You</button><button className={reelFilter==='educational'?'active':''} onClick={()=>setReelFilter('educational')}><GraduationCap size={16}/> Educational</button></div>{showReelComposer&&<form className="reel-composer" onSubmit={publishReel}><div className="reel-composer-head"><b>Publish a Reel</b><small>Share a short video with NOVA</small></div><button type="button" className="reel-file-pick" onClick={()=>reelFileInput.current?.click()}>{reelVideo?<><Video/> {reelVideo.name}</>:<><Film/> Choose a video from your phone</>}</button>{reelVideo&&<video className="reel-preview" src={reelVideo.preview} controls playsInline/>}<textarea value={reelCaption} onChange={e=>setReelCaption(e.target.value)} placeholder="Add a caption…" rows="2"/><div className="reel-type-picker"><button type="button" className={reelType==='for_you'?'active':''} onClick={()=>setReelType('for_you')}>For You</button><button type="button" className={reelType==='educational'?'active':''} onClick={()=>setReelType('educational')}>Educational</button></div><button className="primary" disabled={busy||!reelVideo}>{busy?<LoaderCircle className="spin"/>:'Publish Reel'} <Send size={16}/></button></form>}<div className="reel-feed">{visibleReels.map(r=><article className="reel-card" key={r.id}><video src={r.video_url} controls playsInline loop preload="metadata"/><div className="reel-caption"><span className="reel-category">{r.reel_type==='educational'?'✦ EDUCATIONAL':'✦ FOR YOU'}</span><b>@{r.profiles?.username||'nova_member'}</b><p>{r.caption}</p></div></article>)}</div>{!visibleReels.length&&<div className="empty reel-empty"><Film/><h3>No Reels here yet</h3><p>Be the first to share a short video in this channel.</p><button className="primary" onClick={()=>setShowReelComposer(true)}>Create the first Reel</button></div>}</section>}

      {tab==='assistant'&&<section className="assistant-page"><div className="assistant-hero"><div className="assistant-orb"><Bot size={30}/></div><span className="eyebrow">YOUR NOVA COMPANION</span><h2>Meet NOVA AI.</h2><p>Think clearly. Learn faster. Create boldly.</p><small>AI assistant · Powered by OpenAI when connected</small></div><div className="assistant-chat">{assistantMessages.map((m,i)=><div key={i} className={'assistant-line '+m.role}><div className="assistant-avatar">{m.role==='assistant'?<Sparkles size={15}/>:initials(profile?.full_name||profile?.username)}</div><div className="assistant-bubble">{m.content}</div></div>)}{assistantBusy&&<div className="assistant-line assistant"><div className="assistant-avatar"><Sparkles size={15}/></div><div className="assistant-bubble typing-dots"><i/><i/><i/></div></div>}<div ref={assistantEndRef}/></div><form className="assistant-compose" onSubmit={askNOVA}><input value={assistantDraft} onChange={e=>setAssistantDraft(e.target.value)} placeholder="Ask NOVA anything…"/><button className="primary" disabled={assistantBusy||!assistantDraft.trim()}><Send size={17}/></button></form><p className="assistant-disclaimer">AI can make mistakes. Check important information.</p></section>}

      {tab==='live'&&<section className="live-page"><div className="live-hero"><div className="live-icon"><Radio size={30}/></div><span className="eyebrow">REAL PEOPLE · REAL TIME</span><h2>Go live on NOVA.</h2><p>Host a conversation, teach a skill or connect with your community in real time.</p><div className="live-status"><span/> LIVE BROADCASTING SETUP</div></div><div className="live-info-grid"><article><Radio/><b>Live rooms</b><p>Host interactive broadcasts and invite your community.</p></article><article><ShieldCheck/><b>Safer community</b><p>Age-aware controls, reporting and moderation for shared content.</p></article></div><div className="live-setup-note"><b>Broadcasting is not switched on yet.</b><p>Live video needs a streaming provider and secure stream credentials. I’ve prepared the NOVA Live entry point; the actual camera-to-viewer broadcast must be connected before it can safely go public.</p></div></section>}

      {tab==='create'&&<section className="create-panel"><div className="create-title"><div>{avatar(profile)}</div><div><b>{profile?.full_name||'Your moment'}</b><small>Share with everyone</small></div></div><form onSubmit={publish}><textarea value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Write a caption… what's happening?" rows="4"/>{media&&<div className="media-preview"><img src={media.preview} alt="Selected upload"/><button type="button" onClick={()=>setMedia(null)}><X/></button></div>}<div className="media-tools"><button type="button" onClick={()=>chooseMedia('gallery')}><Images/> Gallery</button><button type="button" onClick={()=>chooseMedia('camera')}><CameraIcon/> Camera</button><span>Up to 10 MB · JPG, PNG, WEBP</span></div><button className="primary publish-button" disabled={busy||(!draft.trim()&&!media)}>{busy?<LoaderCircle className="spin"/>:'Share post'} <Send size={17}/></button></form></section>}

      {tab==='explore'&&<><div className="search-field"><Search/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search posts and people"/></div><h3 className="section-title">People you may know</h3><div className="people-grid">{people.slice(0,12).map(p=><div className="person-card" key={p.id}>{avatar(p,'person-avatar')}<b>{p.full_name||p.username}</b><small>@{p.username}</small><button onClick={()=>{setChatUser(p);setTab('messages')}}><MessageCircle size={15}/> Message</button></div>)}</div><h3 className="section-title">Discover moments</h3><div className="explore-grid">{visiblePosts.filter(p=>p.media_url).map(p=><button key={p.id} onClick={()=>setTab('home')}><img src={p.media_url} alt="Community post"/></button>)}</div></>}

      {tab==='messages'&&<section className="messages-layout">{chatUser?<div className="chat-panel"><div className="chat-head"><button className="back-btn" onClick={()=>setChatUser(null)}><ArrowLeft/></button>{avatar(chatUser)}<div><b>{chatUser.full_name||chatUser.username}</b><small>@{chatUser.username}</small></div></div><div className="chat-stream">{chatMessages.map(m=><div className={'message-row '+(m.sender_id===session.user.id?'mine':'theirs')} key={m.id}><div className="message-bubble">{m.content&&<p>{m.content}</p>}{m.media_url&&<img src={m.media_url} alt="Shared image"/>}{m.sticker&&<div className="chat-sticker">{m.sticker}</div>}<small>{new Date(m.created_at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</small></div></div>)}</div>{chatMedia&&<div className="chat-media-preview"><img src={chatMedia.preview} alt="Attachment"/><button onClick={()=>setChatMedia(null)}><X/></button></div>}<form className="chat-compose" onSubmit={sendMessage}><button type="button" onClick={()=>chooseMedia('gallery','chat')}><ImagePlus/></button><button type="button" onClick={()=>chooseMedia('camera','chat')}><CameraIcon/></button><input value={chatText} onChange={e=>setChatText(e.target.value)} placeholder="Message…"/><button type="button" onClick={()=>setShowStickers(!showStickers)}><Smile/></button><button className="send-btn" disabled={busy||(!chatText.trim()&&!chatMedia)}><Send/></button></form>{showStickers&&<div className="sticker-picker">{STICKERS.map(s=><button key={s} onClick={()=>sendMessage(null,s)}>{s}</button>)}</div>}</div>:<div className="inbox-panel"><div className="inbox-search"><Search/><input value={userSearch} onChange={e=>searchUsers(e.target.value)} placeholder="Find people by name or username"/></div>{userResults.length>0&&<div className="search-results">{userResults.map(p=><button key={p.id} onClick={()=>{setChatUser(p);setUserResults([]);setUserSearch('')}}>{avatar(p)}<span><b>{p.full_name||p.username}</b><small>@{p.username}</small></span><MessageCircle/></button>)}</div>}<h3>Recent chats</h3>{inbox.map(item=><button className="inbox-item" key={item.user.id} onClick={()=>setChatUser(item.user)}>{avatar(item.user)}<span><b>{item.user.full_name||item.user.username}</b><small>{item.last.media_url?'📷 Photo':item.last.sticker||item.last.content||'Message'}</small></span><time>{dateLabel(item.last.created_at)}</time></button>)}{!inbox.length&&<div className="empty"><MessageCircle/><h3>Your conversations live here</h3><p>Search for someone above and say hello.</p></div>}</div>}</section>}

      {tab==='profile'&&<section className="profile-page"><div className="profile-cover"/><div className="profile-details">{avatar(profile,'profile-avatar')}<div className="profile-heading"><h2>{profile?.full_name||'NOVA member'}</h2><span>@{profile?.username||'member'}</span></div><p>{profile?.bio||'Sharing my world on NOVA.'}</p><div className="profile-stats"><span><b>{ownPosts.length}</b> posts</span><span><b>{people.length}</b> discoverable people</span></div><form className="edit-profile" onSubmit={updateProfile}><input value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Display name"/><input value={username} onChange={e=>setUsername(e.target.value)} placeholder="Username"/><button className="primary" disabled={busy}>Save profile</button></form><button className="signout-btn" onClick={()=>supabase.auth.signOut()}><LogOut size={16}/> Sign out</button></div><div className="gallery-heading"><Grid3X3/><b>Your gallery</b></div><div className="gallery-grid">{ownPosts.filter(p=>p.media_url).map(p=><img key={p.id} src={p.media_url} alt="Your post"/>)}{!ownPosts.some(p=>p.media_url)&&<p>Your photos will appear here after you share them.</p>}</div></section>}

      {tab==='notifications'&&<div className="empty"><Bell/><h3>You're all caught up</h3><p>New activity will appear here.</p></div>}
      <footer className="creator-footer"><span>© 2026 NOVA SOCIAL</span><span>Created with vision by <b>Jayden Taguta</b></span><small>Made for moments. Built to connect.</small></footer>
    </main>
    <nav className="mobile-nav">{[['home',Home],['reels',Film],['live',Radio],['explore',Compass],['create',Plus],['messages',MessageCircle],['assistant',Bot],['profile',UserRound]].map(([key,Icon])=><button key={key} className={tab===key?'selected':''} onClick={()=>{setTab(key);if(key==='messages')setChatUser(null)}}><Icon size={22}/></button>)}</nav>
    <input ref={fileInput} className="hidden-input" type="file" accept="image/*" onChange={e=>onFileSelected(e,'post')}/>
    <input ref={chatFileInput} className="hidden-input" type="file" accept="image/*" onChange={e=>onFileSelected(e,'chat')}/>
    <input ref={reelFileInput} className="hidden-input" type="file" accept="video/mp4,video/webm,video/quicktime" onChange={onReelSelected}/>
    {commentsPost&&<div className="modal-backdrop" onClick={()=>setCommentsPost(null)}><section className="comments-modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><b>Comments</b><button onClick={()=>setCommentsPost(null)}><X/></button></div><div className="comments-list">{comments.map(c=><p key={c.id}><b>{c.author?.username||'member'}</b> {c.content}</p>)}{!comments.length&&<p className="muted">Be the first to comment.</p>}</div><form onSubmit={addComment}><input value={commentDraft} onChange={e=>setCommentDraft(e.target.value)} placeholder="Add a comment…"/><button disabled={!commentDraft.trim()}>Post</button></form></section></div>}
    {notice&&<button className="toast" onClick={()=>setNotice('')}>{notice}<b> ×</b></button>}
  </div>;
}
