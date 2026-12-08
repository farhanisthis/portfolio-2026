import type { Point } from './physics'

type Column = { upper: Point; lower: Point; u: number }

export function createGlyphMesh() {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false })
  if (!gl) return
  const program = gl.createProgram()!
  const shader = (kind: number, code: string) => {
    const shader = gl.createShader(kind)!
    gl.shaderSource(shader, code)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  shader(gl.VERTEX_SHADER, `
    attribute vec2 position;
    attribute vec2 texcoord;
    uniform vec2 viewport;
    varying vec2 uv;
    void main() {
      vec2 clip = position / viewport * 2.0 - 1.0;
      gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
      uv = texcoord;
    }
  `)
  shader(gl.FRAGMENT_SHADER, `
    precision mediump float;
    uniform sampler2D glyphs;
    varying vec2 uv;
    void main() {
      float alpha = texture2D(glyphs, uv).a;
      gl_FragColor = vec4(alpha, alpha, alpha, alpha);
    }
  `)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
  gl.useProgram(program)
  const viewport = gl.getUniformLocation(program, 'viewport')
  const vertices = gl.createBuffer()
  const texture = gl.createTexture()
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices)
  for (const [name, offset] of [['position', 0], ['texcoord', 8]] as const) {
    const location = gl.getAttribLocation(program, name)
    gl.enableVertexAttribArray(location)
    gl.vertexAttribPointer(location, 2, gl.FLOAT, false, 16, offset)
  }
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  return {
    update(source: HTMLCanvasElement, width: number, height: number, density: number) {
      canvas.width = Math.round(width * density)
      canvas.height = Math.round(height * density)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(viewport, width, height)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
    },
    draw(columns: Column[]) {
      const values = new Float32Array(columns.length * 8)
      columns.forEach(({ upper, lower, u }, i) =>
        values.set([upper.x, upper.y, u, 0, lower.x, lower.y, u, 1], i * 8))
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.bufferData(gl.ARRAY_BUFFER, values, gl.DYNAMIC_DRAW)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, columns.length * 2)
      return canvas
    },
    dispose() {
      gl.deleteBuffer(vertices)
      gl.deleteTexture(texture)
      gl.deleteProgram(program)
    },
  }
}
