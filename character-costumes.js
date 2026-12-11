import * as T from './assets/three.module.js';
import {paintLabelBody,trimStockCostume,costumeKit} from './character-art.js?v=labels-20261126a';

// Details are native 3D surfaces attached to the original animated bones.
// The traveler's separate design never enters this path.
export function dressCharacter(id,model){
  if(!['ivan','granat','shaman','ermak'].includes(id))return;
  const bodies=[];model.traverse(o=>{if(o.isSkinnedMesh)bodies.push(o);});
  for(const body of bodies){trimStockCostume(id,body);paintLabelBody(id,body);}
  const {material:mat,mesh,group,bind,plate,ellipsoid,line,lock,band}=costumeKit(model,id);

  if(id==='ivan'){
    const hair=group('swept-green-hair'),green=mat('#62734d'),dark=mat('#3c5a48'),light=mat('#9b9c59');
    ellipsoid(.125,[1.13,.68,.92],dark,-.006,1.705,-.046,hair);
    for(let i=0;i<9;i++){const x=-.12+i*.031,z=-.045+(i%3)*.033;lock([[x,1.66,z],[x-.035,1.76,z+.025],[x+.035,1.82+(i%3)*.022,z-.02],[x+.075,1.83+(i%2)*.01,z-.055]],.035,.025,i%3===0?light:i%2?green:dark,hair);}
    for(const side of[-1,1])lock([[side*.115,1.71,-.06],[side*.133,1.66,-.02],[side*.108,1.60,.015]],.027,.025,dark,hair);
    bind(hair,'Head');
    const beard=group('angular-rust-beard'),rust=mat('#a14f2e'),orange=mat('#c4773e'),umber=mat('#704333');
    plate([[-.105,1.579],[-.086,1.48],[-.049,1.422],[.010,1.411],[.075,1.46],[.106,1.582],[.061,1.544],[0,1.526],[-.055,1.548]],.043,rust,0,0,.100,beard,.009);
    for(let i=0;i<7;i++){const x=-.075+i*.024;lock([[x,1.548,.151],[x+.008,1.49,.162],[x*.75,1.438+Math.abs(x)*.23,.139]],.012,.008,i%3?orange:umber,beard);}
    for(const side of[-1,1])lock([[side*.008,1.584,.165],[side*.048,1.592,.171],[side*.092,1.57,.144]],.020,.014,orange,beard);
    bind(beard,'Head');
    const shirt=group('coral-embroidered-collar'),coral=mat('#b45c47'),ochre=mat('#e6a763');
    plate([[-.027,1.39],[.030,1.39],[.034,1.15],[-.029,1.15]],.014,coral,0,0,.143,shirt,.004);
    for(let j=0;j<5;j++){const y=1.18+j*.038;line([[-.014,y,.162],[.013,y+.015,.163],[-.014,y+.03,.162]],.003,ochre,shirt);}
    for(const side of[-1,1])plate([[side*.035,1.395],[side*.115,1.356],[side*.083,1.325],[side*.029,1.366]],.012,coral,0,0,.124,shirt,.004);
    bind(shirt,'Spine02');
    for(const side of[-1,1]){const cuff=group('embroidered-cuff');const c=band(.052,.075,coral,side*.382,1.052,.005,cuff);c.rotation.z=side*-.70;line([[side*.357,1.065,.052],[side*.384,1.038,.059],[side*.411,1.034,.04]],.004,ochre,cuff);bind(cuff,side>0?'LeftForeArm':'RightForeArm');}
    const palette=group('wooden-palette');palette.position.set(.43,.93,.10);palette.rotation.set(.55,.10,.30);const shape=new T.Shape();shape.absellipse(0,0,.125,.085,0,Math.PI*2,false,0);mesh(new T.ExtrudeGeometry(shape,{depth:.012,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:2}),mat('#a17849'),0,0,0,palette);for(const[x,y,c]of[[-.075,.025,'#c7a34b'],[-.026,.05,'#a44f37'],[.027,.05,'#3d678f'],[.076,.019,'#638464']])ellipsoid(.019,[1,1,.22],mat(c),x,y,.019,palette);bind(palette,'LeftHand');
  }

  if(id==='granat'){
    const head=group('broad-afro'),hair=mat('#342332'),dark=mat('#241c27'),ridge=mat('#4b2c3c');
    ellipsoid(.185,[1.18,.88,.91],hair,0,1.768,-.047,head);
    const curls=new T.InstancedMesh(new T.IcosahedronGeometry(.025,1),dark,150),dummy=new T.Object3D();
    for(let i=0;i<150;i++){const u=(i+.5)/150,a=i*2.399963,h=Math.acos(1-2*u);dummy.position.set(Math.cos(a)*Math.sin(h)*.212,1.768+Math.cos(h)*.159,Math.sin(a)*Math.sin(h)*.165-.047);dummy.rotation.set(i*.17,i*.37,i*.23);dummy.scale.setScalar(.80+(Math.sin(i*6.8)*.5+.5)*.28);dummy.updateMatrix();curls.setMatrixAt(i,dummy.matrix);}curls.castShadow=true;curls.receiveShadow=true;head.add(curls);bind(head,'Head');
    const face=group('horseshoe-moustache'),lip=mat('#b54d67');
    for(const side of[-1,1]){lock([[side*.009,1.581,.123],[side*.056,1.593,.14],[side*.068,1.548,.148],[side*.044,1.493,.135]],.016,.011,ridge,face);lock([[side*.044,1.489,.132],[side*.020,1.466,.127],[0,1.477,.135]],.014,.009,ridge,face);}
    ellipsoid(.026,[1.45,.42,.30],lip,0,1.535,.159,face);
    const earring=mesh(new T.TorusGeometry(.027,.006,8,24),mat('#d6ac4e',.45),-.127,1.585,.020,face);earring.rotation.y=-.18;bind(face,'Head');
    const jacket=group('seventies-lapels'),plum=mat('#3b284d'),pink=mat('#d597af'),gold=mat('#d6ac4e',.43);
    plate([[-.085,1.382],[.085,1.382],[.033,1.05],[0,.98],[-.032,1.05]],.014,pink,0,0,.117,jacket,.004);
    for(const side of[-1,1]){plate([[side*.075,1.397],[side*.196,1.347],[side*.107,1.245],[side*.130,1.18],[side*.039,1.054]],.024,plum,0,0,.142,jacket,.005);for(let j=0;j<3;j++){const oval=ellipsoid(.012,[.55,1,.28],mat('#a63761'),side*(.105+j*.018),1.314-j*.029,.177,jacket);oval.rotation.z=side*.25;}}
    line([[-.145,1.366,.135],[-.135,1.255,.186],[-.075,1.173,.205],[.014,1.142,.205],[.097,1.188,.191],[.15,1.319,.135]],.009,gold,jacket);
    line([[-.11,1.326,.145],[-.075,1.145,.19],[.01,1.101,.196],[.089,1.19,.174]],.0035,gold,jacket);bind(jacket,'Spine02');
  }

  if(id==='shaman'){
    const navy=mat('#182d3b'),teal=mat('#49776e'),ochre=mat('#cd9a53'),red=mat('#a86456'),ivory=mat('#bcb49a');
    const head=group('swept-feather-headdress');
    const headBand=band(.133,.073,navy,0,1.723,.077,head);headBand.scale.z=.90;
    for(let i=0;i<10;i++){const t=i/9,a=-1.23+t*1.48,length=.26+(1-t)*.10,origin=new T.Group();origin.position.set(-.018+Math.sin(a)*.09,1.74+Math.cos(a)*.025,.045);origin.rotation.z=-a;origin.rotation.x=-.28;head.add(origin);const pts=[[-.008,0],[-.042,length*.34],[-.047,length*.72],[-.020,length*.93],[0,length],[.027,length*.88],[.043,length*.56],[.022,length*.21]];plate(pts,.012,navy,0,0,0,origin,.003);line([[0,.008,.018],[.003,length*.50,.019],[0,length*.96,.014]],.003,i%3?ochre:teal,origin);for(let j=0;j<3;j++)plate([[-.030,.075+j*.055],[.030,.083+j*.055],[.032,.103+j*.055],[-.028,.095+j*.055]],.005,j%2?ivory:teal,0,0,.015,origin,.001);}
    bind(head,'Head');
    const mask=group('faceted-ochre-mask');
    plate([[-.110,1.731],[-.087,1.58],[-.035,1.507],[.029,1.505],[.096,1.575],[.112,1.727],[.042,1.764],[-.039,1.764]],.025,navy,0,0,.226,mask,.007);
    plate([[-.095,1.704],[-.024,1.687],[-.018,1.628],[-.078,1.655]],.007,ochre,0,0,.258,mask,.002);
    plate([[.026,1.686],[.097,1.710],[.077,1.654],[.021,1.624]],.007,ochre,0,0,.258,mask,.002);
    plate([[-.017,1.683],[.012,1.697],[.039,1.609],[-.026,1.598],[.008,1.626]],.025,ochre,0,0,.259,mask,.003);
    plate([[-.055,1.571],[.045,1.571],[.013,1.534],[-.018,1.549]],.007,ochre,0,0,.258,mask,.002);
    for(const side of[-1,1]){line([[side*.038,1.686,.275],[side*.076,1.681,.272]],.005,navy,mask);for(let j=0;j<3;j++)lock([[side*(.095+j*.009),1.710,.12],[side*(.135+j*.012),1.589,.11],[side*(.123+j*.014),1.449+j*.022,.107]],.009,.006,j%2?ochre:teal,mask);}
    bind(mask,'Head');
    const collar=group('angular-shoulder-mantle');for(const side of[-1,1]){plate([[side*.025,1.451],[side*.14,1.494],[side*.26,1.392],[side*.18,1.361],[side*.028,1.400]],.021,teal,0,0,.126,collar,.005);line([[side*.034,1.432,.156],[side*.144,1.461,.154],[side*.225,1.395,.155]],.008,ochre,collar);}bind(collar,'Spine02');
    const fringe=group('striped-belt-fringe');for(let i=-5;i<=5;i++){const x=i*.035;lock([[x,.91,.167],[x+.009,.78,.18],[x-.011,.64+(i%2)*.04,.176]],.012,.005,i%2?teal:ochre,fringe);for(let j=0;j<2;j++)plate([[x-.010,.69+j*.09],[x+.012,.69+j*.09],[x+.013,.714+j*.09],[x-.011,.714+j*.09]],.004,j%2?red:navy,0,0,.187,fringe,.001);}bind(fringe,'Hips');
    const drum=group('hand-drum');drum.position.set(.45,1.08,.245);drum.rotation.y=-.16;mesh(new T.CylinderGeometry(.237,.237,.075,40),mat('#775f3e'),0,0,0,drum).rotation.x=Math.PI/2;mesh(new T.CircleGeometry(.227,40),navy,0,0,.041,drum);for(const z of[-.045,.044])mesh(new T.TorusGeometry(.238,.012,8,40),ochre,0,0,z,drum);for(let i=0;i<12;i++){const a=i/12*Math.PI*2,b=(i+.5)/12*Math.PI*2;line([[Math.cos(a)*.232,Math.sin(a)*.232,-.049],[Math.cos(b)*.232,Math.sin(b)*.232,.049]],.004,i%3?ivory:red,drum);}bind(drum,'LeftHand');
  }

  if(id==='ermak'){
    const slate=mat('#829182',.16),dark=mat('#495e5d',.16),light=mat('#a6ad94',.1),gold=mat('#d3a451',.38),rust=mat('#9e503a'),beardColour=mat('#735535');
    const helmet=group('pointed-faceted-helmet');
    const shell=mesh(new T.ConeGeometry(.153,.285,8,1,true),slate,0,1.817,.032,helmet);shell.scale.z=.90;shell.rotation.y=Math.PI/8;
    band(.154,.042,dark,0,1.687,.032,helmet).scale.z=.90;
    plate([[-.019,1.704],[.015,1.704],[.011,1.862],[0,1.939],[-.012,1.856]],.015,gold,0,0,.179,helmet,.003);
    for(const side of[-1,1]){plate([[side*.120,1.709],[side*.152,1.673],[side*.161,1.550],[side*.116,1.527],[side*.093,1.614]],.025,dark,0,0,.050,helmet,.004);plate([[side*.122,1.690],[side*.144,1.657],[side*.143,1.568],[side*.116,1.557]],.010,light,0,0,.079,helmet,.003);}
    bind(helmet,'Head');
    const beard=group('square-angular-beard');plate([[-.107,1.615],[-.104,1.485],[-.061,1.403],[.043,1.396],[.097,1.457],[.108,1.606],[.061,1.566],[0,1.551],[-.053,1.575]],.042,beardColour,0,0,.105,beard,.008);for(const side of[-1,1]){plate([[0,1.605],[side*.064,1.618],[side*.083,1.578],[side*.013,1.580]],.017,mat('#4c4732'),0,0,.158,beard,.004);line([[side*.03,1.51,.16],[side*.045,1.44,.151]],.005,mat('#a18649'),beard);}bind(beard,'Head');
    const armour=group('ochre-lamellar-breastplate');
    for(let row=0;row<4;row++){const y=1.101+row*.082,w=.190+row*.007;plate([[-w,y-.038],[w,y-.029],[w+.012,y+.037],[-w-.012,y+.031]],.031,row%2?gold:mat('#c28e39',.32),0,0,.171+row*.005,armour,.008);line([[-w+.018,y+.023,.211+row*.005],[w-.017,y+.027,.211+row*.005]],.0035,mat('#e2bd6b',.30),armour);for(const side of[-1,1])ellipsoid(.008,[1,1,.45],dark,side*(w-.018),y,.213+row*.005,armour);}
    bind(armour,'Spine01');
    for(const side of[-1,1]){const shoulder=group('angular-slate-pauldron');plate([[side*.157,1.484],[side*.262,1.537],[side*.367,1.435],[side*.313,1.319],[side*.201,1.357]],.075,slate,0,0,-.012,shoulder,.012);plate([[side*.182,1.467],[side*.254,1.507],[side*.312,1.444],[side*.284,1.391]],.012,light,0,0,.074,shoulder,.006);line([[side*.205,1.383,.079],[side*.286,1.351,.079],[side*.331,1.438,.079]],.006,gold,shoulder);bind(shoulder,side>0?'LeftArm':'RightArm');}
    const sash=group('rust-wrapped-sash');band(.247,.147,rust,0,.950,.035,sash);plate([[-.23,.898],[.229,.921],[.234,1.018],[-.232,.994]],.022,rust,0,0,.189,sash,.006);for(let j=0;j<3;j++)line([[-.19,.919+j*.03,.216],[.18,.933+j*.024,.219]],.004,mat('#bb7550'),sash);bind(sash,'Hips');
  }
  model.userData.labelCostumeVersion='labels-20261126a';
}
