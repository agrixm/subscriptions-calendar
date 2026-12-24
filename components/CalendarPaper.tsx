import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { brands, calendarGrid, monthName, weekdays, year, type Brand, type Renewal } from "../lib/calendar";
import { GRID_HEIGHT, GRID_TOP, INSET } from "../lib/paper";
import { offsetX } from "../lib/print";

export function PaperStack() {
  return <div className="paper-stack" aria-hidden><i/><i/><i/></div>;
}
export function SpiralBinding() {
  return <div className="spiral" aria-hidden>
    {Array.from({length: 12}, (_,i) => <span key={i}><i/></span>)}
  </div>;
}
export function Logo({ brand, shared }: { brand: Brand; shared?: string }) {
  const [, color, scale] = brands[brand];
  return <motion.span layoutId={shared} className="brand" style={{backgroundColor: color, borderRadius: "27%"}}
    transition={{type:"spring", stiffness: 360, damping: 33}}>
    <img alt="" src={"/brands/"+brand+".svg"} draggable={false} style={{ width: 100*scale+"%", height: 100*scale+"%" }}/>
  </motion.span>;
}

export const stickerSpring = { type: "spring", stiffness: 380, damping: 24, mass: .7 } as const;
function StickerDateBadge({day}: {day: number}) {
  return <span className="badge">{day}</span>;
}

function SubscriptionSticker({group, hot, added, pressed}: {
  group: Renewal[]; hot: boolean; added: string; pressed:boolean;
}) {
  const reduce = useReducedMotion();
  const item = group[0];
  const tilt = brands[item.brand][3];
  const landing = !reduce && added === item.id;
  const down = pressed && !reduce;
  const lifted = hot && !reduce && !down;
  return <motion.span className="sticker" style={{x: offsetX(item.brand)}}
    initial={landing ? {y: -48, scale: 1.42, rotateX: 58, rotate: -22, opacity: 0} : false}
    animate={{y: down ? 0 : lifted ? -6 : -2, scale: down ? .94 : lifted ? 1.08 : 1,
      rotateX: lifted ? 7 : 0, rotateY: lifted ? -6 : 0, rotate: down ? -tilt*.55 : 0, opacity: 1}}
    exit={reduce ? {opacity: 0} : {rotateY: [0, -44, -60], rotate: 22, y: -42,
      scale: .42, opacity: 0, transition:{duration:.36}}}
    transition={landing ? {...stickerSpring, delay:.14} : stickerSpring}>
    {group[1] && <span className="under"><Logo brand={group[1].brand}/></span>}
    <motion.span className="vinyl" initial={false} animate={{rotate: hot && !reduce ? tilt*.26 : tilt}}
      transition={stickerSpring}>
      <Logo brand={item.brand} shared={"sticker-"+item.id}/>
    </motion.span>
    <StickerDateBadge day={item.day}/>
    {group.length>1 && <span className="count">{group.length}</span>}
  </motion.span>;
}

export interface LinkProps {
  hovered: string | null;
  hover: (id: string | null) => void;
  select: (item: Renewal) => void;
}
interface Props extends LinkProps {
  month: number;
  items: Renewal[];
  added: string;
  navigate: (dir: -1|1) => void;
  openDate: (day: number, group: Renewal[]) => void;
}

function CalendarGrid({ month, items, added, hovered, hover, openDate, navigate }: Props) {
  const {rows, cells} = calendarGrid(month, items);
  const [pressed, press] = useState<number | null>(null);
  return <>
    <div className="weekdays grid grid-cols-7" style={{left: INSET, right: INSET}} aria-hidden>
      {weekdays.map(d => <span key={d}>{d}</span>)}
    </div>
    <div className="dates grid grid-cols-7" data-rows={rows}
      style={{top: GRID_TOP, height: GRID_HEIGHT, left: INSET, right: INSET, gridTemplateRows: "repeat("+rows+",1fr)"}}>
      {cells.map(({day, outside, group}, i) => {
        const hot = group.some(item => item.id === hovered);
        const text = group.length ? group.map(item => item.name).join(", ") : "Add subscription";
        const label = monthName(month+outside)+" "+day+", "+(outside ? "View month" : text);
        return <button className={"cell" + (outside ? " outside" : "") + (hot ? " hot" : "")}
          key={i} aria-label={label} onClick={() => outside ? navigate(outside as -1|1) : openDate(day,group)}
          onPointerDown={() => group.length && press(i)} onPointerUp={() => press(null)}
          onPointerCancel={() => press(null)} onPointerLeave={() => press(null)}
          onMouseEnter={() => hover(group[0]?.id ?? null)} onMouseLeave={() => hover(null)}
          onFocus={() => hover(group[0]?.id ?? null)} onBlur={() => hover(null)}>
          <span className={group.length ? "invisible" : ""}>{day}</span>
          <AnimatePresence>
            {group.length>0 && <SubscriptionSticker key={group[0].id} group={group} hot={hot} added={added} pressed={pressed===i}/>}
          </AnimatePresence>
        </button>;
      })}
    </div>
  </>;
}
export function CalendarPaper(props: Props) {
  return <section className="paper" aria-label="Renewal calendar">
    <div className="grip" aria-hidden/>
    <div className="paper-head">
      <h2>{monthName(props.month)} <span>{year(props.month)}</span></h2>
      <button aria-label="Previous month" onClick={() => props.navigate(-1)}><ChevronLeft/></button>
      <button aria-label="Next month" onClick={() => props.navigate(1)}><ChevronRight/></button>
    </div>
    <CalendarGrid {...props}/>
  </section>;
}
