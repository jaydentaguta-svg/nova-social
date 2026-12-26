import { useEffect, useRef, useState } from 'react';
import { supabase } from './supabase';
import { Phone, PhoneOff, Video, VideoOff, Mic, MicOff, X, Volume2 } from 'lucide-react';

const turnUrl = import.meta.env.VITE_TURN_URL;
const iceServers = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  ...(turnUrl ? [{ urls: turnUrl, username: import.meta.env.VITE_TURN_USERNAME, credential: import.meta.env.VITE_TURN_CREDENTIAL }] : [])
];

function waitForIceGathering(peer) {
  if (peer.iceGatheringState === 'complete') return Promise.resolve();
  return new Promise(resolve => {
    const finish = () => {
      if (peer.iceGatheringState === 'complete') {
        clearTimeout(timer);
        peer.removeEventListener('icegatheringstatechange', finish);
        resolve();
      }
    };
    const timer = setTimeout(() => {
      peer.removeEventListener('icegatheringstatechange', finish);
      resolve();
    }, 7000);
    peer.addEventListener('icegatheringstatechange', finish);
  });
}

export default function CallManager({ session, profile, callTarget, onTargetHandled }) {
  const [incoming, setIncoming] = useState(null);
  const [active, setActive] = useState(null);
  const [status, setStatus] = useState('');
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const inviteRef = useRef(null);
  const inviteReadyRef = useRef(Promise.resolve());
  const activeRef = useRef(null);
  const incomingRef = useRef(null);
  const peerChannelRef = useRef(null);
  const peerRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const pendingIceRef = useRef([]);

  useEffect(() => { activeRef.current = active; }, [active]);
  useEffect(() => { incomingRef.current = incoming; }, [incoming]);

  useEffect(() => {
    if (!session?.user?.id) return;
    let alive = true;
    let channel = null;
    let resolveReady, rejectReady;
    inviteReadyRef.current = new Promise((resolve, reject) => { resolveReady = resolve; rejectReady = reject; });
    const setup = async () => {
      try {
        await supabase.realtime.setAuth();
        if (!alive) return;
        channel = supabase.channel('nova-invites-' + session.user.id, {
          config: { private: true, broadcast: { self: false } }
        });
        inviteRef.current = channel;
        channel
            .on('broadcast', { event: 'call-invite' }, ({ payload }) => {
              if (!alive || payload?.targetId !== session.user.id) return;
              incomingRef.current = payload;
              setIncoming(payload);
            })
            .on('broadcast', { event: 'call-answer' }, async ({ payload }) => {
              if (!alive || payload?.callId !== activeRef.current?.callId || !peerRef.current || !payload?.sdp) return;
              try {
                await peerRef.current.setRemoteDescription(new RTCSessionDescription(payload.sdp));
                for (const candidate of pendingIceRef.current.splice(0)) await peerRef.current.addIceCandidate(new RTCIceCandidate(candidate));
                setStatus('Connected');
              } catch (error) { setStatus(error?.message || 'Could not connect the call.'); }
            })
            .on('broadcast', { event: 'ice-candidate' }, async ({ payload }) => {
              if (!alive || !payload?.candidate) return;
              const matchesActive = payload.callId && payload.callId === activeRef.current?.callId;
              const matchesIncoming = payload.callId && payload.callId === incomingRef.current?.callId;
              if (!matchesActive && !matchesIncoming) return;
              if (peerRef.current?.remoteDescription) {
                try { await peerRef.current.addIceCandidate(new RTCIceCandidate(payload.candidate)); } catch {}
              } else pendingIceRef.current.push(payload.candidate);
            })
            .on('broadcast', { event: 'call-hangup' }, ({ payload }) => {
              if (payload?.callId && payload.callId === activeRef.current?.callId) {
                setStatus('Call ended.');
                cleanup(false);
              }
            })
            .on('broadcast', { event: 'call-rejected' }, ({ payload }) => {
              if (payload?.callId && payload.callId === activeRef.current?.callId) {
                setStatus('The other person declined the call.');
                cleanup(false);
              }
            })
            .subscribe(state => {
              if (state === 'SUBSCRIBED') resolveReady();
              if (state === 'CHANNEL_ERROR' || state === 'TIMED_OUT') rejectReady(new Error('Could not connect to NOVA call signalling.'));
            });
        await inviteReadyRef.current;
      } catch (error) {
        rejectReady?.(error);
        if (alive) setStatus(error?.message || 'Could not connect to call notifications.');
      }
    };
    setup();
    return () => {
      alive = false;
      if (channel) supabase.removeChannel(channel);
      inviteRef.current = null;
      cleanup(false);
    };
  }, [session?.user?.id]);

  useEffect(() => {
    if (localVideoRef.current && localStreamRef.current) localVideoRef.current.srcObject = localStreamRef.current;
    if (remoteVideoRef.current && remoteStreamRef.current) remoteVideoRef.current.srcObject = remoteStreamRef.current;
    if (remoteAudioRef.current && remoteStreamRef.current) remoteAudioRef.current.srcObject = remoteStreamRef.current;
  }, [active, status]);

  useEffect(() => {
    if (!callTarget?.user || !session) return;
    startCall(callTarget.user, callTarget.mode || 'video');
    onTargetHandled?.();
  }, [callTarget, session?.user?.id]);

  async function sendSignal(event, payload) {
    const channel = peerChannelRef.current;
    if (!channel) throw new Error('Call signalling is not ready.');
    const result = await channel.send({ type: 'broadcast', event, payload: { ...payload, fromId: session.user.id, targetId: activeRef.current?.peer?.id } });
    if (result !== 'ok') throw new Error('Could not send call signal. Check your internet connection.');
  }

  async function createPeer(mode, callId) {
    const pc = new RTCPeerConnection({ iceServers });
    peerRef.current = pc;
    pc.onicecandidate = event => {
      if (event.candidate) {
        sendSignal('ice-candidate', { callId, candidate: event.candidate.toJSON() }).catch(() => {});
      }
    };
    pc.ontrack = event => {
      remoteStreamRef.current = event.streams?.[0] || new MediaStream([event.track]);
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteStreamRef.current;
      if (remoteAudioRef.current) remoteAudioRef.current.srcObject = remoteStreamRef.current;
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') setStatus('Connected');
      if (['failed', 'disconnected'].includes(pc.connectionState)) setStatus('Connection interrupted. Trying to reconnect…');
    };
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: mode === 'video' ? { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } : false
    });
    localStreamRef.current = stream;
    stream.getTracks().forEach(track => pc.addTrack(track, stream));
    if (localVideoRef.current) localVideoRef.current.srcObject = stream;
    return pc;
  }

  async function startCall(user, mode) {
    if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection) {
      setStatus('This device does not support in-app calls. Update Android System WebView and allow camera/microphone access.');
      return;
    }
    const callId = crypto.randomUUID();
    const activeCall = { callId, mode, peer: user, direction: 'outgoing' };
    activeRef.current = activeCall;
    setActive(activeCall);
    setStatus('Preparing call…');
    pendingIceRef.current = [];
    try {
      await inviteReadyRef.current;
      peerChannelRef.current = supabase.channel('nova-invites-' + user.id, {
        config: { private: true, broadcast: { self: false } }
      });
      const pc = await createPeer(mode, callId);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await waitForIceGathering(pc);
      await sendSignal('call-invite', {
        callId, callerId: session.user.id, targetId: user.id, mode,
        callerName: profile?.full_name || profile?.username || 'NOVA member',
        callerUsername: profile?.username || 'member',
        callerAvatar: profile?.avatar_url || null,
        sdp: pc.localDescription.toJSON()
      });
      setStatus('Ringing…');
    } catch (error) {
      setStatus(error?.name === 'NotAllowedError' ? 'Camera or microphone permission was denied.' : (error?.message || 'Could not start the call.'));
      cleanup(false);
    }
  }

  async function acceptCall() {
    const invite = incomingRef.current || incoming;
    if (!invite) return;
    incomingRef.current = null;
    setIncoming(null);
    const activeCall = {
      callId: invite.callId, mode: invite.mode,
      peer: { id: invite.callerId, full_name: invite.callerName, username: invite.callerUsername, avatar_url: invite.callerAvatar },
      direction: 'incoming'
    };
    activeRef.current = activeCall;
    setActive(activeCall);
    setStatus('Joining call…');
    pendingIceRef.current = [];
    try {
      await inviteReadyRef.current;
      peerChannelRef.current = supabase.channel('nova-invites-' + invite.callerId, {
        config: { private: true, broadcast: { self: false } }
      });
      const pc = await createPeer(invite.mode, invite.callId);
      await pc.setRemoteDescription(new RTCSessionDescription(invite.sdp));
      for (const candidate of pendingIceRef.current.splice(0)) await pc.addIceCandidate(new RTCIceCandidate(candidate));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await waitForIceGathering(pc);
      await sendSignal('call-answer', { callId: invite.callId, sdp: pc.localDescription.toJSON() });
      setStatus('Connecting…');
    } catch (error) {
      setStatus(error?.name === 'NotAllowedError' ? 'Camera or microphone permission was denied.' : (error?.message || 'Could not accept the call.'));
      cleanup(false);
    }
  }

  async function sendToUser(userId, event, payload) {
    const channel = supabase.channel('nova-invites-' + userId, {
      config: { private: true, broadcast: { self: false } }
    });
    try {
      const result = await channel.send({ type: 'broadcast', event, payload: { ...payload, fromId: session.user.id, targetId: userId } });
      if (result !== 'ok') throw new Error('Could not send call signal.');
    } finally {
      await supabase.removeChannel(channel);
    }
  }

  async function declineCall() {
    const invite = incomingRef.current || incoming;
    if (!invite) return;
    try { await sendToUser(invite.callerId, 'call-rejected', { callId: invite.callId }); }
    catch (error) { setStatus(error?.message || 'Could not decline the call.'); }
    incomingRef.current = null;
    setIncoming(null);
  }

  async function cleanup(notify = true) {
    const current = activeRef.current;
    if (notify && current && peerChannelRef.current) {
      try { await sendSignal('call-hangup', { callId: current.callId }); } catch {}
    }
    peerRef.current?.close();
    peerRef.current = null;
    localStreamRef.current?.getTracks().forEach(track => track.stop());
    localStreamRef.current = null;
    remoteStreamRef.current = null;
    pendingIceRef.current = [];
    if (peerChannelRef.current) await supabase.removeChannel(peerChannelRef.current);
    peerChannelRef.current = null;
    activeRef.current = null;
    setActive(null);
    setMuted(false);
    setCameraOff(false);
    if (notify) setStatus('Call ended.');
  }

  function toggleMute() {
    const next = !muted;
    localStreamRef.current?.getAudioTracks().forEach(track => { track.enabled = !next; });
    setMuted(next);
  }

  function toggleCamera() {
    const next = !cameraOff;
    localStreamRef.current?.getVideoTracks().forEach(track => { track.enabled = !next; });
    setCameraOff(next);
  }

  if (!incoming && !active && !status) return null;
  return <div className="nova-call-layer">
    {incoming && !active && <section className="nova-incoming-call">
      <div className="nova-call-avatar">{incoming.callerAvatar ? <img src={incoming.callerAvatar} alt="" /> : (incoming.callerName || 'N').slice(0,1).toUpperCase()}</div>
      <span className="eyebrow">INCOMING {incoming.mode === 'video' ? 'VIDEO' : 'VOICE'} CALL</span>
      <h2>{incoming.callerName || 'NOVA member'}</h2>
      <p>@{incoming.callerUsername || 'member'} is calling you</p>
      <div className="nova-call-actions">
        <button className="nova-call-decline" onClick={declineCall}><PhoneOff/> Decline</button>
        <button className="nova-call-accept" onClick={acceptCall}><Phone/> Accept</button>
      </div>
    </section>}
    {active && <section className={'nova-active-call ' + (active.mode === 'audio' ? 'audio-only' : '')}>
      <header><div><span className="eyebrow">{active.mode === 'video' ? 'NOVA VIDEO CALL' : 'NOVA VOICE CALL'}</span><b>{active.peer?.full_name || active.peer?.username || 'NOVA member'}</b><small>{status || 'Connecting…'}</small></div><button onClick={() => cleanup(true)} aria-label="End call"><X/></button></header>
      <video ref={remoteVideoRef} className="nova-remote-video" autoPlay playsInline style={{display:active.mode === 'video'?'block':'none'}}/>
      <audio ref={remoteAudioRef} autoPlay/>
      {active.mode === 'audio' && <div className="nova-audio-avatar"><Volume2 size={36}/><b>{active.peer?.full_name || active.peer?.username || 'NOVA member'}</b><span>{status || 'Calling…'}</span></div>}
      <video ref={localVideoRef} className="nova-local-video" autoPlay muted playsInline style={{display:active.mode === 'video'?'block':'none'}}/>
      <footer>
        <button className={muted?'control-off':''} onClick={toggleMute}>{muted?<MicOff/>:<Mic/>}</button>
        {active.mode === 'video' && <button className={cameraOff?'control-off':''} onClick={toggleCamera}>{cameraOff?<VideoOff/>:<Video/>}</button>}
        <button className="end-call" onClick={() => cleanup(true)}><PhoneOff/></button>
      </footer>
    </section>}
    {status && !active && !incoming && <button className="nova-call-toast" onClick={() => setStatus('')}>{status} <X size={15}/></button>}
  </div>;
}
