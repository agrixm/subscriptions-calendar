import { useState, useRef, useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronDown, Check, Plus } from "lucide-react";
import { formattedDate, monthName, price, type Renewal } from "../lib/calendar";
import { Logo, type LinkProps } from "./CalendarPaper";

const slide = {duration: .35, ease: [.22,1,.36,1]} as const;
export function AnimatedCurrency({month, paise}: {month:number; paise:number}) {
  const value = price(paise);
  const reduce = useReducedMotion();
  return <div className="summary" aria-live="polite" aria-atomic>
    <span className="sr-only">{value} due in {monthName(month)}</span>
    <div className="amount" aria-hidden style={{fontSize:value.length>7 ? "clamp(31px,9vw,42px)" : undefined}}>
      <span>{value[0]}</span>
      {value.slice(1).split("").map((digit,i) =>
        <span className="digit" key={value.length-i}>
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span key={digit} initial={{y:"100%"}} animate={{y:0}} exit={{y:"-100%"}}
              transition={reduce ? {duration:0} : {...slide, delay: i*.025}}>{digit}</motion.span>
          </AnimatePresence>
        </span>)}
    </div>
    <div className="due" aria-hidden>Due in <AnimatePresence mode="popLayout" initial={false}>
      <motion.span className="inline-block" key={month} initial={{opacity:0,y:5}} animate={{opacity:1,y:0}}
        exit={{opacity:0,y:-5}} transition={reduce ? {duration:0} : slide}>{monthName(month)}</motion.span>
    </AnimatePresence></div>
  </div>;
}

export function SubscriptionList({month, items, select, hover, hovered, add}: LinkProps & {
  month:number; items: Renewal[]; add: () => void;
}) {
  const [sort, setSort] = useState("date");
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function close(e: Event) { if (!menu.current?.contains(e.target as Node)) setOpen(false); }
    function escape(e: KeyboardEvent) { if (e.key==="Escape") setOpen(false); }
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const sorted = items.slice();
  if (sort==="name") sorted.sort((a,b) => a.name.localeCompare(b.name));
  if (sort==="price") sorted.sort((a,b) => b.paise-a.paise);
  return <section className="upcoming" aria-label="Upcoming">
    <div className="flex items-center justify-between">
      <h2>Upcoming</h2>
      <div className="relative z-10" ref={menu}>
        <button className="sort" aria-expanded={open} onClick={() => setOpen(!open)}>By {sort}<ChevronDown size={15}/></button>
        <AnimatePresence>
          {open && <motion.div className="menu" initial={{opacity:0,scale:.93,y:-4}} animate={{opacity:1,scale:1,y:0}}
            exit={{opacity:0,scale:.97}} transition={{duration:.15}}>
            {["date","price","name"].map(key =>
              <button key={key} onClick={() => {setSort(key); setOpen(false);}}>By {key}{sort===key && <Check size={15}/>}</button>)}
          </motion.div>}
        </AnimatePresence>
      </div>
    </div>
    <div className="list">
      <AnimatePresence initial={false} mode="popLayout">
        {sorted.map(item => <motion.button key={item.id} layout="position" transition={slide}
          className={"row" + (item.id === hovered ? " hot" : "")} onClick={() => select(item)}
          initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-6}}
          onMouseEnter={() => hover(item.id)} onMouseLeave={() => hover(null)}
          onFocus={() => hover(item.id)} onBlur={() => hover(null)}>
          <Logo brand={item.brand}/>
          <span className="min-w-0 text-left">
            <strong className="block truncate">{item.name}</strong>
            <small className="block">{formattedDate(month,item.day)}</small>
          </span>
          <span className="ml-auto">{price(item.paise)}</span>
        </motion.button>)}
      </AnimatePresence>
      {!items.length && <p className="py-5 text-center text-sm text-neutral-500">No renewals this month</p>}
    </div>
    <button className="add" onClick={add}><Plus size={18}/>Add subscription</button>
  </section>;
}
