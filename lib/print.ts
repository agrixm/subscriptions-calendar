import { brands, calendarGrid, monthName, weekdays, year, type Brand, type Renewal } from "./calendar";
import { GRID_HEIGHT, GRID_TOP, HEIGHT, INSET } from "./paper";

const images = new Map<Brand, HTMLImageElement>();
export function prepareInk() {
  return Promise.all((Object.keys(brands) as Brand[]).map(brand => {
    const image = new Image();
    image.src = "/brands/" + brand + ".svg";
    images.set(brand, image);
    return image.decode();
  }));
}
export const stickerSize = (rows: number, width: number) => rows === 6 || width < 310 ? 29 : 32;
export const offsetX = (brand: Brand) => brands[brand][3] < 0 ? -1.5 : -1;

// A high-resolution print of the same fixed-size layout used by CalendarGrid.
// This is drawn only when a turn begins, never on individual animation frames.
export function printPage(width: number, month: number, items: Renewal[], family: string) {
  const page = document.createElement("canvas");
  page.width = Math.round(width * 3);
  page.height = HEIGHT * 3;
  const ctx = page.getContext("2d")!;
  ctx.scale(3, 3);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, HEIGHT);
  function label(value: string, x: number, y: number, size = 16, weight = 450,
                 color = "#101010", align: CanvasTextAlign = "center", spacing = -0.4) {
    ctx.font = weight + " " + size + "px " + family;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.letterSpacing = spacing + "px";
    ctx.fillStyle = color;
    ctx.fillText(value, x, y + 1);
    return ctx.measureText(value).width;
  }
  const w = label(monthName(month), 22, 37, 20, 620, "#101010", "left", -0.8);
  label(String(year(month)), 28+w, 37, 20, 480, "#a0a0a2", "left", -0.65);
  for (const dir of [-1, 1]) {
    const x = width - 51 + 22 * dir;
    ctx.beginPath();
    ctx.moveTo(x-3*dir, 31);
    ctx.lineTo(x+3*dir, 37);
    ctx.lineTo(x-3*dir, 43);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#858585";
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.stroke();
  }
  const cellWidth = (width - INSET * 2) / 7;
  function column(i: number) { return INSET + cellWidth * (0.5 + i % 7); }
  weekdays.forEach((d,i) => label(d, column(i), 71, 12.5, 430, "#929296", "center", -0.2));
  const { rows, cells } = calendarGrid(month, items);
  const size = stickerSize(rows, width);
  function tile(x: number, y: number, side: number, radius: number, color: string) {
    ctx.save();
    ctx.shadowOffsetY = side > 20 ? 7 : 3;
    ctx.shadowBlur = side > 20 ? 14 : 8;
    ctx.shadowColor = "rgba(0,0,0,.22)";
    ctx.beginPath();
    ctx.roundRect(x-side/2, y-side/2, side, side, radius);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }
  cells.forEach(({ day, outside, group }, i) => {
    const x = column(i), y = GRID_TOP + GRID_HEIGHT / rows * (0.5 + Math.floor(i/7));
    if (!group.length) {
      label(String(day), x, y, 16, 450, outside ? "#cacacc" : "#101010");
      return;
    }
    group.slice(0, 2).reverse().forEach(item => {
      const brand = item.brand;
      const [, color, factor, tilt] = brands[brand];
      ctx.save();
      ctx.translate(x + offsetX(brand) + (group[0] === item ? 0 : 6), y - 2);
      ctx.rotate(tilt * Math.PI / 180);
      tile(0, 0, size, 9, color);
      ctx.clip();
      const image = images.get(brand);
      if (image?.naturalWidth) {
        const scale = size * factor / Math.max(image.naturalWidth, image.naturalHeight);
        const a = scale * image.naturalWidth, b = scale * image.naturalHeight;
        ctx.drawImage(image, -a/2, -b/2, a, b);
      }
      ctx.restore();
    });
    const bx = x + size/2 - 2, by = y + size/2 - 3;
    tile(bx, by, 17, 6, "white");
    label(String(day), bx, by, 11, 600);
    if (group.length > 1) {
      tile(bx, y-13, 16, 8, "#222");
      label(String(group.length), bx, y-13, 10, 600, "white");
    }
  });
  return page;
}
