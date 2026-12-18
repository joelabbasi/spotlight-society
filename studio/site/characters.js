import {WebGLRenderer,Scene,OrthographicCamera,Box3,Vector3,Group,HemisphereLight,DirectionalLight,SRGBColorSpace} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

export async function character(article, index, redraw) {
  const host = article.querySelector('.model');
  const renderer = new WebGLRenderer({alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
  renderer.outputColorSpace = SRGBColorSpace;
  const {scene:figure} = await new GLTFLoader().loadAsync('/assets/'+article.dataset.person+'.glb');
  const scene = new Scene(), pivot = new Group();
  const bounds = new Box3().setFromObject(figure);
  const size = bounds.getSize(new Vector3());
  const center = bounds.getCenter(new Vector3());
  figure.position.sub(center);
  pivot.scale.setScalar(1/size.y);
  pivot.add(figure);
  scene.add(pivot,new HemisphereLight(0xfff7ee,0xbddbc7,1.85));
  const key = new DirectionalLight(0xffeed6,2.15);
  key.position.set(2,4,4);
  const rim = new DirectionalLight(0xe1ff9f,3.2);
  rim.position.set(-2,2,-3);
  scene.add(key,rim);
  const camera = new OrthographicCamera(-1,1,.54,-.54,.01,10);
  camera.position.z = 3;
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label',article.querySelector('h2').textContent+' in 3D. Use arrow keys to rotate.');
  host.append(canvas);
  const resize = new ResizeObserver(()=>{
    const w=host.clientWidth,h=host.clientHeight;
    renderer.setSize(w,h,false);
    const half=Math.max(.54,.225*h/w);
    camera.left=-(camera.right=half*w/h);
    camera.bottom=-(camera.top=half);
    camera.updateProjectionMatrix();
    redraw();
  });
  resize.observe(host);

  // Bend in model space with smooth joint weights so both feet stay planted.
  const time = {value:0};
  figure.traverse(mesh=>{
    if (!mesh.isMesh) return;
    const box = mesh.geometry.boundingBox;
    if (!box || !box.getSize(new Vector3()).y) return;
    const min = box.min.y, height = box.max.y-min;
    mesh.material.onBeforeCompile = shader=>{
      shader.uniforms.beat = time;
      shader.vertexShader = 'uniform float beat;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float h = (position.y - (${min.toFixed(8)})) / ${height.toFixed(8)};
        float torso = smoothstep(.13,.73,h);
        float head = smoothstep(.78,.87,h);
        float angle = head*.13*sin(beat*.82) + torso*.035*sin(beat);
        float c=cos(angle), s=sin(angle);
        transformed.xz = mat2(c,s,-s,c)*transformed.xz;
        transformed.x += ${height.toFixed(8)}*.013*torso*sin(beat);
        transformed.y += ${height.toFixed(8)}*.005*torso*sin(beat*1.6);
      `);
    };
  });
  let offset=0, drag;
  canvas.onpointerdown=e=>{
    drag=[e.clientX,offset];
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if (!drag) return;
    offset=drag[1]+(e.clientX-drag[0])*.014;
    redraw();
  };
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onkeydown=e=>{
    if (!['ArrowLeft','ArrowRight','Home'].includes(e.key)) return;
    e.preventDefault();
    offset=e.key==='Home'?0:offset+(e.key==='ArrowLeft'?-.3:.3);
    redraw();
  };
  let aim=0, gaze=0;
  canvas.onpointerleave=()=>aim=0;
  canvas.addEventListener('pointermove',e=>{
    if (drag || e.pointerType!=='mouse') return;
    const rect=canvas.getBoundingClientRect();
    aim=((e.clientX-rect.left)/rect.width-.5)*.74;
  });
  return (p,t)=>{
    time.value=t ? t*1.65+index*2.2 : 0;
    gaze=t?gaze+(aim-gaze)*.18:0;
    const turn=p*2*Math.PI;
    const sweep=turn-.36*Math.sin(turn*2)+(index%2?-1:1)*.22*Math.sin(turn);
    pivot.rotation.y=-Math.PI/2+offset+(index%2?-1:1)*sweep+gaze;
    key.position.x=2+Math.sin(turn)*3;
    rim.intensity=3.2+Math.sin(turn)**2*2;
    if (t) pivot.rotation.z=.012*Math.sin(time.value);
    else pivot.rotation.z=0;
    renderer.render(scene,camera);
    host.querySelector("img")?.remove();
  };
}
