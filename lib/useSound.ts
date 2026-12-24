import { useEffect, useRef, useState } from "react";

export function useSound() {
  const [enabled, setEnabled] = useState(false);
  const context = useRef<AudioContext | null>(null);
  useEffect(() => () => { void context.current?.close(); }, []);
  function play(effect: "paper" | "land" | "peel") {
    if (!enabled || !window.AudioContext) return;
    const ctx = context.current ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    const duration = { paper: .45, land: .085, peel: .2 }[effect];
    const data = ctx.createBuffer(1, Math.ceil(ctx.sampleRate*duration), ctx.sampleRate);
    const samples = data.getChannelData(0);
    for (let i=0; i<samples.length; i++) {
      const t = i/samples.length;
      samples[i] = (Math.random()-.5)*Math.sin(t*Math.PI)**2 * .085;
    }
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = { paper: 1650, land: 470, peel: 3200 }[effect];
    const source = ctx.createBufferSource();
    source.buffer = data;
    source.connect(filter).connect(ctx.destination);
    source.start();
  }
  return { enabled, setEnabled, play };
}
