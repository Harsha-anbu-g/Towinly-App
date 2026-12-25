export function fakeGl({ links = true, phone = true, wait = () => {} } = {}) {
  const uploads = [];
  const uniforms = {};
  const count = { drawn: 0, shown: 0 };
  const keep = (name, ...values) => { uniforms[name] = values; };
  const known = {
    drawingBufferWidth: 300,
    drawingBufferHeight: 300,
    bufferData: (_target, data) => uploads.push(data),
    getProgramParameter: () => links,
    getProgramInfoLog: () => 'no link',
    getUniformLocation: (_program, name) => name,
    uniform2f: keep,
    uniform4f: keep,
    uniform1fv: (name, list) => { uniforms[name] = [...list]; },
    uniform3fv: (name, list) => { uniforms[name] = [...list]; },
    drawElements: () => { count.drawn += 1; },
    endFrameEXP: phone ? () => { count.shown += 1; } : null,
    getError: wait,
  };
  const gl = new Proxy(known, {
    get: (target, key) => {
      if (key in target) return target[key];
      return /^[A-Z_]+$/.test(String(key)) ? String(key) : () => ({});
    },
  });
  return { gl, uploads, uniforms, count };
}
