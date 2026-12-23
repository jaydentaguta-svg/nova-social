import { useEffect, useRef, useState } from 'react';
import { supabase } from './supabase';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';
import { Contacts } from '@skektec/capacitor-contacts';
import {
  Heart, MessageCircle, Home, Compass, UserRound, LogOut, Send, Sparkles,
  ImagePlus, LoaderCircle, Bell, Search, Plus, Camera as CameraIcon, Images,
  MessageSquare, Bookmark, MoreHorizontal, ArrowLeft, Smile, X, Grid3X3,
  UserPlus, Check, Settings, WandSparkles, Film, Play, GraduationCap, Video, Bot, Radio, ShieldCheck,
  VolumeX, Users, ContactRound, Camera as CameraGlyph, RotateCcw, Image as ImageGlyph,
  Repeat2, Share2, MoreVertical, Volume2, Zap, Grid2X2, ZoomIn, SlidersHorizontal
} from 'lucide-react';

const STICKERS = ['❤️','😂','🔥','😍','🥹','👏','✨','🙌','💯','🌻','🫶','🎉'];
const initials = (s='N') => String(s || 'N').trim().slice(0,1).toUpperCase();
const dateLabel = value => new Date(value).toLocaleDateString(undefined,{month:'short',day:'numeric'});
const errorText = e => e?.message || 'Something went wrong. Please try again.';

