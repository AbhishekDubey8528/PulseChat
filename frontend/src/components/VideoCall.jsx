import React, { useEffect, useRef, useState } from "react";
import { useCallStore } from "../store/useCallStore";
import { useAuthStore } from "../store/useAuthStore";
import { useChatStore } from "../store/useChatStore";
import { PhoneOff, PhoneIncoming, Mic, MicOff, Video, VideoOff } from "lucide-react";

const STUN_SERVERS = {
  iceServers: [
    {
      urls: ["stun:stun.l.google.com:19302"],
    },
  ],
};

const VideoCall = () => {
  const {
    receivingCall, caller, callerSignal, callAccepted, callEnded, isDialing,
    setDialing, endCallLocal, setCallAccepted
  } = useCallStore();

  const { socket, authUser } = useAuthStore();
  const { selectedUser } = useChatStore();

  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [micOn, setMicOn] = useState(true);
  const [videoOn, setVideoOn] = useState(true);

  const localVideoRef = useRef();
  const remoteVideoRef = useRef();
  const peerRef = useRef(null);

  useEffect(() => {
    if (localStream && localVideoRef.current) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream, isDialing, receivingCall, callAccepted]);

  useEffect(() => {
    if (remoteStream && remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream, callAccepted]);

  useEffect(() => {
    if (!socket) return;

    socket.on("call-accepted", (signal) => {
      setCallAccepted(true);
      if (peerRef.current) {
        peerRef.current.setRemoteDescription(new RTCSessionDescription(signal));
      }
    });

    socket.on("ice-candidate", (candidate) => {
      if (peerRef.current) {
        peerRef.current.addIceCandidate(new RTCIceCandidate(candidate));
      }
    });

    socket.on("offer", async (offer) => {
      if (peerRef.current) {
        await peerRef.current.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await peerRef.current.createAnswer();
        await peerRef.current.setLocalDescription(answer);
        socket.emit("answer", { to: caller?.from, signal: peerRef.current.localDescription });
      }
    });

    socket.on("answer", (answer) => {
      if (peerRef.current) {
        peerRef.current.setRemoteDescription(new RTCSessionDescription(answer));
      }
    });

    return () => {
      socket.off("call-accepted");
      socket.off("ice-candidate");
      socket.off("offer");
      socket.off("answer");
    };
  }, [socket, caller, setCallAccepted]);

  const getMedia = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setLocalStream(stream);
      return stream;
    } catch (error) {
      console.error("Error accessing media devices.", error);
      return null;
    }
  };

  const createPeer = (stream, isCaller, sendTo) => {
    const peer = new RTCPeerConnection(STUN_SERVERS);
    peerRef.current = peer;

    stream.getTracks().forEach((track) => {
      peer.addTrack(track, stream);
    });

    peer.ontrack = (event) => {
      setRemoteStream(event.streams[0]);
    };

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("ice-candidate", { to: sendTo, candidate: event.candidate });
      }
    };

    if (isCaller) {
      peer.onnegotiationneeded = async () => {
        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);
        socket.emit("call-user", {
          userToCall: sendTo,
          signalData: peer.localDescription,
          from: authUser._id,
          name: authUser.username,
          profilePic: authUser.profilePic,
        });
      };
    }

    return peer;
  };

  const callUser = async () => {
    if (!selectedUser) return;
    setDialing(true);
    const stream = await getMedia();
    if (stream) {
      createPeer(stream, true, selectedUser._id);
    }
  };

  const answerCall = async () => {
    setCallAccepted(true);
    const stream = await getMedia();
    if (stream) {
      const peer = createPeer(stream, false, caller.from);
      await peer.setRemoteDescription(new RTCSessionDescription(callerSignal));
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);
      socket.emit("accept-call", { signal: peer.localDescription, to: caller.from });
    }
  };

  const leaveCall = () => {
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
    }
    setLocalStream(null);
    setRemoteStream(null);
    if (peerRef.current) {
      peerRef.current.close();
      peerRef.current = null;
    }
    const to = isDialing ? selectedUser?._id : caller?.from;
    socket.emit("end-call", { to });
    endCallLocal();
  };

  useEffect(() => {
    const handleStartCall = () => callUser();
    window.addEventListener("start-video-call", handleStartCall);
    return () => window.removeEventListener("start-video-call", handleStartCall);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedUser]);

  const toggleMic = () => {
    if (localStream) {
      localStream.getAudioTracks()[0].enabled = !micOn;
      setMicOn(!micOn);
    }
  };

  const toggleVideo = () => {
    if (localStream) {
      localStream.getVideoTracks()[0].enabled = !videoOn;
      setVideoOn(!videoOn);
    }
  };

  if (!receivingCall && !isDialing && !callAccepted) return null;

  return (
    <>
      {/* Incoming Call Modal */}
      {receivingCall && !callAccepted && !isDialing && (
        <div className="fixed inset-0 bg-base-300/80 z-50 flex items-center justify-center backdrop-blur-sm">
          <div className="bg-base-100 p-8 rounded-2xl shadow-2xl flex flex-col items-center gap-6 animate-in zoom-in-95">
            <div className="relative">
              <img src={caller?.profilePic || "/avatar.png"} alt="caller" className="size-24 rounded-full object-cover border-4 border-primary shadow-lg" />
              <div className="absolute inset-0 rounded-full border-4 border-primary animate-ping opacity-50"></div>
            </div>
            <div className="text-center">
              <h2 className="text-2xl font-bold">{caller?.name}</h2>
              <p className="text-zinc-400 mt-1">Incoming Video Call...</p>
            </div>
            <div className="flex gap-6 mt-4">
              <button onClick={leaveCall} className="btn btn-error btn-circle btn-lg text-white shadow-lg hover:scale-110 transition-transform">
                <PhoneOff className="size-8" />
              </button>
              <button onClick={answerCall} className="btn btn-success btn-circle btn-lg text-white shadow-lg hover:scale-110 transition-transform">
                <PhoneIncoming className="size-8" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Call or Dialing Screen */}
      {(callAccepted || isDialing) && !callEnded && (
        <div className="fixed inset-0 bg-base-300 z-50 flex flex-col backdrop-blur-md">
          <div className="flex-1 relative p-4 flex justify-center items-center">
            {/* Remote Video (Main) */}
            {callAccepted && remoteStream ? (
              <video
                playsInline
                ref={remoteVideoRef}
                autoPlay
                className="w-full h-full max-h-[85vh] object-contain bg-black rounded-2xl shadow-2xl"
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-full gap-6">
                <img src={isDialing ? selectedUser?.profilePic || "/avatar.png" : caller?.profilePic || "/avatar.png"} alt="profile" className="size-32 rounded-full object-cover shadow-2xl animate-pulse" />
                <h2 className="text-3xl font-semibold">{isDialing ? `Calling ${selectedUser?.username}...` : "Connecting..."}</h2>
              </div>
            )}

            {/* Local Video (PiP) */}
            <div className="absolute bottom-8 right-8 z-20 shadow-2xl rounded-xl overflow-hidden border-2 border-base-100 bg-black">
              {localStream && (
                <video
                  playsInline
                  muted
                  ref={localVideoRef}
                  autoPlay
                  className={`w-40 sm:w-60 h-auto object-cover ${!videoOn && "hidden"}`}
                />
              )}
              {!videoOn && (
                <div className="w-40 sm:w-60 h-32 flex items-center justify-center bg-zinc-800">
                  <VideoOff className="size-10 text-zinc-500" />
                </div>
              )}
            </div>
          </div>

          {/* Controls */}
          <div className="h-24 bg-base-100/90 backdrop-blur-lg flex items-center justify-center gap-6 px-6">
            <button onClick={toggleMic} className={`btn btn-circle btn-lg ${!micOn ? "btn-error text-white" : "btn-neutral"}`}>
              {micOn ? <Mic className="size-6" /> : <MicOff className="size-6" />}
            </button>
            <button onClick={toggleVideo} className={`btn btn-circle btn-lg ${!videoOn ? "btn-error text-white" : "btn-neutral"}`}>
              {videoOn ? <Video className="size-6" /> : <VideoOff className="size-6" />}
            </button>
            <button onClick={leaveCall} className="btn btn-error btn-circle btn-lg text-white">
              <PhoneOff className="size-7" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default VideoCall;
