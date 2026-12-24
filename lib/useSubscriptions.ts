import { useEffect, useState } from "react";
import { demo, validSubscription, type Subscription } from "./calendar";

const key = "subscriptions.calendar.inr.v1";
export function useSubscriptions() {
  const [items, setItems] = useState(demo);
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(key);
      if (!saved) return;
      const data = JSON.parse(saved);
      if (!Array.isArray(data) || !data.every(validSubscription)) throw Error();
      setItems(data);
    } catch { setTemporary(true); }
  }, []);
  function commit(next: Subscription[]) {
    setItems(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setTemporary(false);
    } catch { setTemporary(true); }
  }
  return {
    items, temporary,
    save(item: Subscription) {
      commit(items.some(i => i.id === item.id)
        ? items.map(i => i.id === item.id ? item : i)
        : [...items, item]);
    },
    remove(id: string) { commit(items.filter(item => item.id !== id)); },
  };
}
