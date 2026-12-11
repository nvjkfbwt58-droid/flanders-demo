// Render resolution can adapt independently of the world's assets and collision geometry.
export function renderBudget({touch, cores, width, height, ratio, scale=1}){
  const compact = touch || width<700 || (cores>0 && cores<=4);
  const pixels = compact ? 850000 : 2650000;
  const native = Math.max(.8,ratio||1);
  const pixelRatio = Math.min(native,compact?1.35:1.75,Math.sqrt(pixels/Math.max(1,width*height)));
  const floor = Math.min(pixelRatio,compact?.86:1.14);
  return {
    compact,
    ratio: Math.max(floor,pixelRatio*scale),
    shadows: compact ? 1024 : 2048,
    grass: compact ? 9400 : 16400
  };
}

export function nextRenderScale({compact,scale,mean,slowFrames,quietWindows}){
  const target=compact?25:22;
  if(mean>target&&slowFrames>.4)return {scale:Math.max(.69,scale*.9),quietWindows:0};
  if(mean<17.8&&slowFrames<.15){
    if(quietWindows>=2)return {scale:Math.min(1,scale*1.08),quietWindows:0};
    return {scale,quietWindows:quietWindows+1};
  }
  return {scale,quietWindows:0};
}
