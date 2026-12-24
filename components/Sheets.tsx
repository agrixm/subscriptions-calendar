import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { X, Plus } from "lucide-react";
import { brands, formattedDate, isoDate, price, type Brand, type Subscription, type Renewal } from "../lib/calendar";
import { Logo } from "./CalendarPaper";

export type Panel = {type:"info"} | {type:"detail"; item:Renewal}
  | {type:"group"; day:number; items:Renewal[]} | {type:"edit"; day:number; item?:Subscription};

export function Sheet({close, children}: {close:()=>void; children:React.ReactNode}) {
  const box = useRef<HTMLDivElement>(null);
  const dismiss = useRef(close);
  dismiss.current = close;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    box.current?.focus({preventScroll:true});
    function key(e: KeyboardEvent) {
      if (e.key==="Escape") dismiss.current();
      if (e.key==="Tab" && box.current) {
        const buttons = box.current.querySelectorAll<HTMLElement>("button,input,select");
        const first = buttons[0], last = buttons[buttons.length-1];
        if (e.shiftKey && (document.activeElement===first || document.activeElement===box.current)) {
          last.focus(); e.preventDefault();
        } else if (!e.shiftKey && document.activeElement===last) { first.focus(); e.preventDefault(); }
      }
    }
    document.addEventListener("keydown",key);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown",key);
      previous?.focus({preventScroll:true});
    };
  }, []);
  return <div className="overlay">
    <motion.div className="backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={close}/>
    <motion.div role="dialog" aria-modal="true" aria-labelledby="sheet-title" tabIndex={-1}
      ref={box} className="sheet" initial={{y:"102%"}} animate={{y:0}} exit={{y:"102%"}}
      transition={{type:"spring", stiffness:300, damping:32}}>
      <button className="close" aria-label="Close" onClick={close}><X size={18}/></button>
      {children}
    </motion.div>
  </div>;
}
export function SubscriptionDetails({item, month, remove, edit}: {
  item: Renewal; month:number; remove:()=>void; edit:()=>void;
}) {
  const [confirm, setConfirm] = useState(false);
  return <div className="detail">
    <Logo brand={item.brand} shared={"sticker-"+item.id}/>
    <h2 id="sheet-title">{item.name}</h2>
    <p>{price(item.paise)} / {item.cycle === "monthly" ? "month" : "year"}</p>
    <div className="renewal">Next renewal<strong>{formattedDate(month,item.day,true)}</strong></div>
    {confirm ? <>
      <p className="mb-4">Remove this subscription and all its renewals from your calendar?</p>
      <button className="primary red" onClick={remove}>Confirm removal</button>
      <button className="secondary" onClick={() => setConfirm(false)}>Cancel</button>
    </> : <>
      <button className="primary" onClick={edit}>Edit subscription</button>
      <button className="secondary danger" onClick={() => setConfirm(true)}>Remove subscription</button>
    </>}
  </div>;
}
export function AddSubscriptionSheet({month, day, item, save}: {
  month:number; day:number; item?: Subscription; save: (item:Subscription)=>void;
}) {
  const [brand, setBrand] = useState<Brand>(item?.brand ?? "youtubemusic");
  const [name, setName] = useState(item?.name ?? brands[brand][0]);
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    save({ id:item?.id ?? crypto.randomUUID(), brand, name:name.trim(),
      start:String(data.get("start")), paise:Math.round(Number(data.get("amount"))*100),
      cycle:data.get("cycle") as Subscription["cycle"] });
  }
  return <form onSubmit={submit}>
    <h2 id="sheet-title">{item ? "Edit" : "Add"} subscription</h2>
    <div className="choices">
      {(Object.keys(brands) as Brand[]).map(key => <button type="button" aria-label={brands[key][0]}
        aria-pressed={brand===key} key={key} onClick={() => {
          setBrand(key); setName(brands[key][0]);
        }}><Logo brand={key}/></button>)}
    </div>
    <label>Name<input required maxLength={48} pattern=".*\S.*" value={name} onChange={e => setName(e.target.value)} placeholder="Subscription name"/></label>
    <div className="grid grid-cols-2 gap-3">
      <label>Price (₹)<input type="number" required name="amount" min=".01" max="99999.99" step=".01"
        inputMode="decimal" defaultValue={item && item.paise/100} placeholder="0.00"/></label>
      <label>Billing cycle<select name="cycle" defaultValue={item?.cycle}>
        <option value="monthly">Monthly</option><option value="yearly">Yearly</option>
      </select></label>
    </div>
    <label>First renewal<input name="start" required type="date" min="1900-01-01" max="9999-12-31"
      defaultValue={item?.start ?? isoDate(month, day)}/></label>
    <button className="primary" type="submit">{item ? "Save changes" : "Add subscription"}</button>
  </form>;
}
export function Group({panel, month, open}: {
  panel:Extract<Panel,{type:"group"}>; month:number; open:(panel:Panel)=>void;
}) {
  return <>
    <h2 id="sheet-title">{formattedDate(month,panel.day)}</h2>
    {panel.items.map(item => <button className="row" key={item.id} onClick={() => open({type:"detail",item})}>
      <Logo brand={item.brand}/><span className="truncate">{item.name}</span><span className="ml-auto">{price(item.paise)}</span>
    </button>)}
    <button className="add" onClick={() => open({type:"edit",day:panel.day})}><Plus size={18}/>Add subscription</button>
  </>;
}
