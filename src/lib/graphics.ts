let software: boolean | undefined;

export function detectSoftwareWebGL(context?: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  if (software !== undefined) return software;
  if (typeof document === 'undefined') return false;
  const gl = context ?? document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    software = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(String(gpu));
    return software;
  } finally {
    if (!context) gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}

export function preferLightweightCards() {
  return window.matchMedia('(max-width: 767px), (prefers-reduced-motion: reduce)').matches ||
    detectSoftwareWebGL();
}
