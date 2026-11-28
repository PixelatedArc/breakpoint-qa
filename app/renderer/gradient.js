// Animated mesh gradient for hero bands, drawn with a small WebGL shader. Falls back to an
// animated CSS gradient when WebGL is unavailable or the user prefers reduced motion.
(function () {
  const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FRAG = [
    'precision mediump float;',
    'uniform vec2 r;uniform float t;uniform vec3 c0;uniform vec3 c1;uniform vec3 c2;uniform vec3 c3;uniform vec3 c4;',
    'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
    'return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}',
    'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}',
    'void main(){vec2 uv=gl_FragCoord.xy/r;vec2 p=vec2(uv.x*r.x/r.y,uv.y)*1.35;',
    'float a=fbm(p+vec2(t*.035,t*.02));float b=fbm(p*1.3-vec2(t*.025,-t*.04)+a*1.4);float c=fbm(p*1.9+vec2(-t*.03,t*.05)+b);',
    'vec3 col=mix(c0,c1,smoothstep(.15,.85,uv.x+a*.6-.3));',
    'col=mix(col,c2,smoothstep(.35,.85,b)*.9);',
    'col=mix(col,c3,smoothstep(.5,.95,c)*.75);',
    'col=mix(col,c4,smoothstep(.55,1.,a*b*2.2)*.55);',
    'gl_FragColor=vec4(col,1.);}'
  ].join('\n');

  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const PALETTE = ['#7a73ff', '#a960ee', '#ff6b8b', '#ffc56b', '#80e9ff'];
  const instances = new Set();

  function reduced() {
    return document.body.classList.contains('reduce-motion') || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function mount(container, palette) {
    const colors = (palette || PALETTE).map(hex);
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false });
    if (!gl) {
      container.insertAdjacentHTML('beforeend', '<div class="fallback"></div>');
      return { destroy() {} };
    }
    container.appendChild(canvas);
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      canvas.remove();
      container.insertAdjacentHTML('beforeend', '<div class="fallback"></div>');
      return { destroy() {} };
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uR = gl.getUniformLocation(prog, 'r');
    const uT = gl.getUniformLocation(prog, 't');
    ['c0', 'c1', 'c2', 'c3', 'c4'].forEach((name, i) => gl.uniform3fv(gl.getUniformLocation(prog, name), colors[i % colors.length]));

    let raf = 0;
    let alive = true;
    const start = performance.now() - Math.random() * 20000;
    const scale = 0.5; // render at half resolution: smooth and cheap
    const resize = () => {
      const w = Math.max(2, Math.floor(container.clientWidth * scale));
      const h = Math.max(2, Math.floor(container.clientHeight * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    const frame = (now) => {
      if (!alive) return;
      resize();
      gl.uniform2f(uR, canvas.width, canvas.height);
      gl.uniform1f(uT, (now - start) / 1000);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!reduced() && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    };
    document.addEventListener('visibilitychange', kick);
    window.addEventListener('resize', kick);
    kick();
    const api = {
      destroy() {
        alive = false;
        cancelAnimationFrame(raf);
        document.removeEventListener('visibilitychange', kick);
        window.removeEventListener('resize', kick);
        const ext = gl.getExtension('WEBGL_lose_context');
        if (ext) ext.loseContext();
        instances.delete(api);
      },
      kick
    };
    instances.add(api);
    return api;
  }

  window.MeshGradient = { mount, kickAll: () => instances.forEach((i) => i.kick()) };
})();
