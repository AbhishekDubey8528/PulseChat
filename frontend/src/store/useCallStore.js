import { create } from "zustand";
import { useAuthStore } from "./useAuthStore";

export const useCallStore = create((set, get) => ({
  stream: null,
  remoteStream: null,
  receivingCall: false,
  caller: null,
  callerSignal: null,
  callAccepted: false,
  callEnded: false,
  isDialing: false,
  peer: null,

  setStream: (stream) => set({ stream }),
  setRemoteStream: (stream) => set({ remoteStream: stream }),
  
  listenToCallEvents: () => {
    const socket = useAuthStore.getState().socket;
    if (!socket) return;
    
    socket.off("incoming-call");
    socket.off("end-call");
    socket.off("call-rejected");

    socket.on("incoming-call", (data) => {
      set({ 
        receivingCall: true, 
        caller: { from: data.from, name: data.name, profilePic: data.profilePic }, 
        callerSignal: data.signal 
      });
    });

    socket.on("end-call", () => {
      get().endCallLocal();
    });
    
    socket.on("call-rejected", () => {
      get().endCallLocal();
    });
  },

  resetCallState: () => {
    set({
      receivingCall: false,
      caller: null,
      callerSignal: null,
      callAccepted: false,
      callEnded: false,
      isDialing: false,
      remoteStream: null,
      peer: null,
    });
  },

  endCallLocal: () => {
    const { stream, peer } = get();
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }
    if (peer) {
      peer.close();
    }
    get().resetCallState();
  },

  setPeer: (peer) => set({ peer }),
  setDialing: (isDialing) => set({ isDialing }),
  setCallAccepted: (accepted) => set({ callAccepted: accepted }),
  setCallEnded: (ended) => set({ callEnded: ended }),
}));
