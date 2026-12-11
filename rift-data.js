// A small tear in the printing plate, on the eastern edge of Granat's world.
export const RIFT_REALM='granat';
const direction=.24;
const width=.043;
const point=(realm,radius,offset=0)=>[
  Math.cos(direction+offset)*realm.radius*radius,
  Math.sin(direction+offset)*realm.radius*.92*radius
];
export const riftReturn=realm=>point(realm,.93);
export const riftContour=realm=>[[-.039,-.012],[-.009,.008],[.011,.037]].map(([a,b],i)=>[
  point(realm,.963+i*.003,a),point(realm,.971-i*.003,b)
]);

export function riftPassage(realm,x,z){
  if(realm?.id!==RIFT_REALM)return false;
  const nx=x/realm.radius,nz=z/(realm.radius*.92),r=Math.hypot(nx,nz);
  return r>=.925&&r<=1.045&&Math.abs(Math.atan2(nz,nx)-direction)<width;
}
export function crossedRift(realm,x,z){
  return riftPassage(realm,x,z)&&Math.hypot(x/realm.radius,z/(realm.radius*.92))>.970;
}
