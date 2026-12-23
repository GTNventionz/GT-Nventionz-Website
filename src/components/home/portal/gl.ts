// The few WebGL calls the portal needs.
type Value = number | readonly number[] | Float32Array | WebGLTexture | { int: number } | null | undefined;
export type Uniforms = Record<string, Value>;

export function createGl(canvas: HTMLCanvasElement) {
  const found = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!found) return null;
  const gl = found;
  type Program = { program: WebGLProgram; at: Record<string, { place: WebGLUniformLocation; type: number }> };
  const programs = new Map<string, Program>();

  function compile(name: string, [vertex, fragment]: [string, string]) {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(`${name}: ${gl.getShaderInfoLog(shader)}`);
    }
    gl.bindAttribLocation(program, 0, "p");
    gl.bindAttribLocation(program, 1, "uv");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`${name}: ${gl.getProgramInfoLog(program)}`);
    const at: Program["at"] = {};
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
      const info = gl.getActiveUniform(program, i)!;
      at[info.name.replace("[0]", "")] = { place: gl.getUniformLocation(program, info.name)!, type: info.type };
    }
    programs.set(name, { program, at });
  }

  function pick(name: string, values: Uniforms) {
    const { program, at } = programs.get(name)!;
    gl.useProgram(program);
    let unit = 0;
    for (const key in values) {
      const value = values[key], slot = at[key];
      if (!slot || value == null) continue;
      if (value instanceof WebGLTexture) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, value);
        gl.uniform1i(slot.place, unit++);
      } else if (typeof value === "number") gl.uniform1f(slot.place, value);
      else if ("int" in value) gl.uniform1i(slot.place, value.int);
      else {
        const list = value as Float32Array;
        if (slot.type === gl.FLOAT_VEC2) gl.uniform2fv(slot.place, list);
        else if (slot.type === gl.FLOAT_VEC3) gl.uniform3fv(slot.place, list);
        else gl.uniform4fv(slot.place, list);
      }
    }
  }

  function texture(options: { mip?: boolean; mirror?: boolean } = {}) {
    const made = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, options.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const wrap = options.mirror ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return made;
  }
  function fill(into: WebGLTexture, source: TexImageSource, options: { mip?: boolean; clear?: boolean } = {}) {
    gl.bindTexture(gl.TEXTURE_2D, into);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, options.clear ?? true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
    if (options.mip) gl.generateMipmap(gl.TEXTURE_2D);
  }

  function buffer(data?: Float32Array | Uint16Array, target: number = gl.ARRAY_BUFFER) {
    const made = gl.createBuffer();
    gl.bindBuffer(target, made);
    if (data) gl.bufferData(target, data, gl.STATIC_DRAW);
    return made;
  }
  function bind(slot: 0 | 1, from: WebGLBuffer | null, width = 2) {
    if (!from) { gl.disableVertexAttribArray(slot); return; }
    gl.bindBuffer(gl.ARRAY_BUFFER, from);
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, width, gl.FLOAT, false, 0, 0);
  }
  const square = buffer(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]));
  // Cover the whole screen, or whatever the program does with a unit square.
  function sheet(name: string, values: Uniforms) {
    pick(name, values);
    bind(0, square);
    bind(1, null);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  const blend = {
    off() { gl.disable(gl.BLEND); },
    over() { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); },
    add() { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); },
    screen() { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); },
  };
  return { gl, compile, pick, texture, fill, buffer, bind, sheet, blend };
}
export type Gl = NonNullable<ReturnType<typeof createGl>>;
