"use client";

import { useEffect, useId, useState } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig } from "motion/react";
import { ChevronLeft, Info } from "lucide-react";
import { CalendarPaper, PaperStack, SpiralBinding } from "./CalendarPaper";
import { AnimatedCurrency, SubscriptionList } from "./Summary";
import { AddSubscriptionSheet, Group, Sheet, SubscriptionDetails, type Panel } from "./Sheets";
import PageFlipEngine from "./PageFlipEngine";
import { useTurn } from "../lib/useTurn";
import { useSound } from "../lib/useSound";
import { useSubscriptions } from "../lib/useSubscriptions";
import { renewals, type Renewal } from "../lib/calendar";
import { HEIGHT } from "../lib/paper";

export function SubscriptionCalendar() {
  const store = useSubscriptions();
  const sound = useSound();
  const flip = useTurn(store.items, sound.play);
  const [panel, open] = useState<Panel | null>(null);
  const [added, setAdded] = useState("");
  const [hovered, hover] = useState<string | null>(null);
  const {flight, month, navigate, display} = flip;
  const base = flight?.base ?? month;
  const items = renewals(store.items, display);
  const link = {
    hover, hovered: flight || panel ? null : hovered,
    select: (item: Renewal) => { if (!flight) open({type:"detail",item}); },
  };
  function add(day = 1) {
    if (!flight) open({type:"edit", day});
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (panel || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      if (e.key==="ArrowLeft" || e.key==="ArrowRight") {
        e.preventDefault();
        navigate(e.key==="ArrowLeft" ? -1 : 1);
      }
    }
    window.addEventListener("keydown",key);
    return () => window.removeEventListener("keydown",key);
  }, [panel, navigate]);
  useEffect(() => {
    if (!added) return;
    const timeout = setTimeout(() => setAdded(""), 900);
    return () => clearTimeout(timeout);
  }, [added]);
  return <MotionConfig reducedMotion="user"><LayoutGroup id={useId()}>
    <div className="subscriptions" inert={!!panel}>
      <header className="flex items-center justify-between">
        <button aria-label="Back" onClick={() => {
          if (history.length>1) history.back(); else navigate(-1);
        }}><ChevronLeft size={30} strokeWidth={1.7}/></button>
        <h1>Subscriptions</h1>
        <button aria-label="Calendar information" disabled={!!flight} onClick={() => open({type:"info"})}>
          <Info size={22} strokeWidth={2.3}/>
        </button>
      </header>
      <AnimatedCurrency paise={items.reduce((n,item) => n+item.paise,0)} month={display}/>
      <div className="calendar" style={{height: HEIGHT}} {...flip.handlers}>
        <PaperStack/>
        <CalendarPaper key={base} {...link} items={renewals(store.items,base)} month={base}
          added={added} navigate={navigate} openDate={(day,group) => {
            if (flight) return;
            if (!group.length) add(day);
            else if (group.length===1) link.select(group[0]);
            else open({type:"group", day, items:group});
          }}/>
        <PageFlipEngine page={flight?.page ?? null} draw={flip.draw} turn={flip.turn}/>
        <SpiralBinding/>
      </div>
      <SubscriptionList {...link} month={display} items={items} add={() => add()}/>
      {store.temporary && <p className="text-center text-sm">Storage unavailable. Changes will last until you reload.</p>}
    </div>
    <AnimatePresence>
      {panel && <Sheet close={() => open(null)}>
        {panel.type==="info" && <>
          <h2 id="sheet-title">Using the calendar</h2>
          <div className="tips">
            <p>Drag up from the bottom corners to turn the page. Pull down from the rings to go back. You can also use the arrow keys.</p>
            <p>Tap an empty date to add a subscription. Tap a sticker to see or edit its renewals.</p>
            <p>This calendar starts in January 2027 with sample subscriptions. Changes are stored in this browser and won’t affect your actual bills.</p>
            <label className="flex items-center justify-between">Paper sounds
              <input type="checkbox" checked={sound.enabled} onChange={e => sound.setEnabled(e.target.checked)}/>
            </label>
          </div>
          <button className="primary" onClick={() => add()}>Add subscription</button>
        </>}
        {panel.type==="detail" && <SubscriptionDetails item={panel.item} month={month}
          edit={() => open({type:"edit", item:panel.item, day: panel.item.day})}
          remove={() => {sound.play("peel"); store.remove(panel.item.id); hover(null); open(null);}}/>}
        {panel.type==="group" && <Group panel={panel} month={month} open={open}/>}
        {panel.type==="edit" && <AddSubscriptionSheet item={panel.item} day={panel.day} month={month}
          save={item => {
            store.save(item);
            if (!renewals([item], month).length) {
              const [y,m] = item.start.split("-").map(Number);
              flip.setMonth(y*12+m-1);
            }
            setAdded(item.id);
            hover(null);
            open(null);
            sound.play("land");
          }}/>}
      </Sheet>}
    </AnimatePresence>
  </LayoutGroup></MotionConfig>;
}
