import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useReducedMotion } from "motion/react";
import { clamp, HEIGHT, type Turn } from "./paper";
import { january, renewals, type Subscription } from "./calendar";
import type { Draw, Page } from "../components/PageFlipEngine";

type Direction = -1 | 1;
type Flight = { page: Page; base: number; direction: Direction };
interface Gesture {
  id: number; x: number; y: number; grip: number; direction: Direction;
  lastY: number; time: number; velocity: number;
}

export function useTurn(items: Subscription[], sound: (effect: "paper" | "land") => void) {
  const [month, setMonth] = useState(january);
  const [flight, setFlight] = useState<Flight | null>(null);
  const [crossed, setCrossed] = useState(false);
  const crossedRef = useRef(false);
  const turn = useRef<Turn>({ progress: 0, grip: 0 });
  const draw = useRef<Draw | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const frame = useRef(0);
  const active = useRef(false);
  const pending = useRef(0);
  const reduce = useReducedMotion();
  const suppress = useRef(false);

  function begin(dir: Direction, grip: number) {
    active.current = true;
    turn.current = { progress: dir === 1 ? 0 : 1, grip };
    const printed = dir === 1 ? month : month-1;
    setFlight({ page: { month: printed, items: renewals(items, printed) },
      base: dir === 1 ? month+1 : month, direction: dir });
    sound("paper");
  }
  function move(distance: number, dir: Direction) {
    turn.current.progress = dir === 1 ? distance : 1-distance;
    draw.current?.(turn.current);
    if (crossedRef.current !== (distance > .42)) {
      crossedRef.current = !crossedRef.current;
      setCrossed(crossedRef.current);
    }
  }
  function finish(dir: Direction, commit: boolean) {
    if (commit) setMonth(m => m + dir);
    setFlight(null);
    active.current = false;
    crossedRef.current = false;
    setCrossed(false);
    sound("land");
  }
  function settle(dir: Direction, commit: boolean, velocity = 0, auto = false) {
    const from = dir === 1 ? turn.current.progress : 1-turn.current.progress;
    const to = Number(commit);
    const delta = to-from;
    const duration = auto ? 980 : 230 + 610*Math.abs(delta)/(1+Math.abs(velocity)*.00045);
    let start: number;
    function tick(time: number) {
      start ??= time;
      const u = Math.min(1, (time-start)/duration);
      // Critical damping on release. A full turn accelerates under gravity
      // and slows on the other side of the spiral.
      const t = 7*u;
      const spring = to + (-delta + (velocity*duration/1000/(HEIGHT*1.25) - 7*delta)*u) * Math.exp(-t);
      const value = auto ? u*u*(3-2*u) : spring;
      move(u === 1 ? to : clamp(value), dir);
      if (u < 1) frame.current = requestAnimationFrame(tick);
      else finish(dir, commit);
    }
    frame.current = requestAnimationFrame(tick);
  }
  function navigate(dir: Direction) {
    if (active.current) {
      pending.current = Math.max(-6, Math.min(6, pending.current+dir));
      return;
    }
    if (reduce) { setMonth(m => m+dir); return; }
    begin(dir, .18*dir);
    settle(dir, true, 0, true);
  }
  useEffect(() => {
    if (!flight && pending.current) {
      const dir = Math.sign(pending.current) as Direction;
      pending.current -= dir;
      navigate(dir);
    }
  }, [flight, month]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function pointerDown(e: PointerEvent<HTMLDivElement>) {
    if (active.current || !e.isPrimary || e.button !== 0) return;
    suppress.current = false;
    const r = e.currentTarget.getBoundingClientRect();
    const localY = e.clientY-r.top;
    if (localY > 62 && localY < HEIGHT-76) return;
    gesture.current = {
      id: e.pointerId, x: e.clientX, y: e.clientY, lastY: e.clientY, time: e.timeStamp,
      grip: (e.clientX-r.left)/r.width*2-1, velocity: 0, direction: localY <= 62 ? -1 : 1,
    };
  }
  function pointerMove(e: PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (!g || e.pointerId !== g.id) return;
    const distance = (g.y-e.clientY)*g.direction;
    if (!suppress.current) {
      if (distance < 6 || Math.abs(e.clientX-g.x) > distance) return;
      suppress.current = true;
      e.currentTarget.setPointerCapture(g.id);
      if (!reduce) begin(g.direction, g.grip);
    }
    const elapsed = e.timeStamp-g.time;
    if (elapsed > 0) {
      g.velocity = (g.lastY-e.clientY)*g.direction/elapsed;
      g.lastY = e.clientY;
      g.time = e.timeStamp;
    }
    if (!reduce) move(clamp(distance / (HEIGHT*1.25)), g.direction);
  }
  function release(e: PointerEvent<HTMLDivElement>, cancel = false) {
    const g = gesture.current;
    if (!g || e.pointerId !== g.id) return;
    gesture.current = null;
    if (!suppress.current) return;
    const v = e.timeStamp-g.time < 90 ? g.velocity : 0;
    const distance = (g.y-g.lastY)*g.direction;
    const complete = !cancel && (distance > HEIGHT*.5 || (distance > 28 && v > .65));
    if (reduce) {
      if (complete) navigate(g.direction);
    } else settle(g.direction, complete, v*1000);
  }
  return {
    month, setMonth, navigate, flight, draw, turn,
    display: crossed && flight ? month + flight.direction : month,
    handlers: {
      onPointerDown: pointerDown, onPointerMove: pointerMove,
      onPointerUp: (e: PointerEvent<HTMLDivElement>) => release(e),
      onPointerCancel: (e: PointerEvent<HTMLDivElement>) => release(e, true),
      onLostPointerCapture: (e: PointerEvent<HTMLDivElement>) => {
        if (e.target === e.currentTarget) release(e, true);
      },
      onClickCapture(e: React.MouseEvent) {
        if (suppress.current && e.detail) { e.preventDefault(); e.stopPropagation(); }
        suppress.current = false;
      },
    },
  };
}
