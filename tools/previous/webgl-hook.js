(() => {
  const P = WebGL2RenderingContext.prototype;

  const trace = {
    contexts: [],
    shaders: [],
    programs: [],
    uniforms: {},
    uniformSamples: {},
    textures: [],
    framebuffers: [],
    attachments: [],
    drawCalls: {},
    links: [],
    activePrograms: [],
    errors: []
  };

  window.__gpuTrace = trace;

  const ids = new WeakMap();
  const contexts = new WeakMap();
  const locations = new WeakMap();
  const active = new WeakMap();
  const boundFB = new WeakMap();
  const boundTexture = new WeakMap();

  let nextId = 1;

  function id(obj) {
    if (!obj) return null;
    if (!ids.has(obj)) ids.set(obj, nextId++);
    return ids.get(obj);
  }

  function ctx(gl) {
    if (!contexts.has(gl)) {
      contexts.set(gl, id(gl));

      trace.contexts.push({
        id: id(gl),
        width: gl.canvas.width,
        height: gl.canvas.height
      });
    }

    return contexts.get(gl);
  }

  function wrap(name, callback) {
    const original = P[name];

    if (typeof original !== "function") return;

    P[name] = function (...args) {
      const result = original.apply(this, args);

      try {
        callback.call(this, args, result);
      } catch (error) {
        if (trace.errors.length < 20) {
          trace.errors.push(String(error));
        }
      }

      return result;
    };
  }

  wrap("createShader", function (args, result) {
    trace.shaders.push({
      id: id(result),
      context: ctx(this),
      type: args[0] === this.VERTEX_SHADER
        ? "vertex" : "fragment"
    });
  });

  wrap("shaderSource", function (args) {
    const shader = trace.shaders.find(
      s => s.id === id(args[0])
    );

    if (shader) shader.source = args[1];
  });

  wrap("createProgram", function (args, result) {
    trace.programs.push({
      id: id(result),
      context: ctx(this),
      shaders: []
    });
  });

  wrap("attachShader", function (args) {
    const program = trace.programs.find(
      p => p.id === id(args[0])
    );

    if (program) {
      program.shaders.push(id(args[1]));
    }
  });

  wrap("linkProgram", function (args) {
    trace.links.push({
      program: id(args[0])
    });
  });

  wrap("useProgram", function (args) {
    active.set(this, id(args[0]));

    const program = id(args[0]);

    if (
      program &&
      !trace.activePrograms.includes(program)
    ) {
      trace.activePrograms.push(program);
    }
  });

  wrap("getUniformLocation", function (args, result) {
    if (!result) return;

    const program = id(args[0]);
    const name = args[1];

    locations.set(result, {program, name});

    trace.uniforms[program] ??= [];

    if (!trace.uniforms[program].includes(name)) {
      trace.uniforms[program].push(name);
    }
  });

  const setters = [
    "uniform1f", "uniform2f",
    "uniform3f", "uniform4f",
    "uniform1i", "uniform2i",
    "uniform3i", "uniform4i",
    "uniform1fv", "uniform2fv",
    "uniform3fv", "uniform4fv",
    "uniformMatrix3fv",
    "uniformMatrix4fv"
  ];

  for (const name of setters) {
    wrap(name, function (args) {
      const location = locations.get(args[0]);
      if (!location) return;

      const key =
        `${location.program}:${location.name}`;

      const value = args.slice(1).map(v =>
        ArrayBuffer.isView(v)
          ? Array.from(v).slice(0, 32)
          : v
      );

      const sample = trace.uniformSamples[key] ??= {
        first: value,
        last: value,
        count: 0
      };

      sample.last = value;
      sample.count++;
    });
  }

  wrap("createTexture", function (args, result) {
    trace.textures.push({
      id: id(result),
      context: ctx(this)
    });
  });

  wrap("bindTexture", function (args) {
    let map = boundTexture.get(this);
    if (!map) {
      map = new Map();
      boundTexture.set(this, map);
    }
    map.set(args[0], id(args[1]));
  });

  wrap("texStorage2D", function (args) {
    const texture = trace.textures.find(
      t => t.id === boundTexture.get(this)?.get(args[0])
    );

    if (texture) {
      texture.storage = {
        levels: args[1],
        format: args[2],
        width: args[3],
        height: args[4]
      };
    }
  });

  wrap("createFramebuffer", function (args, result) {
    trace.framebuffers.push({
      id: id(result),
      context: ctx(this)
    });
  });

  wrap("bindFramebuffer", function (args) {
    if (
      args[0] === this.FRAMEBUFFER ||
      args[0] === this.DRAW_FRAMEBUFFER
    ) {
      boundFB.set(this, id(args[1]));
    }
  });

  wrap("framebufferTexture2D", function (args) {
    trace.attachments.push({
      context: ctx(this),
      framebuffer: boundFB.get(this) ?? null,
      attachment: args[1],
      texture: id(args[3]),
      level: args[4]
    });
  });

  for (const name of [
    "drawArrays",
    "drawElements",
    "drawArraysInstanced",
    "drawElementsInstanced"
  ]) {
    wrap(name, function (args) {
      const key = [
        ctx(this),
        active.get(this),
        boundFB.get(this) ?? "screen",
        name
      ].join(":");

      const entry = trace.drawCalls[key] ??= {
        count: 0,
        lastArguments: []
      };

      entry.count++;
      entry.lastArguments = args;
    });
  }
})();
