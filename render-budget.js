// Keep at least CSS resolution on desktop, even after scaling the HDR buffers.
export function renderBudget({touch, cores, width, height, ratio, scale=1}){
  const compact = touch || width<700 || (cores>0 && cores<=4);
  const pixels = compact ? 1050000 : 2650000;
  const native = Math.max(.8,ratio||1);
  const pixelRatio = Math.min(native,compact?1.45:1.75,Math.sqrt(pixels/Math.max(1,width*height)));
  const floor = Math.min(pixelRatio,compact?1:1.14);
  return {
    compact,
    ratio: Math.max(floor,pixelRatio*scale),
    shadows: compact ? 1280 : 2048,
    grass: compact ? 9400 : 16400
  };
}
