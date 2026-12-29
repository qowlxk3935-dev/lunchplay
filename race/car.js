import * as THREE from './three.module.js';

// The panels carry their own highlights, so the night-time paint and glass
// stay legible on mobile without an environment map or postprocessing.
class Panels {
  positions = [];
  colors = [];
  palette = new Map();

  face(points, shade) {
    const shades = Array.isArray(shade) ? shade : null;
    for (let i = 1; i < points.length - 1; i++) {
      for (const j of [0, i, i + 1]) {
        const tint = shades ? shades[j] : shade;
        if (!this.palette.has(tint)) this.palette.set(tint, new THREE.Color(tint));
        const color = this.palette.get(tint);
        this.positions.push(...points[j]);
        this.colors.push(color.r, color.g, color.b);
      }
    }
  }

  strip(first, second, shades) {
    for (let i = 0; i < first.length - 1; i++) {
      this.face([first[i], first[i + 1], second[i + 1], second[i]], shades[i]);
    }
  }

  // A detail on the vertical plane of the nose or tail.
  rect(left, right, bottom, top, z, tint) {
    this.face([[left, bottom, z], [right, bottom, z], [right, top, z], [left, top, z]], tint);
  }

  mesh() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    return new THREE.Mesh(geometry, material);
  }
}

const carbon = 0x0b0b1d;
const steel = 0x343653;
const rubber = 0x100e1b;
const dark = 0x040510;
const chrome = 0xa4c5e8;

// Wheel in the YZ plane. All four wheels share the same geometry.
function makeWheel() {
  const wheel = new Panels();
  const tire = [[-.154,.33],[-.13,.357],[-.09,.36],[.09,.36],[.13,.357],[.154,.33],
    [.156,.266],[.154,.25],[.139,.238],[.102,.224],[.095,0]];
  const point = (x, radius, angle) => [x, radius * Math.cos(angle), radius * Math.sin(angle)];
  const ring = angle => tire.map(([x, radius]) => point(x, radius, angle));
  const step = Math.PI / 16;
  for (let i = 0; i < 32; i++) {
    wheel.strip(ring(i * step), ring((i+1) * step),
      [rubber, carbon, i % 2 ? 0x161424 : 0x11101d, carbon, rubber, rubber,
        steel, i % 8 === 0 ? 0x83efff : 0x4c527c, steel, dark]);
  }
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    const arms = [point(.156, .052, a-.61), point(.146,.244,a-.17),
      point(.146,.244,a+.09), point(.156,.052,a+.61)];
    wheel.face(arms, [carbon, steel, 0x7b8cad, carbon]);
    wheel.face([arms[2], arms[3], point(.157,.053,a+.3)], chrome);
  }
  wheel.face(Array.from({length: 8}, (_, i) => point(.159,.06,i*Math.PI/4)), steel);
  return wheel.mesh();
}

function plate(panels) {
  panels.rect(-.222,.222,.346,.491,2.18,carbon);
  panels.rect(-.201,.201,.358,.479,2.183,0xf2f3ff);
  const letters = [
    ['100','100','100','100','111'], // L
    ['101','101','101','101','111'],
    ['1001','1101','1111','1011','1001'],
    ['111','100','100','100','111'],
    ['101','101','111','101','101']
  ];
  let x = -.17;
  for (const glyph of letters) {
    glyph.forEach((line, row) => {
      const y = .46 - row * .017;
      for (let i = 0; i < line.length; i++) {
        const left = x + .017 * i;
        if (line[i] === '1') panels.rect(left,left+.017,y-.017,y,2.185,carbon);
      }
    });
    x += .017 * (glyph[0].length + 1);
  }
}