export default function App(){
  const [session,setSession]=useState(null),[profile,setProfile]=useState(null),[posts,setPosts]=useState([]),[people,setPeople]=useState([]);
  const [authReady,setAuthReady]=useState(false),[splashVisible,setSplashVisible]=useState(true),[appLocked,setAppLocked]=useState(false),[biometricAvailable,setBiometricAvailable]=useState(false),[securityBusy,setSecurityBusy]=useState(false);
  const [tab,setTabState]=useState('home'),[authMode,setAuthMode]=useState('login'),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[username,setUsername]=useState(''),[fullName,setFullName]=useState('');
  const [draft,setDraft]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[search,setSearch]=useState('');
  const [media,setMedia]=useState(null),[chatUser,setChatUser]=useState(null),[chatMessages,setChatMessages]=useState([]),[chatText,setChatText]=useState(''),[chatMedia,setChatMedia]=useState(null),[userSearch,setUserSearch]=useState(''),[userResults,setUserResults]=useState([]),[inbox,setInbox]=useState([]);
  const [commentsPost,setCommentsPost]=useState(null),[comments,setComments]=useState([]),[commentDraft,setCommentDraft]=useState(''),[showStickers,setShowStickers]=useState(false);
  const [reels,setReels]=useState([]),[reelFilter,setReelFilter]=useState('for_you'),[reelVideo,setReelVideo]=useState(null),[reelCaption,setReelCaption]=useState(''),[showReelComposer,setShowReelComposer]=useState(false),[reelType,setReelType]=useState('for_you');
  const [reelCommentTarget,setReelCommentTarget]=useState(null),[reelComments,setReelComments]=useState([]),[reelCommentDraft,setReelCommentDraft]=useState(''),[reelHiddenIds,setReelHiddenIds]=useState([]),[reelMenuId,setReelMenuId]=useState(null);
  const [cameraOpen,setCameraOpen]=useState(false),[cameraFacing,setCameraFacing]=useState('user'),[cameraFilter,setCameraFilter]=useState('none'),[cameraMode,setCameraMode]=useState('photo'),[recording,setRecording]=useState(false),[cameraPermissionError,setCameraPermissionError]=useState(''),[flashOn,setFlashOn]=useState(false),[cameraZoom,setCameraZoom]=useState(1),[showCameraGrid,setShowCameraGrid]=useState(false);
  const [chatSection,setChatSection]=useState('chats'),[statuses,setStatuses]=useState([]),[statusDraft,setStatusDraft]=useState(''),[groups,setGroups]=useState([]),[myGroupIds,setMyGroupIds]=useState([]),[activeGroup,setActiveGroup]=useState(null),[groupMessages,setGroupMessages]=useState([]),[groupDraft,setGroupDraft]=useState(''),[groupName,setGroupName]=useState(''),[groupDescription,setGroupDescription]=useState('');
  const [deviceContacts,setDeviceContacts]=useState([]),[contactsSearch,setContactsSearch]=useState(''),[contactsLoading,setContactsLoading]=useState(false),[selectedContact,setSelectedContact]=useState(null);
  const [bioDraft,setBioDraft]=useState(''),[isPrivate,setIsPrivate]=useState(false),[scrolled,setScrolled]=useState(false),[feedMode,setFeedMode]=useState('for_you'),[profileGridMode,setProfileGridMode]=useState('posts'),[postMenuId,setPostMenuId]=useState(null),[profileEditOpen,setProfileEditOpen]=useState(false),[profilePhoto,setProfilePhoto]=useState(null);
  const [photoEdits,setPhotoEdits]=useState({brightness:100,contrast:100,saturation:100,rotation:0});
  const fileInput=useRef(null),chatFileInput=useRef(null),reelFileInput=useRef(null),profilePhotoInput=useRef(null),cameraVideoRef=useRef(null),cameraStreamRef=useRef(null),mediaRecorderRef=useRef(null),recordedChunksRef=useRef([]),touchStartX=useRef(0);
  const navigationHistory=useRef([]);
  const setTab=(next)=>setTabState(current=>{const target=typeof next==='function'?next(current):next;if(target!==current){navigationHistory.current.push(current);if(navigationHistory.current.length>30)navigationHistory.current.shift()}return target});

  useEffect(()=>{
    supabase.auth.getSession().then(({data})=>{setSession(data.session);setAppLocked(!!data.session&&localStorage.getItem('nova_biometric_lock')==='enabled'&&Capacitor.isNativePlatform());setAuthReady(true)}).catch(()=>setAuthReady(true));
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>{setSession(s);if(s&&localStorage.getItem('nova_biometric_lock')==='enabled'&&Capacitor.isNativePlatform())setAppLocked(true);if(!s)setAppLocked(false)});
    return()=>subscription.unsubscribe();
  },[]);
  useEffect(()=>{const timer=setTimeout(()=>setSplashVisible(false),1750);return()=>clearTimeout(timer)},[]);
  useEffect(()=>{
    if(!Capacitor.isNativePlatform())return;
    let active=true,listener=null;
    CapacitorApp.addListener('backButton',()=>{
      if(tab!=='home'){
        let previous=navigationHistory.current.pop();
        while(previous===tab&&navigationHistory.current.length)previous=navigationHistory.current.pop();
        setTabState(previous||'home');
        return;
      }
      if(navigationHistory.current.length){setTabState(navigationHistory.current.pop()||'home');return;}
      CapacitorApp.minimizeApp();
    }).then(handle=>{if(active)listener=handle;else handle.remove()}).catch(()=>{});
    return()=>{active=false;listener?.remove()};
  },[tab]);

  useEffect(()=>{if(session&&Capacitor.isNativePlatform()){BiometricAuth.checkBiometry().then(result=>setBiometricAvailable(!!result.isAvailable)).catch(()=>setBiometricAvailable(false))}},[session]);
  useEffect(()=>{if(session){loadProfile();loadPosts();loadPeople();loadInbox()}else{setProfile(null);setPosts([]);setPeople([])}},[session]);
  useEffect(()=>{if(tab==='messages' && !chatUser)loadInbox()},[tab]);
  useEffect(()=>{if(tab==='reels')loadReels()},[tab]);
  useEffect(()=>{if(tab==='messages'&&chatSection==='status')loadStatuses();if(tab==='messages'&&chatSection==='communities')loadGroups()},[tab,chatSection]);
  useEffect(()=>{if(activeGroup)loadGroupMessages(activeGroup.id)},[activeGroup]);
  useEffect(()=>{if(profile){setBioDraft(profile.bio||'');setIsPrivate(!!profile.is_private)}},[profile]);
  useEffect(()=>{const onScroll=()=>setScrolled(window.scrollY>24);window.addEventListener('scroll',onScroll,{passive:true});return()=>window.removeEventListener('scroll',onScroll)},[]);
  useEffect(()=>{if(tab!=='reels')return;const videos=[...document.querySelectorAll('.reel-screen video')];videos.forEach(v=>{v.muted=true;v.playsInline=true});const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{const v=entry.target;if(entry.isIntersecting&&entry.intersectionRatio>=.68)v.play().catch(()=>{});else v.pause()}),{threshold:[0,.25,.68,1]});videos.forEach(v=>observer.observe(v));return()=>{observer.disconnect();videos.forEach(v=>v.pause())}},[tab,reels,reelFilter]);
  useEffect(()=>{if(!cameraOpen)return;let cancelled=false;setCameraPermissionError('');if(!navigator.mediaDevices?.getUserMedia){setCameraPermissionError('This device or browser does not support in-app camera access.');return}navigator.mediaDevices.getUserMedia({video:{facingMode:cameraFacing,width:{ideal:1920},height:{ideal:1080}},audio:cameraMode==='video'}).then(stream=>{if(cancelled){stream.getTracks().forEach(t=>t.stop());return}cameraStreamRef.current=stream;if(cameraVideoRef.current){cameraVideoRef.current.srcObject=stream;cameraVideoRef.current.play().catch(()=>{})}}).catch(err=>setCameraPermissionError(err?.name==='NotAllowedError'?'Camera or microphone permission was denied. Tap Allow access to try again, or enable it in Android app permissions.':'NOVA could not access the camera. Check camera availability and permissions, then try again.'));return()=>{cancelled=true;cameraStreamRef.current?.getTracks().forEach(t=>t.stop());cameraStreamRef.current=null}},[cameraOpen,cameraFacing,cameraMode]);
  useEffect(()=>{if(!reelCommentTarget)return;const channel=supabase.channel('nova-reel-comments-'+reelCommentTarget.id).on('postgres_changes',{event:'*',schema:'public',table:'reel_comments',filter:'reel_id=eq.'+reelCommentTarget.id},()=>loadReelComments(reelCommentTarget.id)).subscribe();return()=>{supabase.removeChannel(channel)}},[reelCommentTarget]);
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
    const {data,error}=await supabase.from('posts').select('*, profiles(id,username,full_name,avatar_url,is_verified), likes(id,user_id), post_saves(user_id)').order('created_at',{ascending:false}).limit(80);
    if(error)setNotice(error.message);else setPosts(data||[]);
    setBusy(false);
  }
  async function loadReels(){
    const {data,error}=await supabase.from('reels').select('*, profiles(id,username,full_name,avatar_url), reel_likes(user_id), reel_comments(id), reel_reposts(user_id), reel_saves(user_id)').order('created_at',{ascending:false}).limit(80);
    if(error)setNotice(error.message);else setReels(data||[]);
  }

  async function loadReelComments(reelId){const {data,error}=await supabase.from('reel_comments').select('*, profiles(id,username,full_name,avatar_url)').eq('reel_id',reelId).order('created_at',{ascending:true}).limit(150);if(error)setNotice(error.message);else setReelComments(data||[])}
  async function openReelComments(reel){setReelCommentTarget(reel);setReelCommentDraft('');await loadReelComments(reel.id)}
  async function addReelComment(e){e.preventDefault();if(!reelCommentTarget||!reelCommentDraft.trim())return;const {error}=await supabase.from('reel_comments').insert({reel_id:reelCommentTarget.id,user_id:session.user.id,content:reelCommentDraft.trim()});if(error)setNotice(error.message);else{setReelCommentDraft('');await loadReelComments(reelCommentTarget.id);loadReels()}}
  async function toggleReelLike(reel){const liked=reel.reel_likes?.some(x=>x.user_id===session.user.id);const result=liked?await supabase.from('reel_likes').delete().eq('reel_id',reel.id).eq('user_id',session.user.id):await supabase.from('reel_likes').insert({reel_id:reel.id,user_id:session.user.id});if(result.error)setNotice(result.error.message);else loadReels()}
  async function toggleReelRepost(reel){const reposted=reel.reel_reposts?.some(x=>x.user_id===session.user.id);const result=reposted?await supabase.from('reel_reposts').delete().eq('reel_id',reel.id).eq('user_id',session.user.id):await supabase.from('reel_reposts').insert({reel_id:reel.id,user_id:session.user.id});if(result.error)setNotice(result.error.message);else{setNotice(reposted?'Repost removed.':'Reposted to your NOVA profile.');loadReels()}}
  async function toggleReelSave(reel){const saved=reel.reel_saves?.some(x=>x.user_id===session.user.id);const result=saved?await supabase.from('reel_saves').delete().eq('reel_id',reel.id).eq('user_id',session.user.id):await supabase.from('reel_saves').insert({reel_id:reel.id,user_id:session.user.id});if(result.error)setNotice(result.error.message);else{setNotice(saved?'Removed from saved videos.':'Saved to your collection.');loadReels()}}
  async function shareReel(reel){const shareData={title:'NOVA Reel',text:reel.caption||'Watch this NOVA Reel',url:reel.video_url};try{if(navigator.share)await navigator.share(shareData);else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(reel.video_url);setNotice('Reel link copied.')}else setNotice('Sharing is not available on this device.')}catch(e){if(e?.name!=='AbortError')setNotice('Could not share this Reel right now.')}}
  async function requestCameraAgain(){setCameraPermissionError('');try{const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:cameraFacing,width:{ideal:1920},height:{ideal:1080}},audio:cameraMode==='video'});cameraStreamRef.current=stream;if(cameraVideoRef.current){cameraVideoRef.current.srcObject=stream;await cameraVideoRef.current.play()}}catch(e){setCameraPermissionError(e?.name==='NotAllowedError'?'Permission is still blocked. Enable Camera and Microphone for NOVA in Android app permissions.':'Could not open the camera. Please try again.')}}
  async function setCameraFlash(){const track=cameraStreamRef.current?.getVideoTracks?.()[0];const capabilities=track?.getCapabilities?.();if(!capabilities?.torch){setNotice('Flash is not supported by this camera.');return}try{await track.applyConstraints({advanced:[{torch:!flashOn}]});setFlashOn(!flashOn)}catch{setNotice('Flash could not be changed on this camera.')}}
  async function applyCameraZoom(value){setCameraZoom(value)}
  async function loadStatuses(){const {data,error}=await supabase.from('statuses').select('*, profiles!statuses_user_id_profiles_fkey(id,username,full_name,avatar_url)').gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false}).limit(60);if(error)setNotice(error.message);else setStatuses(data||[])}
  async function loadGroups(){const [{data:gs,error},{data:members}]=await Promise.all([supabase.from('chat_groups').select('*').order('created_at',{ascending:false}).limit(80),supabase.from('chat_group_members').select('group_id').eq('user_id',session.user.id)]);if(error){setNotice(error.message);return}setGroups(gs||[]);setMyGroupIds((members||[]).map(m=>m.group_id))}
  async function loadGroupMessages(groupId){const {data,error}=await supabase.from('chat_group_messages').select('*').eq('group_id',groupId).order('created_at',{ascending:true}).limit(250);if(error)setNotice(error.message);else setGroupMessages(data||[])}
  async function createStatus(e){e.preventDefault();if(!statusDraft.trim())return;const {error}=await supabase.from('statuses').insert({user_id:session.user.id,content:statusDraft.trim()});if(error)setNotice(error.message);else{setStatusDraft('');setNotice('Your status is live for 24 hours.');loadStatuses()}}
  async function createGroup(e){e.preventDefault();if(!groupName.trim())return;const {data,error}=await supabase.from('chat_groups').insert({name:groupName.trim(),description:groupDescription.trim(),created_by:session.user.id,is_community:true,is_private:false}).select().single();if(error){setNotice(error.message);return}const {error:memberError}=await supabase.from('chat_group_members').insert({group_id:data.id,user_id:session.user.id,role:'owner'});if(memberError){setNotice(memberError.message);return}setGroupName('');setGroupDescription('');await loadGroups();setActiveGroup(data)}
  async function joinGroup(group){const {error}=await supabase.from('chat_group_members').insert({group_id:group.id,user_id:session.user.id});if(error&&error.code!=='23505')setNotice(error.message);else{await loadGroups();setActiveGroup(group)}}
  async function sendGroupMessage(e){e.preventDefault();if(!activeGroup||!groupDraft.trim())return;const {error}=await supabase.from('chat_group_messages').insert({group_id:activeGroup.id,sender_id:session.user.id,content:groupDraft.trim()});if(error)setNotice(error.message);else{setGroupDraft('');loadGroupMessages(activeGroup.id)}}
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
  async function toggleBiometricLock(){
    if(!Capacitor.isNativePlatform()){setNotice('Fingerprint unlock is available in the installed Android app, not in a regular browser.');return}
    setSecurityBusy(true);
    try{
      if(localStorage.getItem('nova_biometric_lock')==='enabled'){localStorage.removeItem('nova_biometric_lock');setAppLocked(false);setNotice('Biometric app lock disabled.');}
      else{const check=await BiometricAuth.checkBiometry();if(!check.isAvailable)throw new Error('No enrolled fingerprint or supported biometric is available. Set up fingerprint security in Android settings first.');await BiometricAuth.authenticate({reason:'Unlock NOVA SOCIALS',allowDeviceCredential:true,androidTitle:'NOVA SOCIALS',androidSubtitle:'Confirm it is you'});localStorage.setItem('nova_biometric_lock','enabled');setNotice('Fingerprint / device credential lock enabled.');}
    }catch(e){setNotice(e?.message||'Could not update biometric security.')}
    setSecurityBusy(false);
  }
  async function unlockApp(){try{await BiometricAuth.authenticate({reason:'Unlock NOVA SOCIALS',allowDeviceCredential:true,androidTitle:'NOVA SOCIALS',androidSubtitle:'Confirm it is you'});setAppLocked(false)}catch(e){setNotice(e?.message||'Authentication was not completed.')}}
  async function authenticate(e){
    e.preventDefault();setBusy(true);setNotice('');
    let result;
    const cleanUsername=username.trim().replace(/^@/,'').toLowerCase();
    if(authMode==='signup'&&!/^[a-z0-9_]{3,20}$/.test(cleanUsername)){setBusy(false);setNotice('Choose a username with 3–20 letters, numbers or underscores.');return}
    if(authMode==='signup')result=await supabase.auth.signUp({email,password,options:{data:{username:cleanUsername,full_name:fullName}}});
    else result=await supabase.auth.signInWithPassword({email,password});
    setBusy(false);setNotice(result.error?.message||(authMode==='signup'?'Account created. Check your email if confirmation is enabled.':'Welcome back.'));
  }
  async function chooseMedia(source='gallery',target='post'){if(source==='camera'){setCameraMode('photo');setCameraOpen(true);return}(target==='chat'?chatFileInput:fileInput).current?.click()}
  function captureCamera(){const video=cameraVideoRef.current;if(!video||!cameraStreamRef.current)return;if(cameraMode==='video'){if(recording){mediaRecorderRef.current?.stop();setRecording(false);return}const mime=MediaRecorder.isTypeSupported('video/webm;codecs=vp9')?'video/webm;codecs=vp9':'video/webm';const recorder=new MediaRecorder(cameraStreamRef.current,{mimeType:mime});recordedChunksRef.current=[];recorder.ondataavailable=e=>{if(e.data.size)recordedChunksRef.current.push(e.data)};recorder.onstop=()=>{const blob=new Blob(recordedChunksRef.current,{type:'video/webm'});const preview=URL.createObjectURL(blob);setReelVideo({blob,name:'nova-reel.webm',preview,type:'video/webm'});setReelCaption('');setShowReelComposer(true);setCameraOpen(false);setTab('reels')};mediaRecorderRef.current=recorder;recorder.start();setRecording(true);return}const canvas=document.createElement('canvas');canvas.width=video.videoWidth||1080;canvas.height=video.videoHeight||1920;const ctx=canvas.getContext('2d');ctx.filter=cameraFilter;ctx.drawImage(video,0,0,canvas.width,canvas.height);canvas.toBlob(blob=>{if(!blob)return;const preview=URL.createObjectURL(blob);setMedia({blob,type:'image/jpeg',name:'nova-camera.jpg',preview});setCameraOpen(false);setTab('create')},'image/jpeg',.94)}
  function closeCamera(){if(recording){mediaRecorderRef.current?.stop();setRecording(false)}cameraStreamRef.current?.getTracks().forEach(t=>t.stop());cameraStreamRef.current=null;setFlashOn(false);setCameraOpen(false)}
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
    let uploadBlob=item.blob;
    if(bucket==='nova-media'&&item.type?.startsWith('image/')&&(photoEdits.brightness!==100||photoEdits.contrast!==100||photoEdits.saturation!==100||photoEdits.rotation!==0)){
      try{const image=new Image();image.src=item.preview;await image.decode();const rotated=Math.abs(photoEdits.rotation)%180===90;const canvas=document.createElement('canvas');canvas.width=rotated?image.height:image.width;canvas.height=rotated?image.width:image.height;const ctx=canvas.getContext('2d');ctx.filter='brightness('+photoEdits.brightness+'%) contrast('+photoEdits.contrast+'%) saturate('+photoEdits.saturation+'%)';ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(photoEdits.rotation*Math.PI/180);ctx.drawImage(image,-image.width/2,-image.height/2);uploadBlob=await new Promise(resolve=>canvas.toBlob(resolve,item.type,0.94))||item.blob}catch{uploadBlob=item.blob}
    }
    const ext=(item.type.split('/')[1]||'jpg').replace('jpeg','jpg').replace('svg+xml','png');
    const filename=Date.now()+'-'+Math.random().toString(36).slice(2,8)+'.'+ext;const path=bucket==='nova-chat'?session.user.id+'/'+recipientId+'/'+filename:session.user.id+'/'+filename;
    const {error}=await supabase.storage.from(bucket).upload(path,uploadBlob,{contentType:item.type||'image/jpeg',upsert:false});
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
  async function deletePostPermanently(post){
    if(post.user_id!==session.user.id)return;
    const confirmed=window.confirm('Permanently delete this post? This cannot be undone.');
    if(!confirmed)return;
    setBusy(true);
    try{
      const {error}=await supabase.from('posts').delete().eq('id',post.id).eq('user_id',session.user.id);
      if(error)throw error;
      if(post.media_url){try{const marker='/storage/v1/object/public/nova-media/';const at=post.media_url.indexOf(marker);if(at>=0){const path=decodeURIComponent(post.media_url.slice(at+marker.length).split('?')[0]);await supabase.storage.from('nova-media').remove([path]);}}catch(storageError){console.warn('Post removed; media cleanup may need retry.',storageError)}}
      setPosts(current=>current.filter(item=>item.id!==post.id));setPostMenuId(null);setNotice('Post permanently deleted.');
    }catch(error){setNotice(errorText(error))}
    setBusy(false);
  }
  async function togglePostSave(post){
    const saved=post.post_saves?.some(x=>x.user_id===session.user.id);
    const result=saved?await supabase.from('post_saves').delete().eq('post_id',post.id).eq('user_id',session.user.id):await supabase.from('post_saves').insert({post_id:post.id,user_id:session.user.id});
    if(result.error)setNotice(result.error.message);else await loadPosts();
  }
  async function sharePost(post){
    const url=window.location.origin+'/?post='+post.id;
    try{if(navigator.share)await navigator.share({title:'NOVA post',text:post.content||'Check out this post on NOVA',url});else{await navigator.clipboard.writeText(url);setNotice('Post link copied.')}}catch(e){if(e?.name!=='AbortError')setNotice('Could not share this post.')}
  }
  async function loadDeviceContacts(){
    if(!Capacitor.isNativePlatform()){setNotice('Contact access is available in the installed Android app.');return}
    setContactsLoading(true);setNotice('');
    try{
      const result=await Contacts.getContacts({projection:{name:true,phones:true}});
      const list=result?.contacts||[];
      setDeviceContacts(list.map(c=>({id:c.id,name:c.name?.display||c.name?.given||c.displayName||'Contact',phones:c.phones||c.phoneNumbers||[]})).filter(c=>c.phones.length));
      setNotice(list.length?'Contacts loaded on this device.':'No contacts with phone numbers were found.');
    }catch(error){setNotice(error?.message||'NOVA could not access your contacts. Check the permission and try again.')}
    setContactsLoading(false);
  }
  async function inviteDeviceContact(contact){
    const phone=contact.phones?.[0]?.number||contact.phones?.[0]?.value||'';
    const message='Hey '+contact.name+', join me on NOVA SOCIAL. Find me as @'+(profile?.username||'')+'. Let’s connect!';
    try{
      if(navigator.share){await navigator.share({title:'Join me on NOVA SOCIAL',text:message});}
      else if(navigator.clipboard){await navigator.clipboard.writeText(message);setNotice('Invitation copied. You can paste it into WhatsApp or SMS.');}
      else setNotice(message);
    }catch(error){if(error?.name!=='AbortError')setNotice(error?.message||'Could not open the share sheet.')}
  }
  async function updateProfile(e){
    e.preventDefault();setBusy(true);setNotice('');
    try{
      const cleanUsername=username.trim().replace(/^@/,'').toLowerCase();
      if(!/^[a-z0-9_]{3,20}$/.test(cleanUsername))throw new Error('Username must be 3–20 characters using letters, numbers or underscores.');
      const updates={username:cleanUsername,full_name:fullName.trim(),bio:bioDraft,is_private:isPrivate};
      if(profilePhoto)updates.avatar_url=await uploadMedia(profilePhoto,'nova-media');
      const {error}=await supabase.from('profiles').update(updates).eq('id',session.user.id);
      if(error)throw error;
      setProfilePhoto(null);setProfileEditOpen(false);setNotice('Profile updated successfully.');await loadProfile();
    }catch(error){setNotice(errorText(error))}
    setBusy(false);
  }
  function onProfilePhotoSelected(e){const file=e.target.files?.[0];if(!file)return;if(!file.type.startsWith('image/')){setNotice('Choose an image for your profile photo.');return}if(file.size>10*1024*1024){setNotice('Choose a profile photo smaller than 10 MB.');return}setProfilePhoto({blob:file,type:file.type,name:file.name,preview:URL.createObjectURL(file)});e.target.value='';}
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

  if(splashVisible||!authReady)return <main className="nova-splash"><div className="nova-splash-orbit orbit-a"/><div className="nova-splash-orbit orbit-b"/><div className="nova-splash-logo">N<span>.</span></div><div className="nova-splash-name">NOVA SOCIALS</div><div className="nova-splash-tagline">CONNECT · SHARE · DISCOVER</div><div className="nova-splash-loader"/></main>;
  if(session&&appLocked)return <main className="nova-lock-screen"><div className="nova-splash-logo">N<span>.</span></div><h1>Welcome back</h1><p>Your NOVA account is protected.</p><button className="primary" onClick={unlockApp}><ShieldCheck size={18}/> Unlock NOVA</button><button className="lock-signout" onClick={()=>supabase.auth.signOut()}>Sign out</button>{notice&&<p className="notice">{notice}</p>}</main>;
  if(!session)return <main className="auth-shell"><div className="auth-glow"/><div className="auth-logo">N<span>.</span></div><div className="eyebrow"><Sparkles size={14}/> YOUR WORLD. YOUR PEOPLE.</div><h1>Life looks better<br/>when it's <span>shared.</span></h1><p className="muted intro">A place for your moments, your people and everything worth remembering.</p><form className="auth-card" onSubmit={authenticate}><div className="switch"><button type="button" className={authMode==='login'?'active':''} onClick={()=>setAuthMode('login')}>Sign in</button><button type="button" className={authMode==='signup'?'active':''} onClick={()=>setAuthMode('signup')}>Create account</button></div>{authMode==='signup'&&<><label>Full name<input required value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Your name"/></label><label>Username<input required value={username} onChange={e=>setUsername(e.target.value)} placeholder="yourhandle"/></label></>}<label>Email address<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label><label>Password<input required minLength="6" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters"/></label><button className="primary full" disabled={busy}>{busy?<LoaderCircle className="spin"/>:authMode==='login'?'Sign in to NOVA':'Create my account'} <span>→</span></button>{notice&&<p className="notice">{notice}</p>}</form><p className="tiny muted">Made with purpose by Jayden Taguta.</p></main>;

  const visiblePosts=posts.filter(p=>(p.content||'').toLowerCase().includes(search.toLowerCase())||(p.profiles?.username||'').toLowerCase().includes(search.toLowerCase()));
  const visibleReels=reels.filter(r=>r.reel_type===reelFilter&&!reelHiddenIds.includes(r.id));
  const ownPosts=posts.filter(p=>p.user_id===session.user.id);
  const profilePosts=profileGridMode==='saved'?posts.filter(p=>p.post_saves?.some(x=>x.user_id===session.user.id)):ownPosts;
  const feedPosts=feedMode==='following'?visiblePosts.filter(p=>p.user_id===session.user.id||people.some(person=>person.id===p.user_id)):visiblePosts;
  const avatar=(p,size='')=><div className={'avatar '+size}>{p?.avatar_url?<img src={p.avatar_url} alt="" loading="lazy" decoding="async"/>:initials(p?.full_name||p?.username||'N')}</div>;
  const postCard=post=><article className="post-card" key={post.id}><div className="post-head"><button className="avatar-button" onClick={()=>setTab('profile')}>{avatar(post.profiles)}</button><div className="post-author"><b>{post.profiles?.full_name||post.profiles?.username||'NOVA member'} {post.profiles?.is_verified&&<span className="verified">✓</span>}</b><small>@{post.profiles?.username||'member'} · {dateLabel(post.created_at)}</small></div>{post.user_id===session.user.id&&<div className="post-owner-menu"><button className="plain-icon" aria-label="Post options" onClick={()=>setPostMenuId(postMenuId===post.id?null:post.id)}><MoreHorizontal/></button>{postMenuId===post.id&&<div className="post-menu-popover"><button onClick={()=>deletePostPermanently(post)} disabled={busy}><X size={16}/> Delete permanently</button></div>}</div>}</div>{post.content&&<p className="post-content">{post.content}</p>}{post.media_url&&<div className="post-image-wrap" onDoubleClick={()=>toggleLike(post)}><img className="post-image" src={post.media_url} alt="Shared moment" loading="lazy" decoding="async"/></div>}<div className="post-actions"><button className={post.likes?.some(x=>x.user_id===session.user.id)?'liked':''} onClick={()=>toggleLike(post)}><Heart size={22}/><span>{post.likes?.length||0}</span></button><button onClick={()=>openComments(post)}><MessageCircle size={22}/><span>{post.comments_count||'Comment'}</span></button><button onClick={()=>sharePost(post)}><Send size={20}/></button><button className="save-action" onClick={()=>togglePostSave(post)}><Bookmark size={21} fill={post.post_saves?.some(x=>x.user_id===session.user.id)?'currentColor':'none'}/></button></div><div className="post-caption"><b>{post.profiles?.username||'member'}</b> {post.content}</div></article>;

  return <div className="nova-app">
    <header className={'mobile-top '+(scrolled?'scrolled':'')}><button className="wordmark" onClick={()=>setTab('home')}>NOVA<span>.</span></button><div className="top-icons"><button aria-label="Contacts" onClick={()=>setTab('contacts')}><ContactRound/></button><button aria-label="Notifications" onClick={()=>setTab('notifications')}><Heart/></button><button aria-label="Direct messages" onClick={()=>setTab('messages')}><Send/></button><button onClick={()=>setTab('create')}><Plus/></button></div></header>
    <aside className="sidebar"><button className="wordmark" onClick={()=>setTab('home')}>NOVA<span>.</span></button><nav>{[['home',Home,'Home'],['reels',Film,'Reels'],['live',Radio,'Live'],['explore',Compass,'Explore'],['contacts',ContactRound,'Contacts'],['create',Plus,'Create'],['messages',MessageCircle,'Messages'],['assistant',Bot,'NOVA AI'],['notifications',Bell,'Activity'],['profile',UserRound,'Profile']].map(([key,Icon,label])=><button key={key} className={tab===key?'selected':''} onClick={()=>{setTab(key);if(key==='create')setMedia(null)}}><Icon size={21}/>{label}</button>)}</nav><button className="primary compose-side" onClick={()=>setTab('create')}>＋ Create post</button><div className="side-user">{avatar(profile)}<div><b>{profile?.full_name||profile?.username||'NOVA member'}</b><small>@{profile?.username||'member'}</small></div><button className="plain-icon" title="Sign out" onClick={()=>supabase.auth.signOut()}><LogOut size={17}/></button></div></aside>
    <main className="main-content" onTouchStart={e=>{touchStartX.current=e.touches[0].clientX}} onTouchEnd={e=>{if(tab==='home'&&touchStartX.current<34&&e.changedTouches[0].clientX-touchStartX.current>90)setCameraOpen(true)}}>
      <div className="page-top"><div><div className="eyebrow">YOUR SOCIAL UNIVERSE</div><h1>{tab==='home'?'Home':tab==='reels'?'NOVA Reels':tab==='explore'?'Discover':tab==='contacts'?'Contacts':tab==='create'?'Create a moment':tab==='messages'?'Messages':tab==='assistant'?'NOVA AI':tab==='live'?'NOVA Live':tab==='profile'?'Your profile':'Activity'}</h1></div>{tab!=='messages'&&<button className="top-profile" onClick={()=>setTab('profile')}>{avatar(profile)}</button>}</div>

      {tab==='home'&&<><section className="stories"><button className="story add-story" onClick={()=>setTab('create')}><span className="story-ring add-ring"><Plus/></span><small>Your story</small></button>{people.slice(0,12).map(p=><button className="story" key={p.id} onClick={()=>{setUserSearch(p.username);setTab('explore')}}><span className="story-ring">{avatar(p)}</span><small>{p.username||'nova_user'}</small></button>)}</section><div className="feed-toolbar"><div className="feed-switch"><button className={feedMode==='for_you'?'active':''} onClick={()=>setFeedMode('for_you')}>For you</button><button className={feedMode==='following'?'active':''} onClick={()=>setFeedMode('following')}>Following</button></div><button onClick={loadPosts}>Latest <span>⌄</span></button></div>{busy&&!posts.length?<div className="loading"><LoaderCircle className="spin"/> Loading your feed…</div>:feedPosts.map(postCard)}{!visiblePosts.length&&!busy&&<div className="empty"><Sparkles/><h3>Your story starts here</h3><p>Share the first photo or moment with the NOVA community.</p><button className="primary" onClick={()=>setTab('create')}>Create your first post</button></div>}</>}


      {tab==='reels'&&<section className="reels-page reels-immersive"><div className="reels-overlay-top"><button className={reelFilter==='for_you'?'active':''} onClick={()=>setReelFilter('for_you')}>For You</button><span>·</span><button className={reelFilter==='educational'?'active':''} onClick={()=>setReelFilter('educational')}>Learn</button><button className="reels-add" onClick={()=>setShowReelComposer(!showReelComposer)}><Plus/></button></div>{showReelComposer&&<form className="reel-composer" onSubmit={publishReel}><b>Publish a Reel</b><button type="button" className="reel-file-pick" onClick={()=>reelFileInput.current?.click()}>{reelVideo?'Change video':'Choose a video or record with NOVA Camera'}</button>{reelVideo&&<video className="reel-preview" src={reelVideo.preview} controls playsInline/>}<textarea value={reelCaption} onChange={e=>setReelCaption(e.target.value)} placeholder="Add a caption…" rows="2"/><button className="primary" disabled={busy||!reelVideo}>{busy?'Publishing…':'Publish Reel'} <Send size={16}/></button></form>}<div className="reel-feed">{visibleReels.map((r,i)=>{const liked=r.reel_likes?.some(x=>x.user_id===session.user.id),reposted=r.reel_reposts?.some(x=>x.user_id===session.user.id),saved=r.reel_saves?.some(x=>x.user_id===session.user.id);return <article className="reel-screen" key={r.id}><video src={r.video_url} autoPlay muted loop playsInline preload={i===0?'auto':'metadata'} onClick={e=>{const v=e.currentTarget;if(v.muted){v.muted=false;v.play().catch(()=>{})}else{v.paused?v.play().catch(()=>{}):v.pause()}}}/><div className="reel-screen-shade"/><div className="reel-screen-top"><span className="nova-reel-mark">NOVA<span>.</span></span><span>✦ {r.reel_type==='educational'?'LEARN':'FOR YOU'}</span></div><div className="reel-screen-info"><b>@{r.profiles?.username||'nova_member'}</b><p>{r.caption}</p><small>{dateLabel(r.created_at)} · Original NOVA creator</small></div><div className="reel-screen-actions"><button className={liked?'reel-action-active':''} onClick={()=>toggleReelLike(r)}><Heart fill={liked?'currentColor':'none'}/><small>{r.reel_likes?.length||0}</small></button><button onClick={()=>openReelComments(r)}><MessageCircle/><small>{r.reel_comments?.length||0}</small></button><button className={reposted?'reel-action-active':''} onClick={()=>toggleReelRepost(r)}><Repeat2/><small>{r.reel_reposts?.length||0}</small></button><button onClick={()=>shareReel(r)}><Share2/><small>Share</small></button><button className={saved?'reel-action-active':''} onClick={()=>toggleReelSave(r)}><Bookmark fill={saved?'currentColor':'none'}/><small>{saved?'Saved':'Save'}</small></button><button onClick={()=>setReelMenuId(reelMenuId===r.id?null:r.id)}><MoreVertical/><small>More</small></button>{reelMenuId===r.id&&<div className="reel-more-menu"><button onClick={()=>{setReelHiddenIds(v=>[...v,r.id]);setReelMenuId(null)}}>Not interested</button><button onClick={()=>{shareReel(r);setReelMenuId(null)}}>Share link</button></div>}</div><div className="reel-sound-chip"><Volume2 size={13}/> Tap video for sound</div></article>})}</div>{!visibleReels.length&&<div className="reels-empty-full"><Film/><h2>Your next scroll starts here.</h2><p>There are no Reels in this channel yet. Create the first one.</p><button className="primary" onClick={()=>setShowReelComposer(true)}>Create a Reel</button></div>}</section>}

      {tab==='assistant'&&<section className="assistant-page assistant-coming-soon"><div className="assistant-hero"><div className="assistant-orb"><Bot size={30}/></div><span className="eyebrow">A NEW WAY TO EXPERIENCE NOVA</span><h2>NOVA AI is coming.</h2><p>Your personal creative companion is being prepared. We’re making it worth the wait.</p><div className="coming-soon-pill"><span/> COMING SOON</div></div><div className="coming-soon-body"><div className="coming-soon-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="orbit-core"><Sparkles size={30}/></div><span className="orbit-dot dot-one"/><span className="orbit-dot dot-two"/><span className="orbit-dot dot-three"/></div><h3>Something brilliant is on its way.</h3><p>NOVA AI will bring ideas, learning and creativity together in one beautiful space. For now, this feature is safely on standby.</p><div className="coming-soon-features"><span><Sparkles size={15}/> Creative ideas</span><span><MessageCircle size={15}/> Smart conversations</span><span><GraduationCap size={15}/> Learning support</span></div></div></section>}

      {tab==='live'&&<section className="live-page"><div className="live-hero"><div className="live-icon"><Radio size={30}/></div><span className="eyebrow">REAL PEOPLE · REAL TIME</span><h2>Go live on NOVA.</h2><p>Host a conversation, teach a skill or connect with your community in real time.</p><div className="live-status"><span/> LIVE BROADCASTING SETUP</div></div><div className="live-info-grid"><article><Radio/><b>Live rooms</b><p>Host interactive broadcasts and invite your community.</p></article><article><ShieldCheck/><b>Safer community</b><p>Age-aware controls, reporting and moderation for shared content.</p></article></div><div className="live-setup-note"><b>Broadcasting is not switched on yet.</b><p>Live video needs a streaming provider and secure stream credentials. I’ve prepared the NOVA Live entry point; the actual camera-to-viewer broadcast must be connected before it can safely go public.</p></div></section>}

      {tab==='create'&&<section className="create-panel"><div className="create-title"><div>{avatar(profile)}</div><div><b>{profile?.full_name||'Your moment'}</b><small>Share with everyone</small></div></div><form onSubmit={publish}><textarea value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Write a caption… what's happening?" rows="4"/>{media&&<><div className="media-preview"><img src={media.preview} alt="Selected upload" style={{filter:'brightness('+photoEdits.brightness+'%) contrast('+photoEdits.contrast+'%) saturate('+photoEdits.saturation+'%)',transform:'rotate('+photoEdits.rotation+'deg)'}}/><button type="button" onClick={()=>{setMedia(null);setPhotoEdits({brightness:100,contrast:100,saturation:100,rotation:0})}}><X/></button></div><div className="nova-photo-editor"><div><b><SlidersHorizontal size={15}/> Photo studio</b><button type="button" onClick={()=>setPhotoEdits({brightness:100,contrast:100,saturation:100,rotation:0})}>Reset</button></div>{[['brightness','Brightness'],['contrast','Contrast'],['saturation','Colour']].map(([key,label])=><label key={key}>{label}<input type="range" min="50" max="160" value={photoEdits[key]} onChange={e=>setPhotoEdits(v=>({...v,[key]:Number(e.target.value)}))}/></label>)}<button type="button" className="rotate-edit" onClick={()=>setPhotoEdits(v=>({...v,rotation:(v.rotation+90)%360}))}><RotateCcw size={15}/> Rotate photo</button></div></>}<div className="media-tools"><button type="button" onClick={()=>chooseMedia('gallery')}><Images/> Gallery</button><button type="button" onClick={()=>chooseMedia('camera')}><CameraIcon/> Camera</button><span>Up to 10 MB · JPG, PNG, WEBP</span></div><button className="primary publish-button" disabled={busy||(!draft.trim()&&!media)}>{busy?<LoaderCircle className="spin"/>:'Share post'} <Send size={17}/></button></form></section>}

      {tab==='explore'&&<><div className="search-field"><Search/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search posts and people"/></div><h3 className="section-title">People you may know</h3><div className="people-grid">{people.slice(0,12).map(p=><div className="person-card" key={p.id}>{avatar(p,'person-avatar')}<b>{p.full_name||p.username}</b><small>@{p.username}</small><button onClick={()=>{setChatUser(p);setTab('messages')}}><MessageCircle size={15}/> Message</button></div>)}</div><h3 className="section-title">Discover moments</h3><div className="explore-grid">{visiblePosts.filter(p=>p.media_url).map(p=><button key={p.id} onClick={()=>setTab('home')}><img src={p.media_url} alt="Community post" loading="lazy" decoding="async"/></button>)}</div></>}

      {tab==='messages'&&<><div className="chat-switcher"><button className="contacts-shortcut" onClick={()=>setTab('contacts')}><ContactRound/> Invite contacts</button><button className={chatSection==='chats'?'active':''} onClick={()=>{setChatSection('chats');setActiveGroup(null);setChatUser(null)}}><MessageCircle/> Chats</button><button className={chatSection==='status'?'active':''} onClick={()=>{setChatSection('status');setActiveGroup(null);setChatUser(null)}}><Radio/> Status</button><button className={chatSection==='communities'?'active':''} onClick={()=>{setChatSection('communities');setActiveGroup(null);setChatUser(null)}}><Users/> Communities</button></div>{chatSection==='status'&&<section className="status-page"><form className="status-create" onSubmit={createStatus}><b>Share a status</b><textarea value={statusDraft} onChange={e=>setStatusDraft(e.target.value)} placeholder="What's happening? This disappears after 24 hours." rows="2"/><button className="primary" disabled={!statusDraft.trim()}>Post status</button></form><div className="status-list">{statuses.map(st=><article className="status-card" key={st.id}>{avatar(st.profiles)}<div><b>{st.profiles?.full_name||st.profiles?.username||'NOVA member'}</b><p>{st.content}</p><small>{dateLabel(st.created_at)} · 24-hour status</small></div></article>)}{!statuses.length&&<p className="muted">No fresh statuses yet. Start the conversation.</p>}</div></section>}{chatSection==='communities'&&<section className="communities-page">{activeGroup?<div className="group-chat"><div className="group-chat-head"><button className="back-btn" onClick={()=>setActiveGroup(null)}><ArrowLeft/></button><div><b>{activeGroup.name}</b><small>{activeGroup.description||'NOVA community'}</small></div></div><div className="group-chat-stream">{groupMessages.map(m=><div className={'message-row '+(m.sender_id===session.user.id?'mine':'theirs')} key={m.id}><div className="message-bubble"><p>{m.content}</p><small>{new Date(m.created_at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</small></div></div>)}</div><form className="chat-compose" onSubmit={sendGroupMessage}><input value={groupDraft} onChange={e=>setGroupDraft(e.target.value)} placeholder="Message community…"/><button className="send-btn" disabled={!groupDraft.trim()}><Send/></button></form></div>:<><form className="group-create" onSubmit={createGroup}><b>Create a community</b><input value={groupName} onChange={e=>setGroupName(e.target.value)} placeholder="Community name" maxLength="60" required/><input value={groupDescription} onChange={e=>setGroupDescription(e.target.value)} placeholder="What is this community about?"/><button className="primary" disabled={!groupName.trim()}><Plus/> Create group</button></form><h3>Discover communities</h3><div className="group-list">{groups.map(g=><article className="group-card" key={g.id}><div className="group-icon"><Users/></div><div><b>{g.name}</b><p>{g.description||'A place to connect with the NOVA community.'}</p></div>{myGroupIds.includes(g.id)?<button onClick={()=>setActiveGroup(g)}>Open</button>:<button onClick={()=>joinGroup(g)}>Join</button>}</article>)}{!groups.length&&<p className="muted">No communities yet. Create the first one.</p>}</div></>}</section>}{chatSection==='chats'&&<section className="messages-layout">{chatUser?<div className="chat-panel"><div className="chat-head"><button className="back-btn" onClick={()=>setChatUser(null)}><ArrowLeft/></button>{avatar(chatUser)}<div><b>{chatUser.full_name||chatUser.username}</b><small>@{chatUser.username}</small></div><div className="chat-call-actions"><button type="button" aria-label="Start video call" onClick={()=>setNotice('Video calling is coming soon to NOVA.')}><Video size={19}/></button><button type="button" aria-label="Call settings" onClick={()=>setNotice('Call settings · Video calling coming soon.')}><Settings size={18}/></button></div></div><div className="chat-stream">{chatMessages.map(m=><div className={'message-row '+(m.sender_id===session.user.id?'mine':'theirs')} key={m.id}><div className="message-bubble">{m.content&&<p>{m.content}</p>}{m.media_url&&<img src={m.media_url} alt="Shared image"/>}{m.sticker&&<div className="chat-sticker">{m.sticker}</div>}<small>{new Date(m.created_at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</small></div></div>)}</div>{chatMedia&&<div className="chat-media-preview"><img src={chatMedia.preview} alt="Attachment"/><button onClick={()=>setChatMedia(null)}><X/></button></div>}<form className="chat-compose" onSubmit={sendMessage}><button type="button" onClick={()=>chooseMedia('gallery','chat')}><ImagePlus/></button><button type="button" onClick={()=>chooseMedia('camera','chat')}><CameraIcon/></button><input value={chatText} onChange={e=>setChatText(e.target.value)} placeholder="Message…"/><button type="button" onClick={()=>setShowStickers(!showStickers)}><Smile/></button><button className="send-btn" disabled={busy||(!chatText.trim()&&!chatMedia)}><Send/></button></form>{showStickers&&<div className="sticker-picker">{STICKERS.map(s=><button key={s} onClick={()=>sendMessage(null,s)}>{s}</button>)}</div>}</div>:<div className="inbox-panel"><div className="inbox-search"><Search/><input value={userSearch} onChange={e=>searchUsers(e.target.value)} placeholder="Find people by name or username"/></div>{userResults.length>0&&<div className="search-results">{userResults.map(p=><button key={p.id} onClick={()=>{setChatUser(p);setUserResults([]);setUserSearch('')}}>{avatar(p)}<span><b>{p.full_name||p.username}</b><small>@{p.username}</small></span><MessageCircle/></button>)}</div>}<h3>Recent chats</h3>{inbox.map(item=><button className="inbox-item" key={item.user.id} onClick={()=>setChatUser(item.user)}>{avatar(item.user)}<span><b>{item.user.full_name||item.user.username}</b><small>{item.last.media_url?'📷 Photo':item.last.sticker||item.last.content||'Message'}</small></span><time>{dateLabel(item.last.created_at)}</time></button>)}{!inbox.length&&<div className="empty"><MessageCircle/><h3>Your conversations live here</h3><p>Search for someone above and say hello.</p></div>}</div>}</section>}</>}

      {tab==='profile'&&<section className="profile-page instagram-profile">
<div className="profile-details">
<div className="profile-topline"><button type="button" className="profile-photo-control" onClick={()=>profilePhotoInput.current?.click()} aria-label="Change profile photo">{profilePhoto?<img src={profilePhoto.preview} alt="New profile preview"/>:avatar(profile,'profile-avatar')}<span><CameraIcon size={15}/></span></button><div className="profile-stats"><span><b>{ownPosts.length}</b><small>posts</small></span><span><b>—</b><small>followers</small></span><span><b>{people.length}</b><small>following</small></span></div></div>
<div className="profile-heading"><h2>{profile?.full_name||'NOVA member'}</h2><span>@{profile?.username||'member'} {profile?.is_verified&&<span className="verified">✓</span>}</span></div><p>{profile?.bio||'Sharing my world on NOVA.'}</p>
<div className="profile-buttons"><button type="button" onClick={()=>setProfileEditOpen(v=>!v)}>Edit profile</button><button type="button" onClick={()=>{const url=window.location.origin+'/profile/'+(profile?.username||'');if(navigator.share)navigator.share({title:'My NOVA profile',url}).catch(()=>{});else navigator.clipboard?.writeText(url).then(()=>setNotice('Profile link copied.'))}}>Share profile</button></div>
<div className="profile-highlights"><button type="button" onClick={()=>setTab('create')}><span className="highlight-circle add-highlight">＋</span><small>New</small></button>{statuses.filter(x=>x.user_id===session.user.id).slice(0,8).map(st=><button type="button" key={st.id} onClick={()=>setTab('messages')}><span className="highlight-circle">{avatar(profile)}</span><small>{st.content?.slice(0,12)||'Story'}</small></button>)}</div>
<div className="profile-grid-switch"><button className={profileGridMode==='posts'?'active':''} onClick={()=>setProfileGridMode('posts')}><Grid3X3 size={18}/></button><button className={profileGridMode==='saved'?'active':''} onClick={()=>setProfileGridMode('saved')}><Bookmark size={18}/></button></div>
<div className={'profile-edit-area '+(profileEditOpen?'open':'')}><form className="edit-profile" onSubmit={updateProfile}><input value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Display name"/><input value={username} onChange={e=>setUsername(e.target.value)} placeholder="Username"/><textarea value={bioDraft} onChange={e=>setBioDraft(e.target.value)} placeholder="About your profile" rows="2"/><label className="privacy-toggle"><input type="checkbox" checked={isPrivate} onChange={e=>setIsPrivate(e.target.checked)}/> Private account <small>Manage who can see your posts.</small></label><button type="button" className="profile-photo-picker" onClick={()=>profilePhotoInput.current?.click()}><CameraIcon size={16}/> Change profile photo</button><button className="primary" disabled={busy}>Save profile & privacy</button></form></div>
</div>
<div className="gallery-grid instagram-gallery">{profilePosts.filter(p=>p.media_url).map(p=><button key={p.id} type="button" onClick={()=>{setTab('home');setNotice('Your post is in your feed.')}}><img src={p.media_url} alt="Your post" loading="lazy" decoding="async"/><span className="gallery-post-icon">▣</span></button>)}{!profilePosts.some(p=>p.media_url)&&<p>{profileGridMode==='saved'?'Your saved posts will appear here.':'Your photos will appear here after you share them.'}</p>}</div>
<section className="security-card"><div><ShieldCheck size={20}/><span><b>App security</b><small>Use your phone's fingerprint or secure device credential to unlock NOVA.</small></span></div><button type="button" className="security-toggle" onClick={toggleBiometricLock} disabled={securityBusy}>{securityBusy?'Checking…':localStorage.getItem('nova_biometric_lock')==='enabled'?'Disable unlock':'Enable fingerprint lock'}</button>{!Capacitor.isNativePlatform()&&<small className="security-note">Available after installing the Android app.</small>}</section><button className="signout-btn" onClick={()=>supabase.auth.signOut()}><LogOut size={16}/> Sign out</button>
</section>}

      {tab==='contacts'&&<section className="contacts-page">
        <div className="contacts-intro"><div className="contacts-icon"><ContactRound size={25}/></div><div><h2>Find your people</h2><p>Choose people from your phone contacts and invite them to NOVA. Your address book stays on your device — NOVA does not upload it.</p></div></div>
        <button className="primary contacts-load" onClick={loadDeviceContacts} disabled={contactsLoading}>{contactsLoading?<LoaderCircle className="spin"/>:<ContactRound size={18}/>} {contactsLoading?'Loading contacts…':'Open phone contacts'}</button>
        <div className="contacts-search"><Search size={18}/><input value={contactsSearch} onChange={e=>setContactsSearch(e.target.value)} placeholder="Search your contacts"/></div>
        {deviceContacts.filter(c=>c.name.toLowerCase().includes(contactsSearch.toLowerCase())).map(contact=><div className="device-contact" key={contact.id}><div className="contact-avatar">{initials(contact.name)}</div><div className="contact-person"><b>{contact.name}</b><small>{contact.phones[0]?.number||contact.phones[0]?.value||'Phone contact'}</small></div><button className="contact-invite" onClick={()=>inviteDeviceContact(contact)}>Invite <Send size={14}/></button></div>)}
        {!deviceContacts.length&&<div className="contacts-empty"><ContactRound size={28}/><b>Your contacts will appear here</b><span>Tap “Open phone contacts” and allow access when Android asks. You choose when to send each invitation.</span></div>}
        <div className="contacts-username"><b>Connect by username instead</b><p>Search NOVA members by their unique @username.</p><button onClick={()=>setTab('explore')}>Find people <ArrowLeft size={15}/></button></div>
      </section>}
      {tab==='notifications'&&<div className="empty"><Bell/><h3>You're all caught up</h3><p>New activity will appear here.</p></div>}
      <footer className="creator-footer"><span>© 2026 NOVA SOCIAL</span><span>Created with vision by <b>Jayden Taguta</b></span><small>Made for moments. Built to connect.</small></footer>
    </main>
    <nav className="mobile-nav" onTouchStart={e=>{touchStartX.current=e.touches[0].clientX}} onTouchEnd={e=>{const delta=e.changedTouches[0].clientX-touchStartX.current;if(Math.abs(delta)>35){const keys=['home','reels','camera','explore','messages','notifications','profile'];const current=Math.max(0,keys.indexOf(tab));const next=keys[Math.max(0,Math.min(keys.length-1,current+(delta<0?1:-1)))];if(next==='camera'){setCameraMode('photo');setCameraOpen(true)}else{setTab(next);if(next==='messages'){setChatUser(null);setChatSection('chats')}}}}}>{[['home',Home],['reels',Film],['camera',CameraGlyph],['explore',Compass],['messages',MessageCircle],['notifications',Bell],['profile',UserRound]].map(([key,Icon])=><button key={key} className={tab===key?'selected':''} aria-label={key} onClick={()=>{if(key==='camera'){setCameraMode('photo');setCameraOpen(true);return}setTab(key);if(key==='messages'){setChatUser(null);setChatSection('chats')}}}><Icon size={22}/></button>)}</nav>

    {cameraOpen&&<div className="camera-studio"><video ref={cameraVideoRef} className="camera-preview-live" playsInline muted style={{filter:cameraFilter,transform:'scale('+cameraZoom+')'}}/><div className="camera-vignette"/>{showCameraGrid&&<div className="camera-grid-overlay"/>}<header><button onClick={closeCamera}><X/></button><span>NOVA CAMERA STUDIO</span><button onClick={()=>setCameraFacing(v=>v==='user'?'environment':'user')}><RotateCcw/></button></header>{cameraPermissionError?<div className="camera-permission-card"><div className="camera-permission-icon"><CameraGlyph/></div><h2>Let NOVA use your camera</h2><p>Allow camera access for photos and video, and microphone access when you record with sound. Android will show its secure permission prompt over NOVA.</p><button className="primary" onClick={requestCameraAgain}>Allow camera & microphone</button><button className="camera-later" onClick={closeCamera}>Not now</button></div>:<><div className="camera-utility-bar"><button onClick={setCameraFlash}><Zap fill={flashOn?'currentColor':'none'}/></button><button onClick={()=>setShowCameraGrid(v=>!v)}><Grid2X2/></button><button onClick={()=>setCameraZoom(1)}>1×</button></div><div className="camera-mode-switch"><button className={cameraMode==='photo'?'active':''} onClick={()=>setCameraMode('photo')}>PHOTO</button><button className={cameraMode==='video'?'active':''} onClick={()=>setCameraMode('video')}>VIDEO</button></div><div className="camera-filters">{[['none','Original'],['contrast(1.15) saturate(1.2)','Cinema'],['brightness(1.08) saturate(1.3)','Glow'],['grayscale(1)','Mono'],['sepia(.22) saturate(1.15)','Warm']].map(([v,n])=><button key={n} className={cameraFilter===v?'active':''} onClick={()=>setCameraFilter(v)}>{n}</button>)}</div><div className="camera-zoom-control"><span>1×</span><input aria-label="Camera zoom" type="range" min="1" max="3" step=".25" value={cameraZoom} onChange={e=>applyCameraZoom(Number(e.target.value))}/><span>{cameraZoom.toFixed(2)}×</span></div><div className="camera-controls"><button className="camera-gallery" onClick={()=>{closeCamera();fileInput.current?.click()}}><ImageGlyph/></button><button className={'camera-shutter '+(recording?'recording':'')} onClick={captureCamera}><span/></button><button className="camera-flip" onClick={()=>setCameraFacing(v=>v==='user'?'environment':'user')}><RotateCcw/></button></div>{recording&&<div className="recording-indicator"><i/> RECORDING</div>}</>}</div>}
    <input ref={profilePhotoInput} className="hidden-input" type="file" accept="image/*" onChange={onProfilePhotoSelected}/><input ref={fileInput} className="hidden-input" type="file" accept="image/*" onChange={e=>onFileSelected(e,'post')}/>
    <input ref={chatFileInput} className="hidden-input" type="file" accept="image/*" onChange={e=>onFileSelected(e,'chat')}/>
    <input ref={reelFileInput} className="hidden-input" type="file" accept="video/mp4,video/webm,video/quicktime" onChange={onReelSelected}/>
    {reelCommentTarget&&<div className="modal-backdrop reel-comments-backdrop" onClick={()=>setReelCommentTarget(null)}><section className="comments-modal reel-comments-modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><b>Reel comments</b><small>{reelComments.length} conversations</small></div><button onClick={()=>setReelCommentTarget(null)}><X/></button></div><div className="comments-list">{reelComments.map(c=><article className="reel-comment-row" key={c.id}><div className="avatar">{c.profiles?.avatar_url?<img src={c.profiles.avatar_url} alt=""/>:(c.profiles?.username||'N').slice(0,1).toUpperCase()}</div><div><b>@{c.profiles?.username||'nova_member'}</b><p>{c.content}</p><small>{dateLabel(c.created_at)}</small></div></article>)}{!reelComments.length&&<p className="muted">Be the first to say something about this Reel.</p>}</div><form onSubmit={addReelComment}><input value={reelCommentDraft} onChange={e=>setReelCommentDraft(e.target.value)} placeholder="Add a comment…" maxLength="1000"/><button disabled={!reelCommentDraft.trim()}>Post</button></form></section></div>}
    {commentsPost&&<div className="modal-backdrop" onClick={()=>setCommentsPost(null)}><section className="comments-modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><b>Comments</b><button onClick={()=>setCommentsPost(null)}><X/></button></div><div className="comments-list">{comments.map(c=><p key={c.id}><b>{c.author?.username||'member'}</b> {c.content}</p>)}{!comments.length&&<p className="muted">Be the first to comment.</p>}</div><form onSubmit={addComment}><input value={commentDraft} onChange={e=>setCommentDraft(e.target.value)} placeholder="Add a comment…"/><button disabled={!commentDraft.trim()}>Post</button></form></section></div>}
    {notice&&<button className="toast" onClick={()=>setNotice('')}>{notice}<b> ×</b></button>}
  </div>;
}
