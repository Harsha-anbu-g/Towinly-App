import { fakeGl } from '../test-utils/fakeGl';
import { DATA, INDICES, VERTS } from '../src/components/logo3d/model';
import { ACTS } from '../src/components/logo3d/motion';
import { createRenderer } from '../src/components/logo3d/renderer';

const INK = { line: ' #025E32', fill: '#fbf8f0' };

describe('3D logo renderer', () => {
  test('unpacks a whole, mirrored model whose triangles all point at real corners', () => {
    const { gl, uploads } = fakeGl();
    createRenderer(gl, INK);
    const [vertices, index] = uploads;
    const place = new Int16Array(vertices);
    expect(vertices.byteLength).toBe(VERTS * 2 * 12);
    expect(index).toHaveLength(INDICES * 2);
    expect(index.every((corner) => corner < VERTS * 2)).toBe(true);
    const lopsided = Array.from({ length: VERTS }, (_, i) => place[i * 6] + place[(i + VERTS) * 6]).filter(Boolean);
    expect(lopsided).toEqual([]);
  });

  test('stays small enough for a slow phone', () => {
    expect(DATA.length).toBeLessThan(110_000);
  });

  test('draws every point straight on, where the flat logo has it, so it can never tilt', () => {
    const { gl } = fakeGl();
    gl.shaderSource = jest.fn();
    createRenderer(gl, INK);
    const shaders = gl.shaderSource.mock.calls.map(([, text]) => text).join('');
    expect(shaders.match(/gl_Position = .*/g)).toEqual([expect.stringContaining('= vec4(aPos.xy * uView, ')]);
  });

  test('draws the whole logo in one call per frame', () => {
    const { gl, count } = fakeGl();
    const draw = createRenderer(gl, INK);
    draw(ACTS.lift.at(900), { width: 300, height: 300 });
    expect(count.drawn).toBe(1);
  });

  test('reads brand colours straight from CSS, spaces and all', () => {
    const { gl, uniforms } = fakeGl();
    createRenderer(gl, INK);
    expect(uniforms.uFlatShell.map((channel) => Math.round(channel * 255))).toEqual([2, 94, 50]);
  });

  test('says so when the graphics chip refuses the shader', () => {
    expect(() => createRenderer(fakeGl({ links: false }).gl, INK)).toThrow('no link');
  });
});