// Fake soft pools of light on the road, plus haloes on the rear light bar.
// All the ellipses of each blend type share a draw call.
function softLights(shadow = false) {
  const positions = [], colors = [], uv = [], indices = [];
  function glow(x, y, z, width, height, tint, strength, vertical = false) {
    const color = new THREE.Color(tint);
    const start = positions.length / 3;
    for (const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      positions.push(x + u * width, y + (vertical ? v * height : 0), z + (vertical ? 0 : v * height));
      colors.push(color.r, color.g, color.b, strength);
      uv.push(u, v);
    }
    indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  if (shadow) {
    glow(0,.024,0,1.62,3.16,0x010212,1);
  } else {
    glow(0,.033,.12,1.84,3.15,0x1dbaff,.48);
    for (const s of [-1,1]) {
      glow(s*.94,.036,.05,.52,1.78,0x15dfff,.5);
      glow(s*.64,.037,2.13,.87,1.47,0xff1263,.4);
      glow(s*.69,.029,-4.2,1.48,3.9,0x79dbff,.22);
      glow(s*.48,.69,2.225,.66,.175,0xff0764,.66,true);
      glow(s*.815,.675,2.227,.32,.26,0xfe0c66,.28,true);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('tint', new THREE.Float32BufferAttribute(colors,4));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: shadow ? THREE.NormalBlending : THREE.AdditiveBlending,
    vertexShader: `
      attribute vec4 tint;
      varying vec2 coord;
      varying vec4 shade;
      void main(){
        coord = uv;
        shade = tint;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 coord;
      varying vec4 shade;
      void main(){
        float r = dot(coord, coord);
        float falloff = ${shadow ? '1.0 - smoothstep(.28,1.,r)' : 'pow(max(1.-r,0.), 2.)'};
        gl_FragColor = vec4(shade.rgb, shade.a * falloff);
        #include <colorspace_fragment>
      }`
  });
  material.forceSinglePass = true;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = shadow ? 1 : 2;
  return mesh;
}

export function createCar(color = '#e5efff') {
  const car = new THREE.Group();
  const body = new Panels();
  const brakes = new Panels();
  const flames = new Panels();
  const base = new THREE.Color(color);
  const paint = (intensity, neon = 0x101022, blend = .07) =>
    base.clone().multiplyScalar(intensity).lerp(new THREE.Color(neon), blend);
  const trim = paint(.22,0x292441,.24);
  const recess = paint(.048,0x170f32,.48);
  const deck = paint(.78,0x9c91ff,.13);

  // [distance aft, half-width, shoulder height]. Taper the front and
  // square the rear off into a wide, chamfered tail.
  const contours = [
    [-2.2,.86,.49],[-1.99,.99,.64],[-1.78,1.01,.75],[-1.34,1.03,.805],[-.94,1,.78],
    [-.54,.98,.769],[.49,.98,.8],[.96,1.03,.84],[1.36,1.068,.897],[1.78,1.063,.886],
    [1.99,1.043,.86],[2.15,.96,.842]
  ];
  const wheelCenters = [-1.36,1.36];
  const wheel = makeWheel();
  const wheels = [];

  for (const s of [-1,1]) {
    const neon = s < 0 ? 0x00f4ff : 0xff367e;
    const glint = paint(.88,neon,.27);
    const reflection = paint(.38,neon,.26);
    const side = paint(.25,neon,.13);
    const shoulder = ([z,w,h]) => [[0,h-.045,z],[s*w*.71,h-.034,z],[s*w*.906,h+.012,z],
      [s*w*.975,h,z],[s*w,h-.055,z]];
    for (let i = 1; i < contours.length; i++) {
      const first = contours[i-1], second = contours[i];
      body.strip(shoulder(first), shoulder(second),
        [[deck,glint,glint,deck], [glint,side,side,glint],glint,reflection]);
    }

    // Circular wheel arches rather than flat-sided slabs around the tires.
    const quarter = z => {
      const i = contours.findIndex(point => point[0] >= z);
      const [z0,w0,h0] = contours[Math.max(0,i-1)];
      const [z1,w1,h1] = contours[i];
      const mix = z0 === z1 ? 0 : (z-z0)/(z1-z0);
      const w = w0+(w1-w0)*mix;
      const h = h0+(h1-h0)*mix-.055;
      const distance = Math.abs(Math.abs(z)-1.36);
      const floor = z > 1.76 ? .35 : .15;
      const edge = distance > .4 ? floor : .355 + Math.sqrt(Math.max(0, .16 - distance*distance));
      return [[s*w,h,z],[s*(w+.004),Math.max(h-.04,edge),z],
        [s*(w-.012),Math.max(.4,edge),z],[s*(w-.03),edge,z],[s*.65,edge,z]];
    };
    const samples = contours.map(point => point[0]);
    for (const center of wheelCenters) {
      samples.push(center-.402,center+.402);
      for (let i = 0; i <= 16; i++) samples.push(center + Math.cos(i*Math.PI/16)*.4);
      const tire = wheel.clone();
      tire.position.set(s*.89,.36,center);
      car.add(tire);
      wheels.push({tire,s,front:center<0});
    }
    samples.sort((a,b)=>a-b);
    for (let i=1; i<samples.length; i++) {
      body.strip(quarter(samples[i-1]),quarter(samples[i]),[side,[reflection,trim,trim,reflection],recess,dark]);
    }
    body.face([[s*.98,.15,-.96],[s*1.033,.17,.952],[s*1.018,.51,.943],[s*.99,.26,-.956]],carbon);
    body.face([[s*.995,.18,-.96],[s*1.056,.18,.95],[s*1.056,.206,.95]],neon);
    body.face([[s*1.018,.307,.256],[s*1.036,.563,.453],[s*1.052,.621,.86],[s*1.043,.3,.853]],carbon);
    for (let i=0; i<3; i++) {
      const y=.337+.082*i, z=.314+.066*i;
      body.face([[s*1.052,y,z],[s*1.052,y+.033,.849],[s*1.052,y+.042,.849],
        [s*1.052,y+.009,z]],reflection);
    }

    // Windshield, side glass, roof, wraparound rear screen and buttresses.
    const roofFront = [s*.593,1.247,-.24], roofRear = [s*.608,1.26,.44];
    const frontCorner = [s*.786,.792,-1.064], backCorner = [s*.77,.855,1.455];
    body.face([[0,.79,-1.064],frontCorner,roofFront,[0,1.267,-.24]],
      [0x0c152c,0x111937,0x424669,0x211c38]);
    body.face([[0,1.267,-.24],roofFront,roofRear,[0,1.28,.44]], [deck,glint,glint,deck]);
    body.face([[0,1.28,.44],roofRear,backCorner,[0,.844,1.455]],
      [0x17162f,0x3a3765,0x131527,0x040617]);
    body.face([frontCorner,roofFront,roofRear,backCorner,[s*.85,.795,.24]],dark);
    body.face([[s*.813,.809,-.866],[s*.641,1.193,-.215],[s*.643,1.196,.31],
      [s*.792,.865,.946],[s*.87,.817,.29]],[0x161832,steel,0x252047,0x0c1329,0x040413]);
    body.face([[s*.8,.802,-1.077],roofFront,[s*.679,1.18,-.185],[s*.828,.796,-.912]],reflection);
    const pillar = [s*.687,1.222,.474];
    body.face([roofFront,roofRear,pillar,[s*.648,1.181,-.205]],glint);
    body.face([roofRear,pillar,[s*.943,.872,1.475],backCorner],[glint,deck,reflection,glint]);
    body.face([pillar,[s*.67,1.177,.3],[s*.821,.813,.83],[s*.943,.872,1.475]],side);
    body.face([backCorner,[s*.943,.872,1.475],[s*.983,.893,1.761],[s*.71,.867,1.765]],glint);
    body.face([[s*.85,.78,-.75],[s*1.064,.873,-.783],[s*1.075,.948,-.793],
      [s*.912,.93,-.778]],side);
    body.face([[s*.92,.909,-.764],[s*1.051,.922,-.766],[s*1.046,.877,-.766],[s*.95,.873,-.766]],steel);

    // Recessed front intakes, segmented white headlights and splitter.
    body.rect(0,s*.86,.15,.46,-2.2,carbon);
    body.rect(s*.16,s*.857,.393,.49,-2.201,trim);
    body.rect(s*.39,s*.844,.408,.467,-2.205,0x9fffff);
    body.rect(s*.44,s*.842,.431,.46,-2.21,0xffffff);
    body.rect(0,s*.903,.124,.178,-2.232,steel);
    body.rect(s*.12,s*.9,.166,.18,-2.234,neon);
    body.face([[s*.95,.637,-2.024],[s*.853,.455,-2.213],[s*.405,.455,-2.213],[s*.5,.614,-2.015]],chrome);
    body.face([[s*.85,.445,-2.213],[s*.986,.576,-2.042],[s*.983,.54,-2.042],[s*.85,.409,-2.213]],0x9effff);
    for (let i = 0; i < 3; i++) {
      const z = -1.7 + i*.092, y = .735 + i*.0115;
      body.face([[s*.305,y,z],[s*.493,y,z],[s*.505,y+.008,z+.06],[s*.316,y+.008,z+.06]],carbon);
    }
    body.rect(s*.139,s*.787,.192,.32,-2.207,side);
    body.rect(s*.178,s*.731,.192,.31,-2.209,dark);
    for (let i=0; i<3; i++) {
      body.rect(s*.171,s*.732,.206+i*.033,.218+i*.033,-2.211,steel);
    }

    // Sculpted bumper returns and inset black rear fascia.
    body.rect(0,s*.962,.352,.799,2.15,carbon);
    body.rect(0,s*.76,.195,.355,2.15,carbon);
    body.rect(0,s*.958,.762,.843,2.155,[deck,glint,side,trim]);
    body.face([[0,.843,2.155],[s*.958,.843,2.155],[s*.951,.882,1.97],[0,.825,1.97]],[deck,glint,glint,deck]);
    body.rect(0,s*.959,.81,.834,2.161,[deck,glint,glint,deck]);
    body.rect(0,s*.96,.741,.769,2.159,steel);
    body.face([[s*.925,.779,2.157],[s*.964,.78,2.158],[s*1.01,.43,2.029],
      [s*.943,.505,2.173]],[glint,reflection,side,trim]);
    body.face([[s*.859,.539,2.17],[s*1.011,.477,2.023],[s*1.006,.282,2.042],[s*.922,.334,2.179]],side);
    body.face([[s*.949,.544,2.167],[s*.831,.493,2.18],[s*.279,.503,2.18],
      [s*.235,.546,2.171]], [glint,reflection,deck,glint]);
    body.face([[0,.55,2.17],[s*.941,.55,2.17],[s*.93,.515,2.18],[0,.513,2.18]],[deck,glint,glint,deck]);
    body.face([[s*.93,.533,2.17],[s*.971,.53,2.132],[s*.927,.333,2.18],
      [s*.789,.307,2.181]], [deck,reflection,trim,recess]);
    body.face([[s*.324,.517,2.172],[s*.219,.515,2.172],[s*.22,.335,2.172],[s*.403,.335,2.172]],trim);
    body.rect(s*.23,s*.77,.289,.34,2.184,recess);
    body.rect(s*.222,s*.928,.329,.346,2.185,reflection);
    for (let i=0; i<4; i++) {
      body.rect(s*(.37+i*.017),s*(.862-i*.016),.459-i*.031,.471-i*.031,2.176,steel);
    }
    body.face([[s*.928,.33,2.185],[s*.81,.33,2.185],[s*.66,.182,2.186],[s*.777,.182,2.186]],carbon);

    // Parallel pink light blades wrap down into each rear quarter.
    body.rect(s*.093,s*.79,.681,.726,2.169,0xe20043);
    body.rect(s*.098,s*.79,.695,.709,2.174,0xffcadd);
    for (let i=0; i<2; i++) {
      const y = .652 + i*.096, x = .74 + i*.084;
      const blade = (z, thickness, tint) => {
        body.rect(s*.378,s*x,y-thickness,y+thickness,z,tint);
        body.face([[s*x,y+thickness,z],[s*(x+.105),.569+thickness,z],
          [s*(x+.105),.569-thickness,z],[s*x,y-thickness,z]],tint);
      };
      blade(2.175,.022,0xff005b);
      blade(2.178,.008,0xffdcee);
    }
    body.face([[s*.786,.726,2.168],[s*.905,.569,2.168],[s*.866,.569,2.168],
      [s*.752,.683,2.168]],0xfe0a60);
    body.face([[0,.635,2.172],[s*.078,.684,2.172],[s*.036,.682,2.172],[0,.661,2.172]],chrome);
    body.rect(0,s*.051,.614,.622,2.174,chrome);
    brakes.rect(s*.096,s*.783,.675,.726,2.173,0xff425a);

    // Paired exhaust nozzles sit beside a finned lower diffuser.
    for (const x of [.526,.683]) {
      const nozzle = (radius, z) => Array.from({length:12}, (_,i)=>{
        const a = i*Math.PI/6;
        return [s*(x+radius*Math.cos(a)),.242+radius*Math.sin(a),z];
      });
      const inlet = nozzle(.076,2.146);
      const outlet = nozzle(.076,2.231);
      body.strip([...inlet,inlet[0]],[...outlet,outlet[0]],Array(12).fill(steel));
      body.face(nozzle(.076,2.231),reflection);
      body.face(nozzle(.069,2.233),chrome);
      body.face(nozzle(.063,2.235),dark);
      body.face(nozzle(.049,2.237),[...Array(6).fill(0x0a0a16),...Array(6).fill(0x560f32)]);
      const mouth = nozzle(.063,2.239);
      for (let i=0; i<12; i++) {
        flames.face([mouth[i],mouth[(i+1)%12],[s*x,.22,2.91]], [0xffffff,0x4dfbff,0x1d4aff]);
      }
    }
    body.rect(0,s*.444,.14,.339,2.184,dark);
    body.rect(0,s*.43,.14,.153,2.207,neon);
    for (let i=0; i<4; i++) {
      const x = .041+i*.111;
      body.face([[s*x,.116,2.203],[s*(x+.063),.116,2.203],[s*(x+.049),.3,2.19],
        [s*(x+.026),.3,2.189]],[carbon,steel,0x222238,carbon]);
    }

    // Twin supports and swept wing with carbon end plates.
    body.face([[s*.446,.85,1.58],[s*.555,.84,1.58],[s*.616,1.061,1.92],[s*.542,1.067,1.92]],carbon);
    body.face([[s*.456,.856,1.754],[s*.505,.857,1.754],[s*.599,1.063,1.925],
      [s*.545,1.067,1.924]],[steel,steel,carbon,carbon]);
    body.face([[0,1.05,1.745],[s*1.004,1.079,1.65],[s*1.004,1.099,1.926],[0,1.081,2.007]],
      [carbon,0x3b4161,steel,0x1c1c34]);
    body.face([[0,1.081,2.007],[s*1.004,1.099,1.926],[s*1.004,1.044,1.926],[0,1.037,2.007]],carbon);
    body.face([[0,1.081,2.009],[s*1.004,1.1,1.928],[s*1.004,1.089,1.928],[0,1.069,2.009]],reflection);
    body.face([[s*.967,1.026,1.98],[s*1.043,1.02,1.98],[s*1.019,1.157,1.596],
      [s*.969,1.142,1.596]],side);
    body.rect(0,s*.226,1.046,1.061,2.012,0xb20736);
    brakes.rect(0,s*.226,1.044,1.068,2.014,0xff6a7d);
  }

  for (let i=0; i<6; i++) {
    const z = .78+i*.12, y = 1.265-(z-.44)*.409, w=.597+i*.019;
    body.face([[-w,y,z],[w,y,z],[w+.014,y-.023,z+.093],[-w-.014,y-.023,z+.093]],
      [steel,steel,carbon,carbon]);
    body.rect(-w-.014,w+.014,y-.04,y-.023,z+.093,carbon);
  }
  body.face([[-.76,.163,-2.188],[.76,.163,-2.188],[.76,.163,2.16],[-.76,.163,2.16]],carbon);
  plate(body);
  const brakeLights = brakes.mesh();
  const exhaust = flames.mesh();
  brakeLights.visible = exhaust.visible = false;
  car.add(body.mesh(), brakeLights, exhaust, softLights(true), softLights());
  let roll = 0;
  car.userData.update = (dt, speed, steer, braking, boosting) => {
    roll = (roll - speed*dt/.36) % (2*Math.PI);
    for (const {tire,s,front} of wheels) {
      const turn = front ? -steer*.42 : 0;
      tire.rotation.set(roll*s, turn + (s<0 ? Math.PI : 0), 0, 'YXZ');
    }
    brakeLights.visible = !!braking;
    exhaust.visible = !!boosting;
    if (boosting) {
      exhaust.scale.z = .82 + .36*Math.random();
      exhaust.position.z = 2.239 * (1 - exhaust.scale.z);
    }
  };
  car.userData.update(0,0,0,false,false);
  return car;
}
